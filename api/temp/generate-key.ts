import type { VercelRequest, VercelResponse } from "@vercel/node";
import crypto from "crypto";

function generateKey(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * POST /api/generate-key
 * Genera una clave única de Finder
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    // Generar clave única
    const key = generateKey(32);
    const now = Date.now();
    const expiresAt = now + 24 * 60 * 60 * 1000; // 24 horas

    // Guardar en KV (opcional, para validación posterior)
    const { kv } = await import("@vercel/kv");
    const keyHash = crypto.createHash('sha256').update(key).digest('hex');
    const kvKey = `key:${keyHash}`;
    
    await kv.set(kvKey, {
      key: key,
      createdAt: now,
      expiresAt: expiresAt,
      status: "active"
    }, { ex: 24 * 60 * 60 }); // 24 horas TTL

    return res.status(200).json({
      success: true,
      key: key,
      expiresAt: expiresAt,
      message: "Clave generada exitosamente"
    });

  } catch (e: any) {
    console.error("Generate key error:", e);
    return res.status(500).json({ 
      success: false,
      error: "Error generando la clave" 
    });
  }
}
