# EnigmaMeet

Aplicación web para reunir chats, calendario, eventos y reuniones, integrada con EnigmaEcosystem y preparada para Neon en Vercel.

## Desarrollo local

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`.

## Neon y Vercel

1. Configura `DATABASE_URL` en `.env.local` con la cadena de conexión Neon.
2. Ejecuta `npm run db:generate` y `npm run db:migrate` para crear o actualizar las tablas.
3. Configura en Vercel `DATABASE_URL`, `CRON_SECRET`, `ENIGMA_ECOSYSTEM_REPORTER_TOKEN` y, si es necesario, `ENIGMA_ECOSYSTEM_URL`.

El Cron de Vercel publica el estado de EnigmaMeet en `POST /api/reports` de EnigmaEcosystem una vez al día a las 09:00 UTC, una frecuencia compatible con el plan Hobby. El panel marca como desactualizados los proyectos sin reportes durante más de cinco minutos. `ENIGMA_ECOSYSTEM_REPORTER_TOKEN` debe coincidir con `REPORTER_TOKEN` del panel (al menos 32 bytes aleatorios); el token y `CRON_SECRET` se usan solo en el servidor. El esquema Neon incluye cuentas, sesiones, conversaciones, miembros, mensajes, eventos y llamadas.

Las personas pueden crear una cuenta con nombre, correo y contraseña desde la pantalla de acceso. Las contraseñas se guardan derivadas con `scrypt`; las sesiones usan cookies `HttpOnly` y registros con vencimiento en Neon. No se incluyen cuentas de muestra. Las conversaciones y eventos todavía no tienen persistencia conectada; las llamadas requieren integrar un proveedor de audio y vídeo.