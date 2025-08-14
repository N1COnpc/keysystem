const express = require('express');
const path = require('path');
const axios = require('axios');
const app = express();

// Middleware de seguridad
app.use(express.json({ limit: '10kb' })); // Limitar tamaño de JSON
app.use(express.static('.'));

// Rate limiting simple en memoria
const rateLimit = new Map();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minuto
const RATE_LIMIT_MAX = 10; // Máximo 10 peticiones por minuto

function checkRateLimit(ip) {
  const now = Date.now();
  const userRequests = rateLimit.get(ip) || [];
  
  // Limpiar peticiones antiguas
  const recentRequests = userRequests.filter(time => now - time < RATE_LIMIT_WINDOW);
  
  if (recentRequests.length >= RATE_LIMIT_MAX) {
    return false;
  }
  
  recentRequests.push(now);
  rateLimit.set(ip, recentRequests);
  return true;
}

// Middleware de rate limiting
app.use((req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for'];
  
  if (!checkRateLimit(ip)) {
    return res.status(429).json({
      error: "Demasiadas peticiones. Inténtalo de nuevo en 1 minuto."
    });
  }
  
  next();
});

// CORS protection
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = [
    'http://localhost:3000',
    'https://keysystem-fyrn-rnvc22b7e-nicos-projects-d7cc07a3.vercel.app',
    'https://keysystem-fyrn-dim9dalgp-nicos-projects-d7cc07a3.vercel.app',
    'https://keysystem-fyrn.vercel.app',
    'https://keysystem.vercel.app'
  ];
  
  // Permitir cualquier origen de Vercel para desarrollo
  if (origin && origin.includes('vercel.app')) {
    res.header('Access-Control-Allow-Origin', origin);
  } else if (origin && allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  } else {
    res.header('Access-Control-Allow-Origin', '*');
  }
  
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  // Headers de seguridad
  res.header('X-Content-Type-Options', 'nosniff');
  res.header('X-Frame-Options', 'DENY');
  res.header('X-XSS-Protection', '1; mode=block');
  res.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.header('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});

// Validación de entrada
function validateSlug(slug) {
  return slug && typeof slug === 'string' && slug.length >= 8 && slug.length <= 20 && /^[a-zA-Z0-9]+$/.test(slug);
}

function validateKey(key) {
  return key && typeof key === 'string' && key.length === 32 && /^[A-Z0-9]+$/.test(key);
}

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

// Función para crear enlace de Work.ink
async function createWorkinkLink(destination) {
  try {
    const customSlug = generateSlug(8);
    
    const options = {
      method: 'POST',
      url: 'https://dashboard.work.ink/_api/v1/link',
      headers: {
        'X-Api-Key': '9b9b6545-a135-48d0-b294-ad0b1feae741',
        'Content-Type': 'application/json'
      },
      data: {
        title: 'Finder Key - Verificación',
        link_description: 'Completa la verificación para obtener tu clave de Finder',
        destination: destination,
        f_domain: 'work.ink',
        custom: customSlug,
        youtube_video_id: ''
      }
    };

    console.log('🔧 Datos enviados a Work.ink:', {
      url: options.url,
      destination: destination,
      customSlug: customSlug
    });

    console.log('Enviando petición a Work.ink API...');
    const response = await axios.request(options);
    console.log('Respuesta de Work.ink:', response.data);
    
    return {
      success: true,
      workinkUrl: `https://work.ink/${customSlug}`,
      customSlug: customSlug,
      data: response.data
    };
  } catch (error) {
    console.error('❌ Error completo de Work.ink:', error);
    console.error('❌ Error response:', error.response?.data);
    console.error('❌ Error status:', error.response?.status);
    console.error('❌ Error message:', error.message);
    
    return {
      success: false,
      error: error.response?.data?.message || error.response?.data?.error || error.message
    };
  }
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
  // Limpiar rate limiting cada 5 minutos
  for (const [ip, requests] of rateLimit.entries()) {
    const recentRequests = requests.filter(time => now - time < RATE_LIMIT_WINDOW);
    if (recentRequests.length === 0) {
      rateLimit.delete(ip);
    } else {
      rateLimit.set(ip, recentRequests);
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
app.post('/api/temp/create', async (req, res) => {
  try {
    console.log('🔍 API /api/temp/create llamada');
    const method = req.query.method || 'direct';
    console.log('📋 Método solicitado:', method);
    
    // Validar método
    if (!['direct', 'linkvertise', 'workink'].includes(method)) {
      console.log('❌ Método inválido:', method);
      return res.status(400).json({
        error: "Método no válido"
      });
    }
    
    const slug = generateSlug(12);
    const now = Date.now();
    const expiresAt = now + 10 * 60 * 1000; // 10 minutos
    
    // Guardar enlace temporal
    tempLinks.set(slug, {
      status: 'pending',
      method: method,
      createdAt: now,
      expiresAt: expiresAt,
      ip: req.ip || req.connection.remoteAddress
    });
    
    const to = `${req.protocol}://${req.get('host')}/t/${slug}`;
    
    // Si es método workink, crear enlace de Work.ink
    if (method === 'workink') {
      console.log('💎 Iniciando creación de enlace Work.ink...');
      console.log('🔗 Enlace temporal creado:', to);
      const workinkResult = await createWorkinkLink(to);
      console.log('📊 Resultado Work.ink:', workinkResult);
      
      if (workinkResult.success) {
        console.log('✅ Enlace Work.ink creado exitosamente');
        // Guardar información del enlace de Work.ink
        tempLinks.set(slug, {
          ...tempLinks.get(slug),
          workinkUrl: workinkResult.workinkUrl,
          workinkSlug: workinkResult.customSlug
        });
        
        return res.json({
          slug: slug,
          to: to,
          workinkUrl: workinkResult.workinkUrl,
          expiresAt: expiresAt,
          method: method
        });
      } else {
        console.log('❌ Error en Work.ink:', workinkResult.error);
        // Si falla Work.ink, devolver error
        return res.status(500).json({
          error: "Error creando enlace de Work.ink: " + workinkResult.error
        });
      }
    }
    
    // Para otros métodos, devolver enlace normal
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
    
    // Validar slug
    if (!validateSlug(slug)) {
      return res.status(400).json({
        error: "Slug inválido"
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
    
    // Verificar IP (opcional, para mayor seguridad)
    const clientIP = req.ip || req.connection.remoteAddress;
    if (tempData.ip && tempData.ip !== clientIP) {
      console.warn(`IP mismatch for slug ${slug}: ${tempData.ip} vs ${clientIP}`);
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
      copied: false,
      ip: clientIP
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
    
    // Validar clave
    if (!validateKey(key)) {
      return res.status(400).json({
        error: "Clave inválida"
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
  
  // Validar clave
  if (!validateKey(key)) {
    return res.status(400).json({
      success: false,
      error: "Clave inválida"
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

// Middleware de seguridad para rutas de páginas
function validatePageAccess(req, res, next) {
  const userAgent = req.headers['user-agent'];
  
  // Bloquear bots maliciosos
  if (userAgent && (
    userAgent.includes('bot') || 
    userAgent.includes('crawler') || 
    userAgent.includes('spider') ||
    userAgent.includes('scraper')
  )) {
    return res.status(403).send('Acceso denegado');
  }
  
  next();
}

// Servir archivos estáticos con validación
app.get('/', validatePageAccess, (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/t', validatePageAccess, (req, res) => {
  res.sendFile(path.join(__dirname, 't.html'));
});

app.get('/t/:slug', validatePageAccess, (req, res) => {
  const slug = req.params.slug;
  
  // Validar slug en la URL
  if (!validateSlug(slug)) {
    return res.status(404).sendFile(path.join(__dirname, 'expired.html'));
  }
  
  const tempData = tempLinks.get(slug);
  if (!tempData || tempData.status !== 'pending') {
    return res.status(404).sendFile(path.join(__dirname, 'expired.html'));
  }
  
  res.sendFile(path.join(__dirname, 't.html'));
});

app.get('/workink', validatePageAccess, (req, res) => {
  res.sendFile(path.join(__dirname, 'workink.html'));
});

// Endpoint de prueba para verificar configuración
app.get('/api/test-config', (req, res) => {
  const workinkApiKey = process.env.WORKINK_API_KEY;
  res.json({
    workinkConfigured: !!workinkApiKey,
    workinkKeyLength: workinkApiKey ? workinkApiKey.length : 0,
    environment: process.env.NODE_ENV || 'development'
  });
});

// Middleware de manejo de errores
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: "Error interno del servidor"
  });
});

// Puerto
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
  console.log(`API disponible en: http://localhost:${PORT}/api/key`);
});
