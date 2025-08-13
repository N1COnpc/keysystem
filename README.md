# Finder Key Generator

Sistema de generación de claves para Finder con verificación Linkvertise usando Vercel KV.

## Estructura del Proyecto

```
/
├─ index.html           # Landing (estilo futurista + botón Linkvertise)
├─ lv.html              # Página intermedia que invoca el script de Linkvertise
├─ t.html               # Página de "claim" (entrega de clave)
├─ vercel.json          # Rewrite para /t/:slug -> /t.html?slug=:slug
├─ package.json         # Dependencias del proyecto
├─ tsconfig.json        # Configuración de TypeScript
├─ README.md            # Documentación completa
└─ api/
   └─ temp/
      ├─ create.ts      # Crea slugs temporales (estado pending) y devuelve /t/:slug
      └─ claim.ts       # Valida slug, evita reclamo doble y emite la clave
```

## Configuración

### 1. Configurar Vercel KV

1. Crea una base de datos KV en tu dashboard de Vercel
2. Agrega las variables de entorno:
   ```
   KV_URL=your_kv_url
   KV_REST_API_URL=your_kv_rest_api_url
   KV_REST_API_TOKEN=your_kv_rest_api_token
   KV_REST_API_READ_ONLY_TOKEN=your_kv_read_only_token
   ```

### 2. Configurar Linkvertise

En `lv.html`, actualiza el `PUBLISHER_ID`:

```javascript
const PUBLISHER_ID = 1381040; // ← Reemplaza con tu ID real
```

### 3. Instalar dependencias

```bash
npm install
```

## Despliegue en Vercel

1. Conecta tu repositorio a Vercel
2. Configura las variables de entorno de KV
3. El proyecto se desplegará automáticamente

## Flujo de Funcionamiento

1. **Usuario visita** `/` → Ve el landing con opciones
2. **Hace clic en Linkvertise** → POST a `/api/temp/create` crea slug temporal
3. **Redirige a Linkvertise** → `/lv.html?to=encoded_url`
4. **Completa verificación** → Linkvertise redirige a `/t/:slug`
5. **Usuario reclama clave** → POST a `/api/temp/claim`
6. **Recibe clave** → Se muestra en la interfaz

## Características

- ✅ Diseño futurista con estilo neón
- ✅ Integración con Linkvertise
- ✅ Slugs temporales con TTL (10 minutos)
- ✅ Prevención de reclamos dobles
- ✅ Claves únicas de 32 caracteres
- ✅ Base de datos Vercel KV
- ✅ Limpieza automática por TTL
- ✅ Responsive design
- ✅ Accesibilidad mejorada

## Configuración Avanzada

### Personalizar tiempos de expiración

En `api/temp/create.ts`:

```typescript
const ttlSec = 10 * 60; // 10 minutos para slugs
```

En `api/temp/claim.ts`:

```typescript
const keyExpiry = 24 * 60 * 60; // 24 horas para claves
```

### Cambiar formato de claves

En `api/temp/claim.ts`, función `generateKey()`:

```typescript
const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; // Caracteres permitidos
// Longitud: 32 caracteres
```

## Variables de Entorno Requeridas

```env
KV_URL=your_kv_url
KV_REST_API_URL=your_kv_rest_api_url
KV_REST_API_TOKEN=your_kv_rest_api_token
KV_REST_API_READ_ONLY_TOKEN=your_kv_read_only_token
```

## API Endpoints

### POST /api/temp/create?method=linkvertise
Crea un slug temporal con TTL de 10 minutos.

**Respuesta:**
```json
{
  "slug": "abc123def456",
  "to": "https://yourdomain.com/t/abc123def456",
  "expiresAt": 1640995200000
}
```

### POST /api/temp/claim
Reclama una clave usando un slug válido.

**Body:**
```json
{
  "slug": "abc123def456"
}
```

**Respuesta:**
```json
{
  "success": true,
  "key": "ABCD1234EFGH5678IJKL9012MNOP3456",
  "expiresAt": 1640995200000,
  "message": "Clave generada exitosamente"
}
```

## Notas de Producción

- **Vercel KV**: Base de datos Redis administrada por Vercel
- **TTL automático**: Los datos se limpian automáticamente
- **Rate limiting**: Considera agregar rate limiting
- **Logging**: Agrega logging para monitoreo
- **SSL**: HTTPS automático en Vercel

## Licencia

MIT