import { config } from '../../config/env.js';
import {
  analyzeCropWithGemini,
  buildCropDiagnosticPrompt,
  normalizeDiagnosis,
} from './geminiVisionProvider.js';
import { parseJsonFromModelText } from '../ai/geminiClient.js';
import { generateWithOpenRouter, isOpenRouterConfigured } from '../ai/openRouterClient.js';
import { analyzeCropDemo } from './demoCropProvider.js';
import { getWeatherData } from '../weather/index.js';
import { generateClimateActionPlan } from '../recommendations/weatherAgronomyEngine.js';

export const detectCropDisease = async ({
  imagePath,
  mimeType,
  targetLanguage = 'en',
  latitude = null,
  longitude = null,
  locationName = null,
}) => {
  const lat = latitude || 16.3067;
  const lon = longitude || 80.4365;

  // Fetch live weather IN PARALLEL with AI vision analysis to cut total scan time!
  const weatherPromise = getWeatherData(lat, lon, locationName || 'Farm Location').catch((err) => {
    console.warn('[CropDetection] Weather correlation unavailable:', err.message);
    return null;
  });

  let result = null;

  // Demo mode is ONLY used when explicitly configured (never silently on live AI errors!)
  if (config.cropDetectionProvider === 'demo') {
    console.log('[CropDetection] Explicitly configured in demo mode');
    result = await analyzeCropDemo(imagePath, targetLanguage);
  } else {
    if (!config.aiProviderApiKey && !isOpenRouterConfigured()) {
      const err = new Error(
        'No live AI provider API key is configured. Set AI_PROVIDER_API_KEY (or OPENROUTER_API_KEY) on the server to analyze crop images.'
      );
      err.statusCode = 503;
      err.code = 'AI_KEY_MISSING';
      throw err;
    }

    // 1. Primary: Google Gemini Vision (Flash-Lite prioritized)
    let geminiErr = null;
    if (config.aiProviderApiKey) {
      try {
        result = await analyzeCropWithGemini(imagePath, mimeType, targetLanguage);
      } catch (err) {
        geminiErr = err;
        console.warn(`[CropDetection] Primary Gemini Vision failed: ${err.message}`);
      }
    }

    // 2. Optional backup: OpenRouter vision model (only if OPENROUTER_API_KEY is configured)
    if (!result && isOpenRouterConfigured()) {
      try {
        console.log(`[CropDetection] Trying backup OpenRouter model: ${config.openRouterModel}...`);
        const prompt = buildCropDiagnosticPrompt(targetLanguage);
        const backup = await generateWithOpenRouter({
          prompt,
          imagePath,
          mimeType,
          expectJson: true,
          timeoutMs: 25000,
        });
        const parsed = parseJsonFromModelText(backup.text);
        result = normalizeDiagnosis(parsed, backup.model, 'OpenRouter Vision AI (Backup)');
        if (geminiErr) {
          result.providerMetadata.fallbackReason = `Gemini failed: ${geminiErr.message}`;
        }
      } catch (backupErr) {
        console.warn(`[CropDetection] Backup OpenRouter failed: ${backupErr.message}`);
        throw geminiErr || backupErr;
      }
    }

    // 3. No fake Tomato Early Blight fallback — surface the real error honestly!
    if (!result) {
      throw geminiErr || new Error('Crop image analysis failed across all configured AI providers.');
    }
  }

  // For non-crop / inconclusive images, do NOT attach weather predictions or treatment plans!
  if (result.healthStatus === 'Inconclusive') {
    result.weatherContext = {};
    result.climateActionPlan = {};
    return result;
  }

  // Await weather (usually already resolved while Gemini ran)
  const weather = await weatherPromise;

  if (weather && weather.current) {
    const temp = weather.current.temperature ?? 28;
    const humidity = weather.current.humidity ?? 75;

    let assessment = '';
    if (humidity > 75) {
      assessment = `High ambient humidity (${humidity}%) significantly elevates spore transmission risk for foliar pathogens.`;
    } else if (temp > 35) {
      assessment = `High thermal conditions (${temp}°C) may accelerate plant water stress and exacerbate leaf curling.`;
    } else {
      assessment = `Moderate environmental conditions (${temp}°C, ${humidity}% humidity) present standard seasonal baseline.`;
    }

    result.weatherContext = {
      temperature: temp,
      humidity: humidity,
      rainfallProbability: weather.forecast?.[0]?.precipitationProbability || 0,
      weatherAssessment: assessment,
    };

    result.climateActionPlan = generateClimateActionPlan({
      cropName: result.crop?.name || 'Crop',
      diseaseName: result.disease?.name || 'Foliar Symptom',
      currentWeather: weather.current,
      forecastDays: weather.forecast || [],
      targetLanguage,
    });
  } else {
    result.weatherContext = {
      temperature: 28,
      humidity: 75,
      rainfallProbability: 30,
      weatherAssessment: 'Seasonal baseline conditions (~28°C, 75% RH). Monitor foliage closely during humid spells.',
    };
    result.climateActionPlan = generateClimateActionPlan({
      cropName: result.crop?.name || 'Crop',
      diseaseName: result.disease?.name || 'Foliar Symptom',
      currentWeather: { temperature: 28, humidity: 75, windSpeed: 10 },
      forecastDays: [{ precipitationProbability: 45, precipitationSum: 3 }],
      targetLanguage,
    });
  }

  return result;
};
