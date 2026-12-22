import fs from 'fs';
import { generateWithGeminiFallback, parseJsonFromModelText } from '../ai/geminiClient.js';

const VALID_HEALTH_STATUSES = [
  'Healthy',
  'Suspected Disease',
  'Pest Damage',
  'Nutrient Deficiency',
  'Inconclusive',
];

const VALID_SEVERITIES = ['None', 'Low', 'Moderate', 'High', 'Severe', 'Inconclusive'];

const toStringArray = (val, fallback = []) => {
  if (!Array.isArray(val)) return fallback;
  return val
    .map((item) => (typeof item === 'string' ? item.trim() : String(item || '').trim()))
    .filter(Boolean)
    .slice(0, 6);
};

const clampScore = (val, fallback = 70) => {
  const num = Number(val);
  if (Number.isNaN(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
};

export const normalizeDiagnosis = (raw, modelName, providerName = 'Google Gemini Vision AI') => {
  const cropName = raw?.crop?.name?.trim() || 'Unidentified Plant';
  const diseaseName = raw?.disease?.name?.trim() || 'Inconclusive Observation';
  const healthStatus = VALID_HEALTH_STATUSES.includes(raw?.healthStatus)
    ? raw.healthStatus
    : 'Inconclusive';
  const severityEstimate = VALID_SEVERITIES.includes(raw?.severityEstimate)
    ? raw.severityEstimate
    : healthStatus === 'Healthy'
    ? 'None'
    : 'Inconclusive';

  return {
    crop: {
      name: cropName,
      scientificName: raw?.crop?.scientificName?.trim() || '',
      confidence: clampScore(raw?.crop?.confidence, clampScore(raw?.confidenceScore, 70)),
    },
    disease: {
      name: diseaseName,
      scientificName: raw?.disease?.scientificName?.trim() || '',
      confidence: clampScore(raw?.disease?.confidence, clampScore(raw?.confidenceScore, 65)),
    },
    healthStatus,
    confidenceScore: clampScore(raw?.confidenceScore, 70),
    severityEstimate,
    visibleSymptoms: toStringArray(raw?.visibleSymptoms),
    likelyCauses: toStringArray(raw?.likelyCauses),
    recommendations: {
      cultural: toStringArray(raw?.recommendations?.cultural),
      organic: toStringArray(raw?.recommendations?.organic),
      preventive: toStringArray(raw?.recommendations?.preventive),
      cautiousChemicalNotes: toStringArray(raw?.recommendations?.cautiousChemicalNotes),
    },
    expertConsultationNote:
      typeof raw?.expertConsultationNote === 'string' && raw.expertConsultationNote.trim()
        ? raw.expertConsultationNote.trim()
        : 'Consult your local Krishi Vigyan Kendra (KVK) or agricultural extension officer if symptoms spread rapidly.',
    disclaimer:
      typeof raw?.disclaimer === 'string' && raw.disclaimer.trim()
        ? raw.disclaimer.trim()
        : 'AI-generated results provide preliminary guidance, not a certified laboratory diagnosis. Consult a qualified agricultural expert when symptoms are unclear or the crop is seriously affected.',
    providerMetadata: {
      provider: providerName,
      model: modelName,
      isDemoMode: false,
      fallbackReason: '',
    },
  };
};

export const buildCropDiagnosticPrompt = (targetLanguage = 'en') => {
  const langLabel =
    targetLanguage === 'te'
      ? 'Telugu (తెలుగు)'
      : targetLanguage === 'hi'
      ? 'Hindi (हिन्दी)'
      : 'English';

  return `You are a senior agricultural botanist and plant pathologist.
Carefully inspect this image in two steps:
1. IDENTIFY THE EXACT PLANT/CROP FIRST by looking at leaf shape, venation (parallel monocot veins like maize/rice/sugarcane/wheat vs netted dicot veins like tomato/cotton/chilli/mango/rose), margins, stem, fruit, flower, boll, or canopy structure. Do NOT guess Tomato unless it clearly shows tomato foliage/fruit.
2. DIAGNOSE THE ACTUAL CONDITION visible in the image:
   - "Pest Damage": chewed holes, ragged leaf edges, window-pane feeding, frass, caterpillars, aphids, whiteflies, thrips, mites, leaf mines, or stem borers (e.g., Fall Armyworm on Maize).
   - "Suspected Disease": distinct fungal/bacterial/viral signs (concentric spots, powdery/downy mold, rust pustules, water-soaked blight, leaf curl/mosaic/vein thickening, rot).
   - "Nutrient Deficiency": interveinal/uniform yellowing, purpling, scorched margins without pathogen lesions.
   - "Healthy": normal vibrant tissue or normal mature harvest stage (e.g., opened cotton bolls).
   - "Inconclusive": blurry, too dark, too distant, or NOT a plant/crop. Never fabricate a disease if unsure; lower confidenceScore honestly.

Be concise and accurate (2-3 crisp bullet points per list).
Write all explanations in ${langLabel}. Keep healthStatus and severityEstimate strictly in the allowed English enum values below. Keep scientific names and dosage units (ml/L, g/L) recognizable.

Return ONLY valid JSON:
{
  "crop": { "name": "Exact common plant/crop name", "scientificName": "Latin binomial or empty string", "confidence": 0-100 },
  "disease": { "name": "Specific disease/pest/deficiency or 'None / Healthy Crop'", "scientificName": "Pathogen or pest Latin name or empty string", "confidence": 0-100 },
  "healthStatus": "Healthy" | "Suspected Disease" | "Pest Damage" | "Nutrient Deficiency" | "Inconclusive",
  "confidenceScore": 0-100,
  "severityEstimate": "None" | "Low" | "Moderate" | "High" | "Severe" | "Inconclusive",
  "visibleSymptoms": ["specific symptom seen in this photo"],
  "likelyCauses": ["likely biological or environmental cause"],
  "recommendations": {
    "cultural": ["field/cultural action"],
    "organic": ["natural/bio-control action with safe dosage"],
    "preventive": ["long-term prevention step"],
    "cautiousChemicalNotes": ["conservative label/KVK-guided chemical note if relevant"]
  },
  "expertConsultationNote": "When to contact KVK / agronomist",
  "disclaimer": "Preliminary AI guidance, not a certified lab diagnosis."
}`;
};

export const analyzeCropWithGemini = async (imagePath, mimeType = 'image/jpeg', targetLanguage = 'en') => {
  const imageBytes = fs.readFileSync(imagePath);
  const base64Image = imageBytes.toString('base64');
  const prompt = buildCropDiagnosticPrompt(targetLanguage);

  const payload = {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: base64Image,
            },
          },
        ],
      },
    ],
    generationConfig: {
      response_mime_type: 'application/json',
      temperature: 0.1,
      maxOutputTokens: 1024,
    },
  };

  const { text, model } = await generateWithGeminiFallback({
    payload,
    timeoutMs: 22000,
    requireImage: true,
    contextLabel: 'Crop image analysis',
  });

  const parsed = parseJsonFromModelText(text);
  return normalizeDiagnosis(parsed, model);
};
