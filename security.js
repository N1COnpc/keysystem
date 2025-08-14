// Configuración de seguridad
module.exports = {
  // Rate limiting
  rateLimit: {
    windowMs: 60 * 1000, // 1 minuto
    max: 10, // Máximo 10 peticiones por minuto
    message: "Demasiadas peticiones. Inténtalo de nuevo en 1 minuto."
  },
  
  // CORS
  cors: {
    allowedOrigins: [
      'http://localhost:3000',
      'https://keysystem-fyrn-rnvc22b7e-nicos-projects-d7cc07a3.vercel.app',
      'https://keysystem.vercel.app'
    ]
  },
  
  // Validación
  validation: {
    slug: {
      minLength: 8,
      maxLength: 20,
      pattern: /^[a-zA-Z0-9]+$/
    },
    key: {
      length: 32,
      pattern: /^[A-Z0-9]+$/
    }
  },
  
  // Headers de seguridad
  securityHeaders: {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
  },
  
  // User agents bloqueados
  blockedUserAgents: [
    'bot',
    'crawler', 
    'spider',
    'scraper',
    'curl',
    'wget',
    'python-requests',
    'postman'
  ],
  
  // Límites de tamaño
  limits: {
    jsonSize: '10kb',
    urlEncoded: '10kb'
  }
};
