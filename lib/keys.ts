import crypto from "crypto";

export const base64url = (buf: Buffer) =>
  buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

export function generateKey(): string {
  // 24 bytes aleatorios → ~32 chars base64url
  return "sk_" + base64url(crypto.randomBytes(24));
}

export function hashKey(key: string): string {
  const pepper = process.env.KEY_PEPPER || "";
  return crypto.createHash("sha256").update(pepper + key).digest("hex");
}

export type KeyStatus = "active" | "revoked";
export type KeyRecord = {
  status: KeyStatus;
  createdAt: number; // epoch ms
  expiresAt?: number | null; // epoch ms
  meta?: Record<string, any>;
};