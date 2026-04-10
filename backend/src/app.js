const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth.routes');
const torresRoutes = require('./routes/torres.routes');
const departamentosRoutes = require('./routes/departamentos.routes');
const personasRoutes = require('./routes/personas.routes');
const reservasRoutes = require('./routes/reservas.routes');
const usuariosRoutes = require('./routes/usuarios.routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();
const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
const hasFrontendDist = fs.existsSync(path.join(frontendDistPath, 'index.html'));

const corsOrigin = process.env.CORS_ORIGIN || '*';
const allowNoOrigin = process.env.CORS_ALLOW_NO_ORIGIN === 'true';
const allowedOrigins = corsOrigin === '*'
  ? ['*']
  : corsOrigin.split(',').map((item) => item.trim()).filter(Boolean);
const authRateWindowMs = Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000;
const authRateMax = Number(process.env.AUTH_RATE_LIMIT_MAX) || 20;
const disableAuthRateLimit = process.env.DISABLE_AUTH_RATE_LIMIT === 'true';

function isLocalIp(ipAddress) {
  return ipAddress === '127.0.0.1' || ipAddress === '::1' || ipAddress === '::ffff:127.0.0.1';
}

const authLimiter = rateLimit({
  windowMs: authRateWindowMs,
  max: authRateMax,
  standardHeaders: true,
  legacyHeaders: false,
  // In development, disable auth throttling to avoid lockouts during repeated manual tests.
  skip: (req) => disableAuthRateLimit || process.env.NODE_ENV !== 'production' || isLocalIp(String(req.ip || '')),
  message: { message: 'Demasiados intentos de autenticacion, intenta mas tarde' },
});

app.use(
  helmet({
    // Allow browser apps served from a different local origin (e.g. ng serve on :4200) to consume the API.
    crossOriginResourcePolicy: false,
  }),
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, allowNoOrigin);
        return;
      }

      if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Origen no permitido por CORS'));
    },
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    optionsSuccessStatus: 204,
  }),
);
app.use(express.json({ limit: '8mb' }));
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

app.get('/', (req, res) => {
  res.json({
    message: 'API del conjunto habitacional funcionando',
    health: '/health',
  });
});

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/auth', authLimiter, authRoutes);
app.use('/torres', torresRoutes);
app.use('/departamentos', departamentosRoutes);
app.use('/personas', personasRoutes);
app.use('/reservas', reservasRoutes);
app.use('/usuarios', usuariosRoutes);

if (hasFrontendDist) {
  app.use(express.static(frontendDistPath));

  app.get(/.*/, (req, res, next) => {
    const isHtmlRequest = req.method === 'GET' && req.accepts('html');
    if (!isHtmlRequest) {
      next();
      return;
    }

    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({ message: 'Ruta no encontrada' });
});

app.use(errorHandler);

module.exports = app;
