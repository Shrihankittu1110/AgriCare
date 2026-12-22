import axios from 'axios';
import fs from 'fs';
import { config } from '../../config/env.js';

export const isOpenRouterConfigured = () => Boolean(config.openRouterApiKey);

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

  const payload = {
    model: config.openRouterModel,
    messages: formattedMessages,
    temperature: expectJson ? 0.1 : 0.3,
    max_tokens: maxTokens,
  };

  if (expectJson) {
    payload.response_format = { type: 'json_object' };
  }

  const t0 = Date.now();
  const res = await axios.post('https://openrouter.ai/api/v1/chat/completions', payload, {
    headers: {
      Authorization: `Bearer ${config.openRouterApiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': config.frontendUrl || 'https://agri-care-sand.vercel.app',
      'X-Title': 'AgriCare AI',
    },
    timeout: timeoutMs,
  });

  const text = res.data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('No content returned from OpenRouter.');
  }

  console.log(`[OpenRouter] Backup request succeeded with '${config.openRouterModel}' in ${Date.now() - t0}ms`);
  return {
    text: typeof text === 'string' ? text : JSON.stringify(text),
    model: config.openRouterModel,
  };
};
