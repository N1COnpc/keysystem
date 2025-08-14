import type { VercelRequest, VercelResponse } from "@vercel/node";
import crypto from "crypto";

/**
 * POST /api/validate-key
 * Valida si una clave es válida
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const { key } = (req.body || {}) as { key?: string };
    
    if (!key || typeof key !== "string") {
      return res.status(400).json({ 
        success: false,
        error: "Clave requerida" 
      });
    }

    // Calcular hash de la clave
    const keyHash = crypto.createHash('sha256').update(key).digest('hex');
    const kvKey = `key:${keyHash}`;

    // Buscar en KV
    const { kv } = await import("@vercel/kv");
    const storedKey = await kv.get(kvKey);

    if (!storedKey) {
      return res.status(404).json({ 
        success: false,
        error: "Clave no encontrada" 
      });
    }

    const keyData = storedKey as any;
    const now = Date.now();

    // Verificar si expiró
    if (keyData.expiresAt && now > keyData.expiresAt) {
      // Eliminar clave expirada
      await kv.del(kvKey);
      return res.status(410).json({ 
        success: false,
        error: "Clave expirada" 
      });
    }

    // Verificar si ya fue usada
    if (keyData.status === "used") {
      return res.status(409).json({ 
        success: false,
        error: "Clave ya fue utilizada" 
      });
    }

    // Marcar como usada
    await kv.set(kvKey, {
      ...keyData,
      status: "used",
      usedAt: now
    });

    return res.status(200).json({
      success: true,
      valid: true,
      message: "Clave válida"
    });

  } catch (e: any) {
    console.error("Validate key error:", e);
    return res.status(500).json({ 
      success: false,
      error: "Error validando la clave" 
    });
  }
}
