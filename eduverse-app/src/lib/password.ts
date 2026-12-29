import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 131072, maxmem: 192 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return ["scrypt", salt, (await derive(password, salt)).toString("hex")].join("$");
}

export async function verifyPassword(password: string, hash: string) {
  const parts = hash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt" || !/^[a-f0-9]{128}$/.test(parts[2])) return false;
  return timingSafeEqual(await derive(password, parts[1]), Buffer.from(parts[2], "hex"));
}

export function isDemoPassword(password: string) {
  return ["admin@123", "password123"].includes(password);
}
