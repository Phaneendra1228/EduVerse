// Network only. Never store signed-in pages or replay submissions.
self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" ||
      (request.mode !== "navigate" && !request.headers.has("RSC"))) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  event.respondWith(navigate(request));
});

// Only bound the wait for the first headers. Once the response starts, let
// streams finish normally, even on a low-bandwidth connection.
async function firstRead(request) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  request.signal.throwIfAborted();
  request.signal.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, 4500);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
    request.signal.removeEventListener("abort", cancel);
  }
}

async function navigate(request) {
  try {
    try {
      const response = await firstRead(request);
      if (![502, 503, 504].includes(response.status)) return response;
    } catch (error) {
      if (request.signal.aborted) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 350));
    request.signal.throwIfAborted();
    return await fetch(request);
  } catch (error) {
    if (request.mode !== "navigate" || request.signal.aborted) throw error;
    return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <title>Connection interrupted | EduVerse</title>
      <style>body{color-scheme:light dark;background:Canvas;color:CanvasText;font:1rem/1.6 system-ui;max-width:32rem;margin:18vh auto;padding:1.5rem}
      a{display:inline-block;padding:.7rem 1.4rem;border-radius:2rem;background:#5743c6;color:white;text-decoration:none}</style>
      <main><strong>EduVerse</strong><h1>Connection interrupted</h1>
      <p>Check your connection and try loading this page again.</p>
      <a href="">Try again</a></main></html>`, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
}
