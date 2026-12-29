/** Retry one interrupted GET. Leave cancellation, authorization and writes alone. */
export async function readApi(path: string, options: Pick<RequestInit, "signal" | "cache" | "credentials"> = {}) {
  const read = () => fetch(path, { ...options, method: "GET" });
  try {
    const response = await read();
    if (![502, 503, 504].includes(response.status)) return response;
  } catch (error) {
    if (!(error instanceof TypeError) || options.signal?.aborted) throw error;
  }
  await new Promise(resolve => setTimeout(resolve, 350));
  options.signal?.throwIfAborted();
  return read();
}
