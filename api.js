const express = require('express');
const path = require('path');
const app = express();

// Middleware
app.use(express.json());
app.use(express.static('.'));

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
    
    // Por ahora, solo devolvemos la URL sin almacenar en base de datos
    const to = `${req.protocol}://${req.get('host')}/t/${slug}`;
    
    res.json({
      slug: slug,
      to: to,
      expiresAt: now + 10 * 60 * 1000, // 10 minutos
      method: method
    });
  } catch (error) {
    console.error('Error creating temp link:', error);
    res.status(500).json({
      error: "Error creando el enlace temporal"
    });
  }
});

// API para validar claves (futuro)
app.post('/api/validate-key', (req, res) => {
  const { key } = req.body;
  
  if (!key) {
    return res.status(400).json({
      success: false,
      error: "Clave requerida"
    });
  }

  // Por ahora, siempre válida (puedes agregar lógica de base de datos)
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
  res.sendFile(path.join(__dirname, 't.html'));
});

// Puerto
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
  console.log(`API disponible en: http://localhost:${PORT}/api/key`);
});
