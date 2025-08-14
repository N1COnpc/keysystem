# 🔒 Seguridad - Key System

## Medidas de Seguridad Implementadas

### 1. **Rate Limiting (Límite de Peticiones)**
- **Máximo**: 10 peticiones por minuto por IP
- **Ventana**: 1 minuto
- **Protección**: Contra ataques de fuerza bruta y spam

### 2. **CORS Protection**
- **Orígenes permitidos**:
  - `http://localhost:3000` (desarrollo)
  - `https://keysystem-fyrn-rnvc22b7e-nicos-projects-d7cc07a3.vercel.app`
  - `https://keysystem.vercel.app`
- **Bloquea**: Peticiones desde dominios no autorizados

### 3. **Validación de Entrada**
- **Slugs**: 8-20 caracteres, solo alfanuméricos
- **Claves**: Exactamente 32 caracteres, solo mayúsculas y números
- **Métodos**: Solo 'direct', 'linkvertise', 'workink'

### 4. **Headers de Seguridad**
```javascript
X-Content-Type-Options: nosniff          // Previene MIME sniffing
X-Frame-Options: DENY                    // Previene clickjacking
X-XSS-Protection: 1; mode=block          // Protección XSS
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=(), camera=()
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

### 5. **Protección contra Bots**
- **User Agents bloqueados**:
  - `bot`, `crawler`, `spider`, `scraper`
  - `curl`, `wget`, `python-requests`, `postman`
- **Acceso denegado** a herramientas de scraping

### 6. **Límites de Tamaño**
- **JSON**: Máximo 10KB por petición
- **URL Encoded**: Máximo 10KB por petición
- **Previene**: Ataques de desbordamiento de buffer

### 7. **Validación de IP**
- **Tracking**: IP del cliente que crea el enlace
- **Verificación**: IP al reclamar la clave
- **Logging**: Advertencias por cambios de IP

### 8. **Expiración Automática**
- **Enlaces temporales**: 10 minutos
- **Claves copiadas**: 30 segundos
- **Limpieza**: Cada 5 minutos automáticamente

### 9. **Manejo de Errores**
- **No expone**: Información interna del servidor
- **Respuestas genéricas**: Para errores de seguridad
- **Logging**: Errores para monitoreo

## APIs Protegidas

### `/api/temp/create`
- ✅ Rate limiting
- ✅ Validación de método
- ✅ CORS protection
- ✅ Headers de seguridad

### `/api/temp/claim`
- ✅ Rate limiting
- ✅ Validación de slug
- ✅ Verificación de IP
- ✅ Prevención de doble reclamo

### `/api/temp/copied`
- ✅ Rate limiting
- ✅ Validación de clave
- ✅ Expiración automática

### `/api/validate-key`
- ✅ Rate limiting
- ✅ Validación de clave
- ✅ Verificación en base de datos

## Monitoreo de Seguridad

### Logs de Seguridad
```javascript
// IP mismatch
console.warn(`IP mismatch for slug ${slug}: ${tempData.ip} vs ${clientIP}`);

// Clave expirada
console.log(`Clave ${key} expirada después de ser copiada`);

// Rate limit excedido
console.warn(`Rate limit exceeded for IP: ${ip}`);
```

### Métricas a Monitorear
- Peticiones por IP
- Errores de validación
- Cambios de IP
- Intentos de acceso bloqueados

## Recomendaciones Adicionales

### Para Producción
1. **HTTPS obligatorio**
2. **Monitoreo de logs**
3. **Backup de configuración**
4. **Actualizaciones regulares**

### Para Escalabilidad
1. **Redis para rate limiting**
2. **Base de datos persistente**
3. **CDN para archivos estáticos**
4. **Load balancer**

## Reportar Vulnerabilidades

Si encuentras una vulnerabilidad de seguridad:
1. **NO** la publiques públicamente
2. Contacta al equipo de desarrollo
3. Proporciona detalles específicos
4. Espera confirmación antes de divulgar
