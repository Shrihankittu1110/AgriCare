import axios from 'axios';
import fs from 'fs';
import { config } from '../../config/env.js';

// Verified free multimodal/text fallback models on OpenRouter.
// 'openrouter/free' auto-routes to an available free model matching the request (vision or text).
const DEFAULT_OPENROUTER_MODELS = [
  'openrouter/free',
  'nvidia/nemotron-3.5-super-vl:free',
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
];

// Track temporary cooldowns so rate-limited/unavailable models are skipped instantly
const modelCooldowns = new Map();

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
  if (status === 404 || lower.includes('no endpoints found') || lower.includes('not found')) {
    modelCooldowns.set(modelName, Date.now() + 6 * 60 * 60 * 1000); // 6 hours
  } else if (status === 429 || lower.includes('rate limit') || lower.includes('quota')) {
    modelCooldowns.set(modelName, Date.now() + 2 * 60 * 1000); // 2 minutes
  } else if (status === 502 || status === 503 || status === 504 || lower.includes('overloaded')) {
    modelCooldowns.set(modelName, Date.now() + 60 * 1000); // 1 minute
  }
};

export const isOpenRouterConfigured = () => Boolean(config.openRouterApiKey);

export const getOpenRouterCandidates = () => {
  const ordered = [];
  if (config.openRouterModel) {
    ordered.push(config.openRouterModel);
  }
  ordered.push(...DEFAULT_OPENROUTER_MODELS);
  return [...new Set(ordered.filter(Boolean))];
};

const postOpenRouterCompletion = async (payload, timeoutMs) =>
  axios.post('https://openrouter.ai/api/v1/chat/completions', payload, {
    headers: {
      Authorization: `Bearer ${config.openRouterApiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': config.frontendUrl || 'https://agri-care-sand.vercel.app',
      'X-Title': 'AgriCare AI',
    },
    timeout: timeoutMs,
  });

const isResponseFormatError = (err) => {
  const status = err?.response?.status;
  if (status !== 400 && status !== 422) return false;
  const msg = JSON.stringify(err?.response?.data || err?.message || '').toLowerCase();
  return msg.includes('response_format') || msg.includes('json_object') || msg.includes('structured');
};

export const generateWithOpenRouter = async ({
  prompt,
  messages = null,
  imagePath = null,
  mimeType = 'image/jpeg',
  expectJson = false,
  timeoutMs = 25000,
  maxTokens = 1024,
}) => {
  if (!isOpenRouterConfigured()) {
    throw new Error('OpenRouter API key is not configured.');
  }

  const formattedMessages = [];

  if (Array.isArray(messages) && messages.length > 0) {
    for (const m of messages) {
      formattedMessages.push({
        role: m.role === 'assistant' ? 'assistant' : m.role === 'system' ? 'system' : 'user',
        content: m.content,
      });
    }
  } else if (imagePath) {
    const base64Image = fs.readFileSync(imagePath).toString('base64');
    formattedMessages.push({
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        {
          type: 'image_url',
          image_url: { url: `data:${mimeType};base64,${base64Image}` },
        },
      ],
    });
  } else {
    formattedMessages.push({ role: 'user', content: prompt });
  }

  const candidates = getOpenRouterCandidates();
  const activeCandidates = candidates.filter((m) => !isCoolingDown(m));
  const modelsToTry = activeCandidates.length > 0 ? activeCandidates : candidates;

  let lastErr = null;

  for (const model of modelsToTry) {
    const payload = {
      model,
      messages: formattedMessages,
      temperature: expectJson ? 0.1 : 0.3,
      max_tokens: maxTokens,
    };

    if (expectJson) {
      payload.response_format = { type: 'json_object' };
    }

    const t0 = Date.now();
    try {
      let res;
      try {
        res = await postOpenRouterCompletion(payload, timeoutMs);
      } catch (reqErr) {
        // Some OpenRouter free vision models reject response_format=json_object — retry without it
        if (expectJson && isResponseFormatError(reqErr)) {
          delete payload.response_format;
          res = await postOpenRouterCompletion(payload, timeoutMs);
        } else {
          throw reqErr;
        }
      }

      const text = res.data?.choices?.[0]?.message?.content;
      const usedModel = res.data?.model || model;
      if (!text) {
        throw new Error(`No content returned from OpenRouter model '${model}'.`);
      }

      console.log(`[OpenRouter] Backup request succeeded with '${usedModel}' in ${Date.now() - t0}ms`);
      return {
        text: typeof text === 'string' ? text : JSON.stringify(text),
        model: usedModel,
      };
    } catch (err) {
      lastErr = err;
      const status = err?.response?.status;
      const errMsg = err?.response?.data?.error?.message || err.message;
      console.warn(`[OpenRouter] Model '${model}' failed (${status || 'ERR'}): ${errMsg}`);

      // Auth failure applies to every model — stop immediately instead of retrying
      if (status === 401 || status === 403) {
        throw new Error(`OpenRouter API key rejected: ${errMsg}`);
      }

      setCooldown(model, status, errMsg);
    }
  }

  const finalMsg = lastErr?.response?.data?.error?.message || lastErr?.message || 'All OpenRouter backup models failed.';
  throw new Error(finalMsg);
};
