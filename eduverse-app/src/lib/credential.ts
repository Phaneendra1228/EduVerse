import { createHmac, timingSafeEqual } from "node:crypto";
function signature(value: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw Error("Missing signing key");
  return createHmac("sha256", secret)
    .update("eduverse:credential:v1:" + value)
    .digest("base64url");
}
export function issue(name: string, title: string, issuedAt = new Date()) {
  const value = Buffer.from(
    JSON.stringify({
      name,
      title,
      date: issuedAt.toISOString().slice(0, 10),
    }),
  ).toString("base64url");
  return value + "." + signature(value);
}
export function verify(token: string) {
  if (!/^[\w-]{1,2000}\.[\w-]{43}$/.test(token)) return null;
  const [value, mac] = token.split(".");
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(signature(value))))
    return null;
  return JSON.parse(Buffer.from(value, "base64url").toString());
}
