import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';

import { config, isCloudinaryConfigured } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import scanRoutes from './routes/scanRoutes.js';
import weatherRoutes from './routes/weatherRoutes.js';
import assistantRoutes from './routes/assistantRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// Trust reverse proxy (e.g. Render, Vercel) for rate-limiting
app.set('trust proxy', 1);

// Security Headers with Helmet
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Strict CORS configuration
const allowedOrigins = [
  config.frontendUrl,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'https://agri-care-sand.vercel.app',
]
  .filter(Boolean)
  .map((o) => o.trim().replace(/\/+$/, ''));

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests with no Origin header (e.g. health checks, curl, mobile apps)
      if (!origin) return callback(null, true);

      const cleanOrigin = origin.replace(/\/+$/, '');
      const isExplicitlyAllowed = allowedOrigins.includes(cleanOrigin);
      const isProjectVercelPreview =
        cleanOrigin.startsWith('https://agri-care') && cleanOrigin.endsWith('.vercel.app');

      if (isExplicitlyAllowed || isProjectVercelPreview) {
        return callback(null, true);
      }

      const err = new Error(`Origin ${cleanOrigin} is not allowed by CORS policy.`);
      err.statusCode = 403;
      return callback(err, false);
    },
    credentials: true,
  })
);

const isTestEnv = config.nodeEnv === 'test';

// General API rate limiter (200 requests per 15 minutes per IP)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  skip: () => isTestEnv,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict Auth rate limiter (20 requests per 15 minutes per IP)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skip: () => isTestEnv,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', apiLimiter);
app.use(['/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password'], authLimiter);
app.use(['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password'], authLimiter);

// Body parsing
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(cookieParser());

// Static file serving for uploaded crop images (used when Cloudinary is not configured)
app.use('/uploads', express.static(config.uploadDir));

// Safe public health check (no user counts, DB hosts, or secrets exposed)
const healthCheckHandler = (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'AgriCare AI Backend API',
    version: '1.0.0',
    environment: config.nodeEnv,
    database: {
      connected: mongoose.connection.readyState === 1,
    },
    storage: {
      mode: isCloudinaryConfigured() ? 'cloudinary' : 'local-disk',
    },
    providers: {
      weather: config.weatherApiKey ? 'OpenWeatherMap API' : 'Open-Meteo',
      ai: config.aiProviderApiKey ? `Gemini (${config.aiModel})` : 'Not Configured',
      vision:
        config.cropDetectionProvider === 'demo'
          ? 'Demo Mode'
          : config.aiProviderApiKey
          ? `Gemini Vision (${config.aiModel})`
          : 'Not Configured',
      backupAi: config.openRouterApiKey ? `OpenRouter (${config.openRouterModel})` : 'Disabled',
    },
  });
};

app.get('/api/health', healthCheckHandler);
app.get('/health', healthCheckHandler);

// Mount API routes under /api
app.use('/api/auth', authRoutes);
app.use('/api/scans', scanRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/users', userRoutes);

// Also mount without /api prefix (with rate limiting) for flexibility with deployed frontend URLs
app.use('/auth', apiLimiter, authRoutes);
app.use('/scans', apiLimiter, scanRoutes);
app.use('/weather', apiLimiter, weatherRoutes);
app.use('/assistant', apiLimiter, assistantRoutes);
app.use('/users', apiLimiter, userRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized error handler
app.use(errorHandler);

export default app;
