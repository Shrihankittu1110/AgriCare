import { config } from '../../config/env.js';
import { askGeminiAssistant } from './geminiAssistantProvider.js';
import { generateWithOpenRouter, isOpenRouterConfigured } from './openRouterClient.js';
import { askDemoAssistant } from './demoAssistantProvider.js';

export const askAssistant = async ({
  messages,
  targetLanguage = 'en',
  cropContext = null,
  weatherContext = null,
}) => {
  const hasGemini = Boolean(config.aiProviderApiKey);

  if (hasGemini) {
    try {
      return await askGeminiAssistant({ messages, targetLanguage, cropContext, weatherContext });
    } catch (err) {
      console.warn(`[Assistant] Gemini request failed (${err.message}).`);
      if (!isOpenRouterConfigured()) {
        const demoResult = await askDemoAssistant({ messages, targetLanguage, cropContext, weatherContext });
        demoResult.providerMetadata.fallbackReason = err.message;
        return demoResult;
      }
    }
  }

  if (isOpenRouterConfigured()) {
    try {
      const langInstruction =
        targetLanguage === 'te'
          ? 'Reply in natural, fluent Telugu (తెలుగు).'
          : targetLanguage === 'hi'
          ? 'Reply in natural, fluent Hindi (हिन्दी).'
          : 'Reply in clear, practical English accessible to farmers.';

      let systemPrompt = `You are "AgriCare AI", a senior agronomist. Provide cautious, scientifically grounded farming advice and recommend consulting local KVK/extension officers before chemical use. ${langInstruction}`;
      if (cropContext) {
        systemPrompt += `\n[Crop Context]: ${cropContext.cropName || 'Unknown'} — ${cropContext.diseaseName || 'None'} (${cropContext.healthStatus || 'N/A'})`;
      }
      if (weatherContext) {
        systemPrompt += `\n[Weather]: ${weatherContext.temperature}°C, ${weatherContext.condition}, ${weatherContext.humidity}% RH`;
      }

      const backup = await generateWithOpenRouter({
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        timeoutMs: 22000,
        maxTokens: 900,
      });

      return {
        content: backup.text,
        providerMetadata: {
          provider: 'OpenRouter AI (Backup)',
          model: backup.model,
          isDemoMode: false,
        },
      };
    } catch (backupErr) {
      console.warn(`[Assistant] OpenRouter backup failed (${backupErr.message}). Falling back to demo mode.`);
    }
  }

  return askDemoAssistant({ messages, targetLanguage, cropContext, weatherContext });
};
