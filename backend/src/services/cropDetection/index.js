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
import {
  identifySupportedCrop,
  matchDiseaseFromDataset,
} from '../../data/cropDiseaseDataset.js';

export const buildUnsupportedCropMessage = (detectedCrop, targetLanguage = 'en') => {
  const name = detectedCrop || 'this plant';
  if (targetLanguage === 'te') {
    return `నేను ప్రస్తుతం కేవలం 6 పంటలకు మాత్రమే వ్యాధి నిర్ధారణ చేయగలను: పత్తి, వరి, టమాటా, మిరప, మొక్కజొన్న మరియు చెరకు. "${name}" పంటకు ప్రస్తుతం అంచనా వేయలేను.`;
  }
  if (targetLanguage === 'hi') {
    return `मैं अभी केवल 6 फसलों की ही जांच कर सकता हूँ: कपास, धान, टमाटर, मिर्च, मक्का और गन्ना। मैं "${name}" के लिए रोग की भविष्यवाणी नहीं कर सकता।`;
  }
  return `AgriCare AI currently supports only 6 crops: Cotton, Paddy (Rice), Tomato, Chilli, Maize (Corn), and Sugarcane. I cannot predict diseases for "${name}" yet.`;
};

export const applySupportedCropAndDatasetRules = (result, targetLanguage = 'en') => {
  // 1. Non-crop / unclear image -> no weather, no treatments, no dataset match
  if (result.healthStatus === 'Inconclusive') {
    result.cropKey = '';
    result.waterProfile = {};
    result.datasetMatch = { matched: false, recordId: '', recentYears: [], sourceRef: '', label: '' };
    result.weatherContext = {};
    result.climateActionPlan = {};
    return { result, supportedCrop: null };
  }

  // 2. Strict 6-crop gate (even if LLM forgot to set "Unsupported Crop")
  const supportedCrop = identifySupportedCrop(result.crop?.name, result.crop?.scientificName);
  if (!supportedCrop || result.healthStatus === 'Unsupported Crop') {
    const detectedName =
      result.crop?.name && !/^unsupported crop$/i.test(result.crop.name)
        ? result.crop.name
        : 'Unknown Plant';

    result.crop = {
      name: detectedName,
      scientificName: result.crop?.scientificName || '',
      confidence: result.crop?.confidence || 0,
    };
    result.cropKey = '';
    result.disease = { name: 'Unsupported Crop', scientificName: '', confidence: 0 };
    result.healthStatus = 'Unsupported Crop';
    result.severityEstimate = 'Inconclusive';
    result.visibleSymptoms = [buildUnsupportedCropMessage(detectedName, targetLanguage)];
    result.likelyCauses = [];
    result.recommendations = { cultural: [], organic: [], preventive: [], cautiousChemicalNotes: [] };
    result.waterProfile = {};
    result.datasetMatch = { matched: false, recordId: '', recentYears: [], sourceRef: '', label: '' };
    result.weatherContext = {};
    result.climateActionPlan = {};
    result.expertConsultationNote = buildUnsupportedCropMessage(detectedName, targetLanguage);
    return { result, supportedCrop: null };
  }

  // 3. Valid supported crop -> normalize canonical key & water profile
  result.cropKey = supportedCrop.key;
  if (targetLanguage === 'en') {
    result.crop.name = supportedCrop.displayName;
  }
  result.crop.scientificName = result.crop.scientificName || supportedCrop.scientificName;
  result.waterProfile = {
    level: supportedCrop.waterProfile.level,
    needMm: supportedCrop.waterProfile.needMm,
    method: supportedCrop.waterProfile.method,
  };

  // 4. Hybrid 3-Year Dataset Match vs Novel AI Prediction
  if (result.healthStatus === 'Healthy') {
    result.datasetMatch = {
      matched: false,
      recordId: '',
      recentYears: [],
      sourceRef: '',
      label: 'Healthy Crop Check (AI Vision)',
    };
  } else {
    const matchedRecord = matchDiseaseFromDataset(
      supportedCrop.key,
      result.disease?.name,
      result.visibleSymptoms
    );

    if (matchedRecord) {
      result.disease.scientificName = matchedRecord.pathogen || result.disease.scientificName;
      result.healthStatus = matchedRecord.category || result.healthStatus;
      result.datasetMatch = {
        matched: true,
        recordId: matchedRecord.id,
        recentYears: matchedRecord.recentYears,
        sourceRef: matchedRecord.sourceRef,
        label: `Verified 3-Year Dataset Match (${matchedRecord.recentYears[0]}–${matchedRecord.recentYears[matchedRecord.recentYears.length - 1]})`,
      };

      // In English, directly ground diagnosis with our curated ICAR/ANGRAU dataset record.
      // In Telugu/Hindi, keep Gemini's localized text (while preserving verified pathogen & dataset badge!).
      if (targetLanguage === 'en') {
        result.disease.name = matchedRecord.diseaseName;
        result.visibleSymptoms = matchedRecord.symptoms;
        result.likelyCauses = matchedRecord.causes;
        result.recommendations = matchedRecord.recommendations;
        result.expertConsultationNote = matchedRecord.expertEscalation;
      }
    } else {
      // New / unlisted disease not in our 3-year dataset -> keep live AI prediction!
      result.datasetMatch = {
        matched: false,
        recordId: '',
        recentYears: [],
        sourceRef: '',
        label: 'AI Model Detection (New / Unlisted Issue)',
      };
    }
  }

  return { result, supportedCrop };
};

export const detectCropDisease = async ({
  imagePath,
  mimeType,
  targetLanguage = 'en',
  latitude = null,
  longitude = null,
  locationName = null,
  scanContext = {},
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
        result = await analyzeCropWithGemini(imagePath, mimeType, targetLanguage, scanContext);
      } catch (err) {
        geminiErr = err;
        console.warn(`[CropDetection] Primary Gemini Vision failed: ${err.message}`);
      }
    }

    // 2. Optional backup: OpenRouter vision model (only if OPENROUTER_API_KEY is configured)
    if (!result && isOpenRouterConfigured()) {
      try {
        console.log(`[CropDetection] Trying backup OpenRouter model: ${config.openRouterModel}...`);
        const prompt = buildCropDiagnosticPrompt(targetLanguage, scanContext);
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

  // Apply strict 6-crop gate + 3-year dataset match (vs new AI disease detection)
  const { result: processedResult, supportedCrop } = applySupportedCropAndDatasetRules(
    result,
    targetLanguage
  );

  // Stop here for Inconclusive or Unsupported Crop — NO weather or treatment plan!
  if (!supportedCrop) {
    return processedResult;
  }

  // Attach crop-specific weather & water-requirement action plan
  const weather = await weatherPromise;

  if (weather && weather.current) {
    const temp = weather.current.temperature ?? 28;
    const humidity = weather.current.humidity ?? 75;

    let assessment = '';
    if (supportedCrop.key === 'paddy' && temp >= 35) {
      assessment = `High heat (${temp}°C): Paddy has VERY HIGH water demand — maintain 2–5 cm shallow standing water carefully.`;
    } else if ((supportedCrop.key === 'cotton' || supportedCrop.key === 'chilli') && humidity > 75) {
      assessment = `High humidity (${humidity}%) for ${supportedCrop.displayName}: avoid waterlogging and watch closely for fungal rot/leaf spots.`;
    } else if (humidity > 75) {
      assessment = `High ambient humidity (${humidity}%) elevates foliar disease risk for ${supportedCrop.displayName}.`;
    } else if (temp > 35) {
      assessment = `High temperature (${temp}°C) increases water stress and sucking pest activity in ${supportedCrop.displayName}.`;
    } else {
      assessment = `Moderate conditions (${temp}°C, ${humidity}% humidity) for ${supportedCrop.displayName} (water need: ${supportedCrop.waterProfile.level}).`;
    }

    processedResult.weatherContext = {
      temperature: temp,
      humidity,
      rainfallProbability: weather.forecast?.[0]?.precipitationProbability || 0,
      weatherAssessment: assessment,
    };

    processedResult.climateActionPlan = generateClimateActionPlan({
      cropName: supportedCrop.name,
      cropKey: supportedCrop.key,
      diseaseName: processedResult.disease?.name || 'Foliar Symptom',
      currentWeather: weather.current,
      forecastDays: weather.forecast || [],
      targetLanguage,
    });
  } else {
    processedResult.weatherContext = {
      temperature: 28,
      humidity: 75,
      rainfallProbability: 30,
      weatherAssessment: `Seasonal baseline (~28°C, 75% RH) for ${supportedCrop.displayName} (water need: ${supportedCrop.waterProfile.level}).`,
    };
    processedResult.climateActionPlan = generateClimateActionPlan({
      cropName: supportedCrop.name,
      cropKey: supportedCrop.key,
      diseaseName: processedResult.disease?.name || 'Foliar Symptom',
      currentWeather: { temperature: 28, humidity: 75, windSpeed: 10 },
      forecastDays: [{ precipitationProbability: 45, precipitationSum: 3 }],
      targetLanguage,
    });
  }

  return processedResult;
};
