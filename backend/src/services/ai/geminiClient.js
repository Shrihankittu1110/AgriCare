import axios from 'axios';
import https from 'https';
import { config } from '../../config/env.js';

// Reuse TLS connections across Gemini calls to cut first-byte latency on repeated scans
const geminiHttpAgent = new https.Agent({ keepAlive: true, maxSockets: 10 });

// Verified active Flash-Lite models (higher free-tier RPD ~500 vs standard Flash ~20 RPD)
const DEFAULT_FLASH_LITE_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
];

// Secondary backup models only tried if every Flash-Lite model fails
const BACKUP_FLASH_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash',
  'gemini-3-flash-preview',
];

// Excluded specialized model name fragments (not suitable for crop vision/text JSON)
const EXCLUDED_MODEL_FRAGMENTS = [
  'tts',
  'audio',
  'embed',
  'imagen',
  '-image',
  'transcribe',
  'robotics',
  'computer-use',
  'nano-banana',
  'omni',
  'veo',
  'live',
];

// Track temporary cooldowns per model so failed/quota-exhausted models are skipped instantly
const modelCooldowns = new Map();
let discoveredCache = { timestamp: 0, models: [] };
const DISCOVERY_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const isCoolingDown = (modelName) => {
  const until = modelCooldowns.get(modelName);
  if (!until) return false;
  if (Date.now() >= until) {
    modelCooldowns.delete(modelName);
    return false;
  }
  return true;
};

const setCooldown = (modelName, status, message = '') => {
  const lower = (message || '').toLowerCase();
  if (status === 404 || lower.includes('no longer available') || lower.includes('not found')) {
    modelCooldowns.set(modelName, Date.now() + 6 * 60 * 60 * 1000); // 6 hours
  } else if (status === 429 || lower.includes('quota') || lower.includes('resource has been exhausted')) {
    const isPerMinute = lower.includes('per minute') || lower.includes('rpm') || lower.includes('retry in');
    const ms = isPerMinute ? 60 * 1000 : 10 * 60 * 1000; // 1m for RPM, 10m for RPD/quota
    modelCooldowns.set(modelName, Date.now() + ms);
  } else if (status === 503 || lower.includes('high demand') || lower.includes('overloaded')) {
    modelCooldowns.set(modelName, Date.now() + 60 * 1000); // 1 minute
  }
};

const isSuitableModelName = (name) => {
  const lower = (name || '').toLowerCase();
  if (!lower.startsWith('gemini-')) return false;
  return !EXCLUDED_MODEL_FRAGMENTS.some((frag) => lower.includes(frag));
};

const isFlashLiteModel = (name) => (name || '').toLowerCase().includes('flash-lite');

export const fetchSupportedGeminiModels = async (apiKey, requireImage = false) => {
  if (discoveredCache.models.length > 0 && Date.now() - discoveredCache.timestamp < DISCOVERY_CACHE_TTL_MS) {
    return discoveredCache.models;
  }

  try {
    const res = await axios.get('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { 'X-goog-api-key': apiKey },
      timeout: 8000,
    });

    const models = (res.data?.models || [])
      .filter((m) => {
        const cleanName = (m.name || '').replace(/^models\//, '');
        const isGenContent = m.supportedGenerationMethods?.includes('generateContent');
        if (!isGenContent || !isSuitableModelName(cleanName)) return false;

        if (requireImage && Array.isArray(m.supportedInputModalities)) {
          return m.supportedInputModalities.some((mod) => mod.toUpperCase().includes('IMAGE'));
        }
        return true;
      })
      .map((m) => (m.name || '').replace(/^models\//, ''));

    discoveredCache = { timestamp: Date.now(), models };
    return models;
  } catch (err) {
    console.warn('[GeminiClient] Model discovery skipped:', err.response?.data?.error?.message || err.message);
    return [];
  }
};

const buildOrderedCandidates = (preferredModel, discoveredModels = []) => {
  const ordered = [];

  // 1. User's configured model first ONLY if it is a Flash-Lite model
  if (preferredModel && isFlashLiteModel(preferredModel) && isSuitableModelName(preferredModel)) {
    ordered.push(preferredModel);
  }

  // 2. Known fast, high-quota (500 RPD) Flash-Lite models
  ordered.push(...DEFAULT_FLASH_LITE_MODELS);

  // 3. Any additional discovered Flash-Lite models
  const discoveredLite = discoveredModels.filter(isFlashLiteModel);
  ordered.push(...discoveredLite);

  // 4. If user configured a non-lite model (e.g. gemini-3.8-flash), use it only as backup after Flash-Lite
  if (preferredModel && !isFlashLiteModel(preferredModel) && isSuitableModelName(preferredModel)) {
    ordered.push(preferredModel);
  }

  // 5. General Flash backups (lower free-tier quota, only if all Flash-Lite models fail)
  ordered.push(...BACKUP_FLASH_MODELS);

  // Deduplicate preserving order
  return [...new Set(ordered.filter(Boolean))];
};

export const createAiError = (lastErr, contextLabel = 'AI analysis') => {
  const status = lastErr?.response?.status;
  const rawMsg = lastErr?.response?.data?.error?.message || lastErr?.message || 'Unknown AI error';
  const lower = rawMsg.toLowerCase();

  const err = new Error(rawMsg);

  if (status === 429 || lower.includes('quota') || lower.includes('resource has been exhausted')) {
    err.statusCode = 429;
    err.code = 'AI_QUOTA_EXCEEDED';
    err.message =
      'Daily or per-minute AI quota limit reached for your Gemini API key. Please wait a minute and retry, check your quota at Google AI Studio (aistudio.google.com/rate-limit), or add a billing account / new project key.';
  } else if (status === 401 || status === 403 || lower.includes('api key not valid') || lower.includes('permission')) {
    err.statusCode = 502;
    err.code = 'AI_AUTH_FAILED';
    err.message =
      'Gemini API key was rejected or lacks permission. Please verify AI_PROVIDER_API_KEY in your environment variables.';
  } else if (status === 503 || lower.includes('high demand') || lower.includes('overloaded')) {
    err.statusCode = 503;
    err.code = 'AI_OVERLOADED';
    err.message =
      'Google Gemini servers are temporarily busy right now. Please try scanning again in a few seconds.';
  } else if (lastErr?.code === 'ECONNABORTED' || lower.includes('timeout')) {
    err.statusCode = 504;
    err.code = 'AI_TIMEOUT';
    err.message = `${contextLabel} timed out. Please try again with a clearer, smaller photo or better network connection.`;
  } else {
    err.statusCode = 502;
    err.code = 'AI_PROVIDER_ERROR';
    err.message = `${contextLabel} failed (${rawMsg}). Please try again.`;
  }

  return err;
};

export const parseJsonFromModelText = (text) => {
  if (!text || typeof text !== 'string') {
    throw new Error('Empty response received from Gemini.');
  }

  let clean = text.trim();
  if (clean.startsWith('```')) {
    clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  try {
    return JSON.parse(clean);
  } catch {
    // Attempt extracting the first JSON object if wrapped in stray text
    const start = clean.indexOf('{');
    const end = clean.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(clean.slice(start, end + 1));
    }
    throw new Error('Model returned invalid JSON format.');
  }
};

export const generateWithGeminiFallback = async ({
  payload,
  timeoutMs = 20000,
  requireImage = false,
  contextLabel = 'AI analysis',
}) => {
  const apiKey = config.aiProviderApiKey;
  if (!apiKey) {
    const err = new Error('AI Provider API Key (Gemini) is not configured.');
    err.statusCode = 503;
    err.code = 'AI_KEY_MISSING';
    throw err;
  }

  let lastError = null;
  const tried = new Set();

  const tryModels = async (modelList) => {
    for (const modelName of modelList) {
      if (tried.has(modelName) || isCoolingDown(modelName)) continue;
      tried.add(modelName);

      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;
        const t0 = Date.now();

        const res = await axios.post(endpoint, payload, {
          headers: {
            'Content-Type': 'application/json',
            'X-goog-api-key': apiKey,
          },
          httpsAgent: geminiHttpAgent,
          timeout: timeoutMs,
        });

        const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          throw new Error(`No content returned from model ${modelName}.`);
        }

        console.log(`[GeminiClient] ${contextLabel} succeeded with '${modelName}' in ${Date.now() - t0}ms`);
        return { text, model: modelName };
      } catch (err) {
        lastError = err;
        const status = err.response?.status;
        const msg = err.response?.data?.error?.message || err.message || '';

        // Immediately abort on invalid API key (retrying other models won't fix auth)
        if (status === 401 || status === 403 || msg.toLowerCase().includes('api key not valid')) {
          throw createAiError(err, contextLabel);
        }

        // Cool down bad/exhausted/overloaded model and immediately try the next one
        if (status === 404 || status === 429 || status === 503 || msg.includes('high demand') || msg.includes('overloaded')) {
          setCooldown(modelName, status, msg);
          console.warn(`[GeminiClient] Skipping '${modelName}' (HTTP ${status || 'ERR'}): ${msg.slice(0, 140)}`);
          continue;
        }

        // For timeouts or malformed responses on one model, try next model too
        if (err.code === 'ECONNABORTED' || msg.includes('No content returned')) {
          console.warn(`[GeminiClient] Model '${modelName}' failed (${msg}), trying next...`);
          continue;
        }

        // Bad payload (400) — no point retrying other models with same payload unless model-specific
        if (status === 400 && !msg.toLowerCase().includes('model')) {
          throw createAiError(err, contextLabel);
        }
      }
    }
    return null;
  };

  // Fast path: try built-in Flash-Lite models immediately (zero discovery latency!)
  const fastCandidates = buildOrderedCandidates(config.aiModel, []);
  const fastResult = await tryModels(fastCandidates);
  if (fastResult) return fastResult;

  // Discovery path: only if all built-in candidates failed or were on cooldown
  const discovered = await fetchSupportedGeminiModels(apiKey, requireImage);
  if (discovered.length > 0) {
    const discoveredCandidates = buildOrderedCandidates(config.aiModel, discovered);
    const discoveredResult = await tryModels(discoveredCandidates);
    if (discoveredResult) return discoveredResult;
  }

  throw createAiError(lastError, contextLabel);
};
