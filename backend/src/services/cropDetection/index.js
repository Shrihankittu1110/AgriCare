import { config } from '../../config/env.js';
import { analyzeCropWithGemini } from './geminiVisionProvider.js';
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
    if (!config.aiProviderApiKey || config.aiProviderApiKey.trim().length === 0) {
      const err = new Error(
        'Gemini API key is missing. Configure AI_PROVIDER_API_KEY on the server to analyze real crop images.'
      );
      err.statusCode = 503;
      err.code = 'AI_KEY_MISSING';
      throw err;
    }

    // Run real Gemini Vision analysis — if it fails, propagate the REAL error instead of returning fake Tomato Early Blight!
    result = await analyzeCropWithGemini(imagePath, mimeType, targetLanguage);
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
