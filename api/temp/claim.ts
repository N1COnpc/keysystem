import type { VercelRequest, VercelResponse } from "@vercel/node";
import { kv } from "@vercel/kv";
import { generateKey, hashKey, type KeyRecord } from "../../lib/keys";

/**
 * POST /api/temp/claim
 * Body: { slug: string }
 * Valida el slug "pending", evita reclamo doble, emite una clave única
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  try {
    const { slug } = (req.body || {}) as { slug?: string };
    if (!slug || typeof slug !== "string") {
      return res.status(400).json({ error: "Missing slug" });
    }

    const tempKey = `temp:${slug}`;
    const record = (await kv.get(tempKey)) as any | null;
    if (!record || record.status !== "pending") {
      return res.status(410).json({ error: "Invalid or expired link" });
    }

    // Evita reclamos múltiples con lock NX
    const claimedKey = `temp:claimed:${slug}`;
    const nx = await kv.set(claimedKey, "1", { nx: true, ex: 60 * 60 }); // 1h
    if (nx === null) {
      return res.status(409).json({ error: "Already claimed" });
    }

    // Emite la clave (expira en 24h por defecto)
    const key = generateKey();
    const h = hashKey(key);
    const kvKey = `key:${h}`;
    const now = Date.now();
    const expiresAt = now + 24 * 60 * 60 * 1000; // 24h

    const store: KeyRecord = {
      status: "active",
      createdAt: now,
      expiresAt,
      meta: { source: record.method || "linkvertise", slug },
    };

    const ttlSec = Math.max(1, Math.floor((expiresAt - now) / 1000));
    await kv.set(kvKey, store, { ex: ttlSec });

    // Limpieza del slug, ya no es necesario
    await kv.del(tempKey);

    return res.status(200).json({ ok: true, key, expiresAt });
  } catch (e: any) {
    console.error(e);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}