import fs from 'fs';
import { generateWithGeminiFallback, parseJsonFromModelText } from '../ai/geminiClient.js';

const VALID_HEALTH_STATUSES = [
  'Healthy',
  'Suspected Disease',
  'Pest Damage',
  'Nutrient Deficiency',
  'Inconclusive',
  'Unsupported Crop',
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

const isPlaceholderText = (val) => {
  const s = (val || '').trim().toLowerCase();
  return !s || s === 'none' || s === 'n/a' || s === 'not applicable' || s === 'nil';
};

const toCleanList = (val) => toStringArray(val).filter((item) => !isPlaceholderText(item));

export const normalizeDiagnosis = (raw, modelName, providerName = 'Google Gemini Vision AI') => {
  const healthStatus = VALID_HEALTH_STATUSES.includes(raw?.healthStatus)
    ? raw.healthStatus
    : 'Inconclusive';

  const isInconclusive = healthStatus === 'Inconclusive';
  const isUnsupported = healthStatus === 'Unsupported Crop';
  const isNonDiagnostic = isInconclusive || isUnsupported;

  let cropName =
    raw?.crop?.name?.trim() ||
    (isInconclusive ? 'No Crop Detected' : isUnsupported ? 'Unsupported Crop' : 'Unidentified Plant');
  let diseaseName =
    raw?.disease?.name?.trim() ||
    (isUnsupported ? 'Unsupported Crop' : isInconclusive ? 'Not a Crop Image' : 'Inconclusive Observation');

  if (isInconclusive) {
    if (isPlaceholderText(cropName) || /^(inconclusive|unidentified|unknown|not applicable)/i.test(cropName)) {
      cropName = 'No Crop Detected';
    }
    // Never label a non-crop / inconclusive photo as "None / Healthy Crop"
    if (isPlaceholderText(diseaseName) || /healthy|none\s*\/|no disease/i.test(diseaseName)) {
      diseaseName = 'Not a Crop Image';
    }
  } else if (isUnsupported) {
    diseaseName = 'Unsupported Crop';
  }

  const severityEstimate = isNonDiagnostic
    ? 'Inconclusive'
    : VALID_SEVERITIES.includes(raw?.severityEstimate)
    ? raw.severityEstimate
    : healthStatus === 'Healthy'
    ? 'None'
    : 'Inconclusive';

  const visibleSymptoms = isNonDiagnostic ? toCleanList(raw?.visibleSymptoms) : toStringArray(raw?.visibleSymptoms);
  const likelyCauses = isNonDiagnostic ? [] : toCleanList(raw?.likelyCauses);

  return {
    crop: {
      name: cropName,
      scientificName: isInconclusive ? '' : raw?.crop?.scientificName?.trim() || '',
      confidence: isInconclusive ? 0 : clampScore(raw?.crop?.confidence, clampScore(raw?.confidenceScore, 70)),
    },
    disease: {
      name: diseaseName,
      scientificName: isNonDiagnostic ? '' : raw?.disease?.scientificName?.trim() || '',
      confidence: isNonDiagnostic ? 0 : clampScore(raw?.disease?.confidence, clampScore(raw?.confidenceScore, 65)),
    },
    alternativeDiagnosis:
      !isNonDiagnostic &&
      raw?.alternativeDiagnosis?.name &&
      !isPlaceholderText(raw.alternativeDiagnosis.name) &&
      raw.alternativeDiagnosis.name.trim().toLowerCase() !== diseaseName.toLowerCase()
        ? {
            name: raw.alternativeDiagnosis.name.trim(),
            confidence: clampScore(raw.alternativeDiagnosis.confidence, 0),
            reason:
              typeof raw.alternativeDiagnosis.reason === 'string'
                ? raw.alternativeDiagnosis.reason.trim()
                : '',
          }
        : { name: '', confidence: 0, reason: '' },
    healthStatus,
    confidenceScore: clampScore(raw?.confidenceScore, 70),
    severityEstimate,
    visibleSymptoms,
    likelyCauses,
    recommendations: isNonDiagnostic
      ? { cultural: [], organic: [], preventive: [], cautiousChemicalNotes: [] }
      : {
          cultural: toCleanList(raw?.recommendations?.cultural),
          organic: toCleanList(raw?.recommendations?.organic),
          preventive: toCleanList(raw?.recommendations?.preventive),
          cautiousChemicalNotes: toCleanList(raw?.recommendations?.cautiousChemicalNotes),
        },
    expertConsultationNote:
      typeof raw?.expertConsultationNote === 'string' && raw.expertConsultationNote.trim()
        ? raw.expertConsultationNote.trim()
        : isUnsupported
        ? 'AgriCare AI currently supports only 6 crops: Cotton, Paddy (Rice), Tomato, Chilli, Maize (Corn), and Sugarcane.'
        : isInconclusive
        ? 'Please upload a clear, close-up photograph of a crop leaf, stem, or fruit for analysis.'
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

export const buildCropDiagnosticPrompt = (targetLanguage = 'en', scanContext = {}) => {
  const langLabel =
    targetLanguage === 'te'
      ? 'Telugu (తెలుగు)'
      : targetLanguage === 'hi'
      ? 'Hindi (हिन्दी)'
      : 'English';

  const contextHints = [];
  if (scanContext?.plantPart) contextHints.push(`Reported plant part: ${scanContext.plantPart}`);
  if (scanContext?.growthStage) contextHints.push(`Reported crop stage: ${scanContext.growthStage}`);
  const contextBlock =
    contextHints.length > 0
      ? `\nFarmer-provided context (use to distinguish look-alike issues):\n- ${contextHints.join('\n- ')}\n`
      : '';

  return `You are a senior agricultural botanist and plant pathologist specializing in 6 Indian crops ONLY:
SUPPORTED CROPS: Cotton, Paddy (Rice), Tomato, Chilli, Maize (Corn), and Sugarcane.
${contextBlock}

Carefully inspect this image in two steps:
1. IDENTIFY THE EXACT PLANT/CROP FIRST by checking leaf shape, venation (parallel monocot veins like Paddy/Maize/Sugarcane vs netted dicot veins like Cotton/Tomato/Chilli), margins, stem, fruit, flower, boll, or canopy structure.
   - If the image is NOT a plant/crop (e.g. people, road, building, animal, food, blurry/dark), set healthStatus = "Inconclusive", crop.name = "No Crop Detected", disease.name = "Not a Crop Image", severityEstimate = "Inconclusive", and empty arrays [] for recommendations/likelyCauses.
   - If the image IS a plant/crop, BUT is NOT one of the 6 supported crops (for example: Cabbage, Potato, Wheat, Mango, Banana, Rose, Groundnut, Onion, Brinjal, Okra, etc.), set healthStatus = "Unsupported Crop", crop.name = the EXACT detected plant name (e.g. "Cabbage"), disease.name = "Unsupported Crop", severityEstimate = "Inconclusive", and empty arrays [] for recommendations/likelyCauses. Do NOT diagnose it and do NOT pretend it is one of the 6 crops.
2. ONLY IF the crop IS one of Cotton, Paddy (Rice), Tomato, Chilli, Maize (Corn), or Sugarcane, diagnose the actual condition:
   - "Pest Damage": chewed holes, ragged leaf edges, window-pane feeding, frass, caterpillars, pink bollworm, fall armyworm, stem borer, BPH, thrips, mites, whiteflies, aphids, pyrilla.
   - "Suspected Disease": distinct fungal/bacterial/viral signs (blight, blast, leaf spot, red rot, smut, pokkah boeng, anthracnose, leaf curl, wilt, powdery mildew, boll rot).
   - "Nutrient Deficiency": interveinal/uniform yellowing, purpling, scorched margins without pathogen lesions.
   - "Healthy": normal vibrant tissue or normal mature harvest stage (e.g. opened cotton bolls).

Be concise and accurate (2-3 crisp bullet points per list).
Write all explanations in ${langLabel}. Keep healthStatus and severityEstimate strictly in the allowed English enum values below. Keep scientific names and dosage units (ml/L, g/L) recognizable.

Return ONLY valid JSON:
{
  "crop": { "name": "Cotton | Paddy | Tomato | Chilli | Maize | Sugarcane | exact other plant name | 'No Crop Detected'", "scientificName": "Latin binomial or empty string", "confidence": 0-100 },
  "disease": { "name": "Specific disease/pest/deficiency, 'None / Healthy Crop' (ONLY if Healthy), 'Not a Crop Image' (if Inconclusive), or 'Unsupported Crop'", "scientificName": "Pathogen or pest Latin name or empty string", "confidence": 0-100 },
  "alternativeDiagnosis": { "name": "2nd most likely disease/pest if symptoms could overlap, else empty string", "confidence": 0-100, "reason": "Brief visual difference to check" },
  "healthStatus": "Healthy" | "Suspected Disease" | "Pest Damage" | "Nutrient Deficiency" | "Inconclusive" | "Unsupported Crop",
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

export const analyzeCropWithGemini = async (
  imagePath,
  mimeType = 'image/jpeg',
  targetLanguage = 'en',
  scanContext = {}
) => {
  const imageBytes = fs.readFileSync(imagePath);
  const base64Image = imageBytes.toString('base64');
  const prompt = buildCropDiagnosticPrompt(targetLanguage, scanContext);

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
    timeoutMs: 15000,
    requireImage: true,
    contextLabel: 'Crop image analysis',
  });

  const parsed = parseJsonFromModelText(text);
  return normalizeDiagnosis(parsed, model);
};
