import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = (process.env.NODE_ENV || 'development').trim();
const isProd = nodeEnv === 'production' || Boolean(process.env.RENDER);

// Parse optional CLOUDINARY_URL (cloudinary://api_key:api_secret@cloud_name)
const parseCloudinaryUrl = (url = '') => {
  try {
    if (!url.startsWith('cloudinary://')) return {};
    const parsed = new URL(url);
    return {
      cloudName: parsed.hostname || '',
      apiKey: decodeURIComponent(parsed.username || ''),
      apiSecret: decodeURIComponent(parsed.password || ''),
    };
  } catch {
    return {};
  }
};

const parsedCloud = parseCloudinaryUrl((process.env.CLOUDINARY_URL || '').trim());

export const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv,
  isProd,
  mongodbUri: (
    process.env.MONGODB_URI ||
    (isProd ? '' : 'mongodb://127.0.0.1:27017/agricare')
  ).trim(),
  jwtSecret: (
    process.env.JWT_SECRET ||
    (isProd ? '' : 'agricare-local-dev-only-jwt-secret')
  ).trim(),
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN || '7d').trim(),
  frontendUrl: (process.env.FRONTEND_URL || 'http://localhost:5173').trim(),

  // Weather (falls back to free Open-Meteo when WEATHER_API_KEY is unset)
  weatherApiKey: (process.env.WEATHER_API_KEY || '').trim(),
  weatherProvider: (process.env.WEATHER_PROVIDER || 'open-meteo').trim(),

  // Primary AI Provider (Google Gemini — Flash-Lite prioritized)
  aiProviderApiKey: (process.env.AI_PROVIDER_API_KEY || process.env.GEMINI_API_KEY || '').trim(),
  aiModel: (process.env.AI_MODEL || 'gemini-flash-lite-latest').trim(),

  // Optional Secondary AI Fallback Provider (OpenRouter — 'openrouter/free' auto-routes vision & text)
  openRouterApiKey: (process.env.OPENROUTER_API_KEY || '').trim(),
  openRouterModel: (process.env.OPENROUTER_MODEL || 'openrouter/free').trim(),

  // Crop detection ('gemini', 'auto', or 'demo')
  cropDetectionProvider: (process.env.CROP_DETECTION_PROVIDER || 'gemini').trim(),

  // Persistent Image Storage (Cloudinary optional; falls back to local disk)
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || parsedCloud.cloudName || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || parsedCloud.apiKey || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || parsedCloud.apiSecret || '').trim(),
    folder: (process.env.CLOUDINARY_FOLDER || 'agricare/scans').trim(),
  },

  // Optional Transactional Email (Resend REST API) for password reset links
  email: {
    resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
    from: (process.env.EMAIL_FROM || 'AgriCare AI <onboarding@resend.dev>').trim(),
  },

  // Storage
  uploadDir: process.env.UPLOAD_DIR || path.resolve(__dirname, '../../uploads'),
};

export const isCloudinaryConfigured = () =>
  Boolean(config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret);

export const validateProductionEnv = () => {
  if (!config.isProd) return;

  const missing = [];
  if (!config.mongodbUri) missing.push('MONGODB_URI');
  if (!config.jwtSecret) missing.push('JWT_SECRET');

  if (missing.length > 0) {
    throw new Error(`Missing required production environment variable(s): ${missing.join(', ')}`);
  }

  if (config.jwtSecret.length < 32) {
    console.warn('[Security] JWT_SECRET is shorter than 32 characters. Consider using a stronger random secret.');
  }

  if (config.jwtSecret.includes('agricare-super-secret')) {
    console.warn('[Security] JWT_SECRET appears to be using a default placeholder. Please rotate it in Render.');
  }
};
