import { generateWithGeminiFallback } from './geminiClient.js';

export const askGeminiAssistant = async ({
  messages,
  targetLanguage = 'en',
  cropContext = null,
  weatherContext = null,
}) => {
  const langInstruction =
    targetLanguage === 'te'
      ? 'You MUST reply in natural, fluent Telugu (తెలుగు). Keep scientific names and standard agrochemical units in recognizable format.'
      : targetLanguage === 'hi'
      ? 'You MUST reply in natural, fluent Hindi (हिन्दी). Keep scientific names and standard agrochemical units in recognizable format.'
      : 'Reply in clear, professional English accessible to farmers.';

  let contextPrefix = `You are "AgriCare AI", a certified senior agronomist and practical farming consultant.
Guidelines:
1. Provide practical, cautious, scientifically sound agronomic advice.
2. Ground all advice in established agricultural science and good agronomic practices (GAP).
3. Do not invent chemical approvals or promote dangerous pesticide usage. Any chemical guidance must mention checking local label directions and consulting the local agricultural extension officer.
4. ${langInstruction}
`;

  if (cropContext) {
    contextPrefix += `\n[Active Crop Context]: Crop: ${cropContext.cropName || 'Unknown'}, Detected Condition: ${cropContext.diseaseName || 'None'}, Status: ${cropContext.healthStatus || 'N/A'}`;
  }

  if (weatherContext) {
    const parts = [];
    if (weatherContext.locationName) parts.push(`Location: ${weatherContext.locationName}`);
    if (weatherContext.temperature != null) parts.push(`Temp: ${weatherContext.temperature}°C`);
    if (weatherContext.condition) parts.push(`Condition: ${weatherContext.condition}`);
    if (weatherContext.humidity != null) parts.push(`Humidity: ${weatherContext.humidity}%`);
    if (parts.length > 0) {
      contextPrefix += `\n[Local Weather Context]: ${parts.join(', ')}`;
    }
  }

  const formattedContents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  if (formattedContents.length > 0 && formattedContents[0].role === 'user') {
    formattedContents[0].parts[0].text = `${contextPrefix}\n\nUser Question:\n${formattedContents[0].parts[0].text}`;
  }

  const payload = {
    contents: formattedContents,
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 900,
    },
  };

  const { text, model } = await generateWithGeminiFallback({
    payload,
    timeoutMs: 22000,
    requireImage: false,
    contextLabel: 'AI assistant response',
  });

  return {
    content: text,
    providerMetadata: {
      provider: 'Google Gemini Generative AI',
      model,
      isDemoMode: false,
    },
  };
};
