const express = require('express');
const path = require('path');
const app = express();

// Middleware
app.use(express.json());
app.use(express.static('.'));

// Base de datos temporal en memoria
const tempLinks = new Map();
const claimedKeys = new Map();

// Función para generar claves
function generateKey(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Función para generar slug temporal
function generateSlug(length = 12) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Limpiar enlaces expirados cada 5 minutos
setInterval(() => {
  const now = Date.now();
  for (const [slug, data] of tempLinks.entries()) {
    if (data.expiresAt < now) {
      tempLinks.delete(slug);
    }
  }
  for (const [key, data] of claimedKeys.entries()) {
    if (data.expiresAt < now) {
      claimedKeys.delete(key);
    }
  }
}, 5 * 60 * 1000);

// API Routes
app.post('/api/key', (req, res) => {
  try {
    const key = generateKey(32);
    const now = Date.now();
    const expiresAt = now + 24 * 60 * 60 * 1000; // 24 horas

    res.json({
      success: true,
      key: key,
      expiresAt: expiresAt,
      message: "Clave generada exitosamente"
    });
  } catch (error) {
    console.error('Error generating key:', error);
    res.status(500).json({
      success: false,
      error: "Error generando la clave"
    });
  }
});

// API para crear enlace temporal
app.post('/api/temp/create', (req, res) => {
  try {
    const method = req.query.method || 'direct';
    const slug = generateSlug(12);
    const now = Date.now();
    const expiresAt = now + 10 * 60 * 1000; // 10 minutos
    
    // Guardar enlace temporal
    tempLinks.set(slug, {
      status: 'pending',
      method: method,
      createdAt: now,
      expiresAt: expiresAt
    });
    
    const to = `${req.protocol}://${req.get('host')}/t/${slug}`;
    
    res.json({
      slug: slug,
      to: to,
      expiresAt: expiresAt,
      method: method
    });
  } catch (error) {
    console.error('Error creating temp link:', error);
    res.status(500).json({
      error: "Error creando el enlace temporal"
    });
  }
});

// API para reclamar clave desde enlace temporal
app.post('/api/temp/claim', (req, res) => {
  try {
    const { slug } = req.body;
    
    if (!slug) {
      return res.status(400).json({
        error: "Slug requerido"
      });
    }
    
    const tempData = tempLinks.get(slug);
    if (!tempData || tempData.status !== 'pending') {
      return res.status(410).json({
        error: "Enlace inválido o expirado"
      });
    }
    
    // Verificar si ya fue reclamado
    if (tempData.status === 'claimed') {
      return res.status(409).json({
        error: "Ya fue reclamado"
      });
    }
    
    // Generar clave única
    const key = generateKey(32);
    const now = Date.now();
    const expiresAt = now + 30 * 1000; // 30 segundos después de copiar
    
    // Marcar como reclamado
    tempData.status = 'claimed';
    tempData.claimedAt = now;
    tempData.key = key;
    tempData.keyExpiresAt = expiresAt;
    
    // Guardar clave reclamada
    claimedKeys.set(key, {
      slug: slug,
      claimedAt: now,
      expiresAt: expiresAt,
      copied: false
    });
    
    res.json({
      success: true,
      key: key,
      expiresAt: expiresAt,
      message: "Clave reclamada exitosamente"
    });
    
  } catch (error) {
    console.error('Error claiming key:', error);
    res.status(500).json({
      error: "Error reclamando la clave"
    });
  }
});

// API para marcar clave como copiada
app.post('/api/temp/copied', (req, res) => {
  try {
    const { key } = req.body;
    
    if (!key) {
      return res.status(400).json({
        error: "Clave requerida"
      });
    }
    
    const keyData = claimedKeys.get(key);
    if (!keyData) {
      return res.status(404).json({
        error: "Clave no encontrada"
      });
    }
    
    // Marcar como copiada
    keyData.copied = true;
    keyData.copiedAt = Date.now();
    
    // Programar expiración en 30 segundos
    setTimeout(() => {
      claimedKeys.delete(key);
      console.log(`Clave ${key} expirada después de ser copiada`);
    }, 30 * 1000);
    
    res.json({
      success: true,
      message: "Clave marcada como copiada",
      expiresIn: 30
    });
    
  } catch (error) {
    console.error('Error marking key as copied:', error);
    res.status(500).json({
      error: "Error marcando clave como copiada"
    });
  }
});

// API para validar clave
app.post('/api/validate-key', (req, res) => {
  const { key } = req.body;
  
  if (!key) {
    return res.status(400).json({
      success: false,
      error: "Clave requerida"
    });
  }

  const keyData = claimedKeys.get(key);
  if (!keyData) {
    return res.status(404).json({
      success: false,
      valid: false,
      error: "Clave no encontrada o expirada"
    });
  }

  res.json({
    success: true,
    valid: true,
    message: "Clave válida"
  });
});

// Servir archivos estáticos
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/t', (req, res) => {
  res.sendFile(path.join(__dirname, 't.html'));
});

app.get('/t/:slug', (req, res) => {
  const slug = req.params.slug;
  const tempData = tempLinks.get(slug);
  
  if (!tempData || tempData.status !== 'pending') {
    return res.status(404).sendFile(path.join(__dirname, 'expired.html'));
  }
  
  res.sendFile(path.join(__dirname, 't.html'));
});

// Puerto
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
  console.log(`API disponible en: http://localhost:${PORT}/api/key`);
});
