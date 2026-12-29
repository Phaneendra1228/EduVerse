import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { User } from "@/models/User";
import { allowed, digest } from "@/lib/limits";
import { hashPassword, isDemoPassword } from "@/lib/password";
import connect from "@/lib/mongodb";
const reply = (message: string, status = 200) =>
  Response.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
const generic =
  "If an eligible account exists, check your inbox for a link valid for 20 minutes.";
export async function POST(req: Request) {
  const key = process.env.BREVO_API_KEY,
    from = process.env.RESET_FROM_EMAIL;
  if (!key || !from)
    return reply(
      "Email recovery needs a verified sender. If signed in, use Profile → Security & Password.",
      503,
    );
  const body = await req.json().catch(() => null);
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email))
    return reply("Enter a valid email.", 400);
  if (!(await allowed("recover:" + email, 3, 3600))) return reply(generic);
  after(async () => {
    try {
      const user = await User.findOne({
        email,
        $or: [
          { passwordHash: { $exists: true } },
          { password: { $exists: true } },
        ],
      }).select("_id");
      if (!user || !(await allowed("reset-mail", 250, 86400))) return;
      const token = randomBytes(32).toString("hex"),
        hash = digest(token);
      const result = await User.updateOne(
        { _id: user._id },
        {
          $set: {
            resetHash: hash,
            resetExpires: new Date(Date.now() + 1200000),
          },
        },
      );
      if (!result.matchedCount) return;
      const origin =
        process.env.VERCEL_ENV === "production"
          ? "https://eduverse-app-ochre.vercel.app"
          : new URL(process.env.NEXTAUTH_URL || "http://localhost:3000").origin;
      const link = origin + "/login#reset=" + token;
      try {
        const r = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": key, "Content-Type": "application/json" },
          body: JSON.stringify({
            sender: { email: from, name: "EduVerse" },
            to: [{ email }],
            subject: "Reset your EduVerse password",
            textContent:
              "Use this link within 20 minutes to choose a new password:\n\n" +
              link +
              "\n\nIf you did not request a reset, ignore this email.",
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) throw Error();
      } catch {
        await User.updateOne(
          { _id: user._id, resetHash: hash },
          { $unset: { resetHash: 1, resetExpires: 1 } },
        );
        console.error("Reset email delivery failed");
      }
    } catch {
      console.error("Password recovery unavailable");
    }
  });
  return reply(generic);
}
export async function PATCH(req: Request) {
  const body = await req.json().catch(() => null),
    token = body?.token,
    password = body?.password;
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128 ||
    isDemoPassword(password)
  )
    return reply("Use 12 to 128 characters.", 400);
  const invalid = () =>
    reply("This link is invalid or expired. Request another one.", 400);
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token))
    return invalid();
  await connect();
  const resetHash = digest(token);
  if (!(await User.exists({ resetHash, resetExpires: { $gt: new Date() } })))
    return invalid();
  const passwordHash = await hashPassword(password);
  const r = await User.updateOne(
    { resetHash, resetExpires: { $gt: new Date() } },
    {
      $set: { passwordHash },
      $unset: { resetHash: 1, resetExpires: 1, password: 1 },
      $inc: { sessionVersion: 1 },
    },
  );
  return r.modifiedCount
    ? reply("Password changed. Sign in with your new password.")
    : invalid();
}
