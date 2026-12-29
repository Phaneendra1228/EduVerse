import { get, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";

export async function POST(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length")) > 6000
  )
    return new Response(null, { status: 400 });
  try {
    const { room, name, text, create } = await req.json();
    const id = create ? randomUUID() : room;
    if (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id))
      return new Response(null, { status: 400 });
    const path = "rooms/" + id + ".json";
    const file = create
      ? null
      : await get(path, { access: "private", useCache: false });
    if (!create && !file) return new Response(null, { status: 404 });
    const messages = file ? await new Response(file.stream).json() : [];
    if (text !== undefined) {
      if (
        typeof text !== "string" ||
        !text.trim() ||
        text.length > 800 ||
        typeof name !== "string" ||
        !name.trim() ||
        name.length > 30
      )
        return new Response(null, { status: 400 });
      messages.push({ name, text, time: Date.now() });
      if (messages.length > 100) messages.shift();
    }
    if (create || text !== undefined)
      await put(path, JSON.stringify(messages), {
        access: "private",
        contentType: "application/json",
        ...(file ? { ifMatch: file.blob.etag } : {}),
      });
    return Response.json({ id, messages });
  } catch {
    return Response.json(
      { error: "Room unavailable or changed. Refresh and retry." },
      { status: 503 },
    );
  }
}
