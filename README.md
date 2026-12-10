# EnigmaMeet

Aplicación web para reunir chats, calendario, eventos y reuniones, integrada con EnigmaEcosystem y preparada para Neon en Vercel.

## Desarrollo local

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`.

## Neon y Vercel

1. Copia `.env.example` a `.env.local` y configura `DATABASE_URL` con la cadena de conexión Neon.
2. Ejecuta `npm run db:generate` y `npm run db:migrate` para crear las tablas.
3. Configura en Vercel `DATABASE_URL`, `CRON_SECRET`, `ENIGMA_ECOSYSTEM_REPORTER_TOKEN` y, si es necesario, `ENIGMA_ECOSYSTEM_URL`.

El Cron de Vercel publica el estado de EnigmaMeet en `POST /api/reports` de EnigmaEcosystem cada cinco minutos. Esta frecuencia requiere Vercel Pro o Enterprise; el panel marca como desactualizados los proyectos sin reportes durante más de cinco minutos. `ENIGMA_ECOSYSTEM_REPORTER_TOKEN` debe coincidir con `REPORTER_TOKEN` del panel (al menos 32 bytes aleatorios); el token y `CRON_SECRET` se usan solo en el servidor. El esquema Neon inicial contempla usuarios, conversaciones, miembros, mensajes, eventos y llamadas.

La primera interfaz se ejecuta en modo demostración. La autenticación, persistencia de datos, chat en tiempo real y transporte real de audio/vídeo necesitan sus integraciones y credenciales antes de producción.