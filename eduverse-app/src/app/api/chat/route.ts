import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import { allowed } from "@/lib/limits";
const system =
  "You are EduVerse's learning assistant. Give concise explanations with practical examples. Do not request credentials or claim to perform actions in user accounts.";
const model = "nvidia/nemotron-3.5-lightning-free";
const fail = (error: string, status: number) =>
  Response.json({ error }, { status });
export async function POST(req: Request) {
  const s = await getServerSession(authOptions);
  if (!s?.user?.email)
    return fail("Sign in to use cloud chat, or open the on-device tutor.", 401);
  const body = await req.json().catch(() => null);
  if (
    typeof body?.message !== "string" ||
    !body.message.trim() ||
    body.message.length > 3000
  )
    return fail("Ask a question of up to 3,000 characters.", 400);
  const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
  const messages = [
    ...history
      .filter((h: any) => typeof h?.text === "string")
      .map((h: any) => ({
        role: h.role === "model" ? "assistant" : "user",
        content: h.text.slice(0, 1500),
      })),
    { role: "user", content: body.message },
  ];
  if (!(await allowed("chat:" + s.user.email, 12, 60)))
    return fail("Please wait a minute before sending another message.", 429);
  const key = process.env.GEMINI_API_KEY;
  const token = process.env.VERCEL_OIDC_TOKEN;
  try {
    if (key) {
      const r = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
        {
          method: "POST",
          headers: {
            "x-goog-api-key": key,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: messages.map((m) => ({
              role: m.role === "assistant" ? "model" : "user",
              parts: [{ text: m.content }],
            })),
            generationConfig: { maxOutputTokens: 800 },
          }),
          signal: AbortSignal.timeout(22000),
        },
      );
      if (r.ok) {
        const text = (await r.json()).candidates?.[0]?.content?.parts?.[0]
          ?.text;
        if (text) return Response.json({ text });
      }
    } else if (token) {
      const r = await fetch(
        "https://ai-gateway.vercel.sh/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [{ role: "system", content: system }, ...messages],
            max_tokens: 1200,
          }),
          signal: AbortSignal.timeout(22000),
        },
      );
      const data = await r.json();
      if (r.ok && data.choices?.[0]?.message?.content)
        return Response.json({ text: data.choices[0].message.content });
      if (data.error?.type === "customer_verification_required")
        return fail(
          "Cloud chat is awaiting account verification. Open the on-device tutor above.",
          503,
        );
    }
  } catch {}
  return fail(
    "Cloud chat is unavailable. Open the on-device tutor above.",
    503,
  );
}
