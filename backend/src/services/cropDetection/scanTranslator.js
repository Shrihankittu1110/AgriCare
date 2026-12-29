import { config } from '../../config/env.js';
import { generateWithGeminiFallback, parseJsonFromModelText } from '../ai/geminiClient.js';
import { generateWithOpenRouter, isOpenRouterConfigured } from '../ai/openRouterClient.js';
import { generateClimateActionPlan } from '../recommendations/weatherAgronomyEngine.js';

export const extractScanSnapshot = (scan) => ({
  crop: {
    name: scan.crop?.name || '',
    scientificName: scan.crop?.scientificName || '',
    confidence: scan.crop?.confidence ?? 0,
  },
  disease: {
    name: scan.disease?.name || '',
    scientificName: scan.disease?.scientificName || '',
    confidence: scan.disease?.confidence ?? 0,
  },
  healthStatus: scan.healthStatus || 'Inconclusive',
  severityEstimate: scan.severityEstimate || 'Inconclusive',
  visibleSymptoms: Array.isArray(scan.visibleSymptoms) ? [...scan.visibleSymptoms] : [],
  likelyCauses: Array.isArray(scan.likelyCauses) ? [...scan.likelyCauses] : [],
  recommendations: {
    cultural: Array.isArray(scan.recommendations?.cultural) ? [...scan.recommendations.cultural] : [],
    organic: Array.isArray(scan.recommendations?.organic) ? [...scan.recommendations.organic] : [],
    preventive: Array.isArray(scan.recommendations?.preventive) ? [...scan.recommendations.preventive] : [],
    cautiousChemicalNotes: Array.isArray(scan.recommendations?.cautiousChemicalNotes)
      ? [...scan.recommendations.cautiousChemicalNotes]
      : [],
  },
  climateActionPlan: scan.climateActionPlan
    ? {
        climateSummary: scan.climateActionPlan.climateSummary || '',
        predictedImpact: scan.climateActionPlan.predictedImpact || '',
        immediateNaturalAction: scan.climateActionPlan.immediateNaturalAction || '',
        chemicalAction: scan.climateActionPlan.chemicalAction || '',
        irrigationGuidance: scan.climateActionPlan.irrigationGuidance || '',
        timelineGuidance: scan.climateActionPlan.timelineGuidance || '',
      }
    : {},
  expertConsultationNote: scan.expertConsultationNote || '',
  disclaimer: scan.disclaimer || '',
});

export const translateScanData = async (
  sourceSnapshot,
  weatherContext,
  targetLanguage = 'en',
  cropKey = null
) => {
  const lang = ['en', 'te', 'hi'].includes(targetLanguage) ? targetLanguage : 'en';

  const isNonDiagnostic =
    sourceSnapshot.healthStatus === 'Inconclusive' ||
    sourceSnapshot.healthStatus === 'Unsupported Crop' ||
    /inconclusive|unsupported crop|నిర్ధారణ కాలేదు|अस्पष्ट|మద్దతు లేదు|असमर्थित/i.test(
      sourceSnapshot.healthStatus || ''
    );

  const climateActionPlan = isNonDiagnostic
    ? {}
    : generateClimateActionPlan({
        cropName: sourceSnapshot.crop?.name || 'Crop',
        cropKey,
        diseaseName: sourceSnapshot.disease?.name || 'Foliar Condition',
        currentWeather: weatherContext || {},
        forecastDays: [{ precipitationProbability: weatherContext?.rainfallProbability || 40 }],
        targetLanguage: lang,
      });

  if ((!config.aiProviderApiKey && !isOpenRouterConfigured()) || config.cropDetectionProvider === 'demo') {
    return {
      ...sourceSnapshot,
      climateActionPlan,
      language: lang,
      translated: false,
      warning: 'Live AI translation is unavailable in demo mode. Showing original diagnosis with localized weather plan.',
    };
  }

  const targetLangName =
    lang === 'te' ? 'Telugu (తెలుగు)' : lang === 'hi' ? 'Hindi (हिन्दी)' : 'English';

  const prompt = `Translate this agricultural crop diagnosis JSON accurately into ${targetLangName}.
Preserve scientific names, numbers, and chemical dosage units (e.g. "5 ml/L", "2.5 g/L", "Trichoderma viride").
Keep healthStatus and severityEstimate natural or keep recognizable terms.
Do NOT invent or change any diagnosis facts.

Source JSON:
${JSON.stringify({
  cropName: sourceSnapshot.crop?.name,
  diseaseName: sourceSnapshot.disease?.name,
  healthStatus: sourceSnapshot.healthStatus,
  severityEstimate: sourceSnapshot.severityEstimate,
  visibleSymptoms: sourceSnapshot.visibleSymptoms,
  likelyCauses: sourceSnapshot.likelyCauses,
  recommendations: sourceSnapshot.recommendations,
  expertConsultationNote: sourceSnapshot.expertConsultationNote,
  disclaimer: sourceSnapshot.disclaimer,
})}

Return ONLY valid JSON:
{
  "cropName": "...",
  "diseaseName": "...",
  "healthStatus": "...",
  "severityEstimate": "...",
  "visibleSymptoms": ["..."],
  "likelyCauses": ["..."],
  "recommendations": {
    "cultural": ["..."],
    "organic": ["..."],
    "preventive": ["..."],
    "cautiousChemicalNotes": ["..."]
  },
  "expertConsultationNote": "...",
  "disclaimer": "..."
}`;

  try {
    let text = null;

    if (config.aiProviderApiKey) {
      try {
        const gem = await generateWithGeminiFallback({
          payload: {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              response_mime_type: 'application/json',
              temperature: 0.1,
              maxOutputTokens: 1024,
            },
          },
          timeoutMs: 18000,
          requireImage: false,
          contextLabel: 'Report translation',
        });
        text = gem.text;
      } catch (gemErr) {
        if (!isOpenRouterConfigured()) throw gemErr;
        console.warn('[ScanTranslator] Gemini failed, trying OpenRouter backup:', gemErr.message);
      }
    }

    if (!text && isOpenRouterConfigured()) {
      const backup = await generateWithOpenRouter({
        prompt,
        expectJson: true,
        timeoutMs: 20000,
      });
      text = backup.text;
    }

    const parsed = parseJsonFromModelText(text);

    return {
      crop: {
        ...sourceSnapshot.crop,
        name: parsed.cropName || sourceSnapshot.crop?.name,
      },
      disease: {
        ...sourceSnapshot.disease,
        name: parsed.diseaseName || sourceSnapshot.disease?.name,
      },
      healthStatus: parsed.healthStatus || sourceSnapshot.healthStatus,
      severityEstimate: parsed.severityEstimate || sourceSnapshot.severityEstimate,
      visibleSymptoms: Array.isArray(parsed.visibleSymptoms) ? parsed.visibleSymptoms : sourceSnapshot.visibleSymptoms,
      likelyCauses: Array.isArray(parsed.likelyCauses) ? parsed.likelyCauses : sourceSnapshot.likelyCauses,
      recommendations: {
        cultural: Array.isArray(parsed.recommendations?.cultural)
          ? parsed.recommendations.cultural
          : sourceSnapshot.recommendations?.cultural || [],
        organic: Array.isArray(parsed.recommendations?.organic)
          ? parsed.recommendations.organic
          : sourceSnapshot.recommendations?.organic || [],
        preventive: Array.isArray(parsed.recommendations?.preventive)
          ? parsed.recommendations.preventive
          : sourceSnapshot.recommendations?.preventive || [],
        cautiousChemicalNotes: Array.isArray(parsed.recommendations?.cautiousChemicalNotes)
          ? parsed.recommendations.cautiousChemicalNotes
          : sourceSnapshot.recommendations?.cautiousChemicalNotes || [],
      },
      climateActionPlan,
      expertConsultationNote: parsed.expertConsultationNote || sourceSnapshot.expertConsultationNote,
      disclaimer: parsed.disclaimer || sourceSnapshot.disclaimer,
      language: lang,
      translated: true,
    };
  } catch (err) {
    // NEVER corrupt the report with hardcoded Tomato Early Blight glossary symptoms!
    console.warn('[ScanTranslator] Translation failed, preserving original diagnosis:', err.message);
    return {
      ...sourceSnapshot,
      climateActionPlan,
      language: lang,
      translated: false,
      warning: err.message || 'Translation temporarily unavailable. Original diagnosis preserved.',
    };
  }
};
