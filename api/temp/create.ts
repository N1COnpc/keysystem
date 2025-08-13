import type { VercelRequest, VercelResponse } from "@vercel/node";
import { kv } from "@vercel/kv";
import crypto from "crypto";

const base64url = (buf: Buffer) =>
  buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

function randomSlug(bytes = 18) {
  return base64url(crypto.randomBytes(bytes));
}

function getOrigin(req: VercelRequest) {
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host = (req.headers["x-forwarded-host"] as string) || (req.headers.host as string);
  return `${proto}://${host}`;
}

/**
 * POST /api/temp/create?method=linkvertise
 * Crea un slug temporal con TTL y devuelve la URL /t/:slug
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const method = (req.query.method as string) || "linkvertise";
    const slug = randomSlug();
    const now = Date.now();
    const ttlSec = 10 * 60; // 10 minutos
    const key = `temp:${slug}`;

    const data = {
      status: "pending",
      method,
      createdAt: now,
    };

    await kv.set(key, data, { ex: ttlSec });

    const to = `${getOrigin(req)}/t/${slug}`;
    return res.status(201).json({ slug, to, expiresAt: now + ttlSec * 1000 });
  } catch (e: any) {
    console.error("Create error:", e);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}