# Frontend Conjunto App

Aplicacion Angular que consume la API del backend.

## Desarrollo local

1. Instalar dependencias:

- npm install

2. Ejecutar en desarrollo:

- npm run dev

Por defecto, la API se resuelve asi:

- Si existe window.desktopInfo.apiBaseUrl, usa ese valor.
- En localhost usa http://localhost:3000.
- En produccion web usa mismo origen.

## Build

- npm run build

## Produccion

- Publica el build generado en frontend/dist/frontend/browser.
- Si necesitas URL publica para QR, configura PUBLIC_APP_URL en backend.
