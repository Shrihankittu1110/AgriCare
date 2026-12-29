import { getSupportedCropByKey, identifySupportedCrop } from '../../data/cropDiseaseDataset.js';

/**
 * Generates grounded agronomic advisories based on meteorological metrics
 * Never claims that weather conditions alone prove disease presence.
 */
export const evaluateWeatherAgronomy = (currentWeather, forecastDays = [], cropContext = null) => {
  const alerts = [];
  const { temperature, humidity, windSpeed, precipitation } = currentWeather;

  // 1. Fungal and Bacterial Foliar Disease Risk
  if (humidity >= 80 && temperature >= 18 && temperature <= 30) {
    alerts.push({
      id: 'fungal-risk',
      type: 'warning',
      title: 'High Fungal Sporulation Risk',
      message:
        'Sustained high relative humidity (>80%) combined with moderate temperatures favors spore germination for common fungal pathogens (such as leaf spots and blights). Monitor leaf canopies closely and ensure good inter-row aeration.',
      actionableAdvice: 'Scout lower leaves for early lesions; ensure drainage channels are free of standing water.',
    });
  }

  // 2. Rainfall & Spray Planning
  const upcomingRain = forecastDays.slice(0, 2).some((f) => f.precipitationProbability >= 50 || f.precipitationSum >= 5);
  if (upcomingRain || precipitation > 2) {
    alerts.push({
      id: 'rain-spray-warning',
      type: 'caution',
      title: 'Rain Expected: Postpone Foliar Sprays',
      message:
        'Significant precipitation is forecast within 24-48 hours. Foliar sprays of micronutrients or protective treatments may be washed off, reducing efficacy and causing environmental runoff.',
      actionableAdvice: 'Delay foliar fertilizer or pest control applications until after rain passes and foliage dries.',
    });
  }

  // 3. Wind Drift Hazard
  if (windSpeed >= 20) {
    alerts.push({
      id: 'wind-drift-hazard',
      type: 'caution',
      title: 'High Wind Velocity: Spray Drift Hazard',
      message:
        `Current wind speeds (~${windSpeed} km/h) exceed recommended thresholds for spraying. Chemical spray droplets are prone to off-target drift, risking non-target vegetation and worker exposure.`,
      actionableAdvice: 'Avoid spraying until wind subsides below 15 km/h, preferably in the calm early morning.',
    });
  }

  // 4. Heat Stress Warning
  if (temperature >= 38) {
    alerts.push({
      id: 'heat-stress',
      type: 'info',
      title: 'High Temperature Stress Warning',
      message:
        `Extreme heat (~${temperature}°C) increases evapotranspiration and flower/fruit drop in sensitive crops.`,
      actionableAdvice: 'Provide light irrigation during cooler morning or late evening hours; consider organic mulch to retain soil moisture.',
    });
  }

  // 5. Default favorable condition notice if no risks
  if (alerts.length === 0) {
    alerts.push({
      id: 'favorable-weather',
      type: 'success',
      title: 'Favorable Farming Conditions',
      message:
        'Current temperature, humidity, and wind speeds are within normal agronomic ranges for field maintenance and cultural operations.',
      actionableAdvice: 'Maintain regular field weeding and scheduled irrigation according to crop stage.',
    });
  }

  return alerts;
};

const getCropSpecificIrrigation = ({ crop, lang, rainNext48h, temp }) => {
  if (!crop) {
    if (lang === 'te') {
      return rainNext48h
        ? 'రాబోయే 48 గంటల్లో వర్ష సూచన ఉన్నందున నీటి తడులు నిలిపివేయండి మరియు డ్రైనేజీ కాలువలు శుభ్రం చేయండి.'
        : 'నేలలో తేమను బట్టి ఉదయం వేళల్లో మాత్రమే తేలికపాటి నీటి తడులు ఇవ్వండి.';
    }
    if (lang === 'hi') {
      return rainNext48h
        ? 'आगामी 48 घंटों में वर्षा की संभावना को देखते हुए सिंचाई स्थगित करें और जल निकासी सुनिश्चित करें।'
        : 'मिट्टी की नमी देखकर केवल सुबह के समय हल्की सिंचाई करें।';
    }
    return rainNext48h
      ? 'Postpone scheduled irrigation for the next 48 hours and clear drainage furrows.'
      : 'Maintain light morning irrigation based on soil moisture.';
  }

  const key = crop.key;
  const hot = temp >= 35;

  const map = {
    paddy: {
      en: rainNext48h
        ? `Water Need: VERY HIGH (${crop.waterProfile.needMm}). Expected rain helps maintain shallow standing water (2–5 cm). Drain any excess deep water to avoid BPH & Sheath Blight.`
        : `Water Need: VERY HIGH (${crop.waterProfile.needMm}). Maintain 2–5 cm shallow standing water using Alternate Wetting & Drying (AWD)${hot ? '; avoid letting soil crack during high heat' : ''}. Drain 10–14 days before harvest.`,
      te: rainNext48h
        ? `నీటి అవసరం: చాలా ఎక్కువ (${crop.waterProfile.needMm}). వర్షం వలన 2–5 సెం.మీ పల్చని నీరు సరిపోతుంది. మరీ ఎక్కువ నిల్వ నీటిని బయటకు పంపండి (సుడిదోమ, పాము పొడ నివారణకు).`
        : `నీటి అవసరం: చాలా ఎక్కువ (${crop.waterProfile.needMm}). ఆరుతడి పద్ధతిలో (AWD) 2–5 సెం.మీ నీరు ఉండేలా చూడండి${hot ? '; ఎండ ఎక్కువగా ఉన్నందున పొలం ఆరనివ్వకండి' : ''}. కోతకు 10–14 రోజుల ముందు నీరు తీసివేయండి.`,
      hi: rainNext48h
        ? `पानी की जरूरत: बहुत अधिक (${crop.waterProfile.needMm})। बारिश से 2–5 सेमी हल्का पानी बना रहेगा। अधिक गहरा पानी निकाल दें ताकि BPH और शीथ ब्लाइट न बढ़े।`
        : `पानी की जरूरत: बहुत अधिक (${crop.waterProfile.needMm})। AWD विधि से 2–5 सेमी हल्का पानी बनाए रखें${hot ? '; तेज गर्मी में खेत सूखने न दें' : ''}। कटाई से 10–14 दिन पहले पानी निकाल दें।`,
    },
    sugarcane: {
      en: rainNext48h
        ? `Water Need: HIGH (${crop.waterProfile.needMm}). Pause furrow irrigation for 48 hrs and open drains — waterlogging severely spreads Red Rot in sugarcane.`
        : `Water Need: HIGH (${crop.waterProfile.needMm}). Provide deep furrow/drip irrigation${hot ? ' at shorter intervals (every 5–7 days) with 10 cm trash mulching to retain moisture' : ' at regular crop-stage intervals with trash mulching'}.`,
      te: rainNext48h
        ? `నీటి అవసరం: ఎక్కువ (${crop.waterProfile.needMm}). వర్ష సూచన ఉన్నందున 48 గంటలు తడులు ఆపండి. నీరు నిలిస్తే ఎర్ర కుళ్ళు తెగులు (Red Rot) వేగంగా వ్యాపిస్తుంది.`
        : `నీటి అవసరం: ఎక్కువ (${crop.waterProfile.needMm}). చెరకుకు డ్రిప్ లేదా లోతైన కాలువల ద్వారా నీరు అందించండి${hot ? ' (వేడి ఎక్కువ — 5–7 రోజులకొకసారి + చెత్త మల్చింగ్ చేయండి)' : ' మరియు తేమ నిలబెట్టడానికి మల్చింగ్ వేయండి'}.`,
      hi: rainNext48h
        ? `पानी की जरूरत: अधिक (${crop.waterProfile.needMm})। बारिश के कारण 48 घंटे सिंचाई रोकें और निकास खोलें — जलजमाव से लाल सड़न (Red Rot) तेजी से फैलता है।`
        : `पानी की जरूरत: अधिक (${crop.waterProfile.needMm})। गहरी नाली या ड्रिप से नियमित सिंचाई करें${hot ? ' (तेज गर्मी में 5–7 दिन के अंतराल पर + पत्तियों की मल्चिंग करें)' : ' और नमी बचाने के लिए मल्चिंग अपनाएं'}।`,
    },
    cotton: {
      en: rainNext48h
        ? `Water Need: LOW–MODERATE (${crop.waterProfile.needMm}). STOP irrigation immediately — cotton hates waterlogging, which causes Boll Rot and root suffocation.`
        : `Water Need: LOW–MODERATE (${crop.waterProfile.needMm}). Deep taproot tolerates dry spells well. Irrigate lightly via drip/alternate furrow only at flowering or boll development${hot ? ' to prevent square/boll drop' : ''}.`,
      te: rainNext48h
        ? `నీటి అవసరం: తక్కువ–మధ్యస్థం (${crop.waterProfile.needMm}). తడులు తక్షణమే నిలిపివేయండి. పత్తిలో నీరు నిలిస్తే కాయ కుళ్ళు (Boll Rot) సమస్య వస్తుంది.`
        : `నీటి అవసరం: తక్కువ–మధ్యస్థం (${crop.waterProfile.needMm}). పత్తి పొడి వాతావరణాన్ని తట్టుకుంటుంది. పూత మరియు కాయ దశలో మాత్రమే డ్రిప్/ఆల్టర్నేట్ కాలువల ద్వారా తేలికపాటి నీరు ఇవ్వండి.`,
      hi: rainNext48h
        ? `पानी की जरूरत: कम–मध्यम (${crop.waterProfile.needMm})। सिंचाई तुरंत रोकें — जलजमाव से कपास में बोल रॉट (काली सड़न) फैलता है।`
        : `पानी की जरूरत: कम–मध्यम (${crop.waterProfile.needMm})। कपास कम पानी में टिक जाता है। केवल फूल और टिंडे बनते समय ड्रिप या एक-नाली छोड़कर हल्की सिंचाई करें।`,
    },
    chilli: {
      en: rainNext48h
        ? `Water Need: LOW–MODERATE (${crop.waterProfile.needMm}). Halt irrigation and clear raised-bed drains immediately — even 24–48 hrs of standing water triggers Fusarium Wilt & root rot in chilli.`
        : `Water Need: LOW–MODERATE (${crop.waterProfile.needMm}). Give light, frequent drip/furrow watering without stagnation${hot ? ' in cool morning hours to prevent flower drop and thrips stress' : ' on raised beds'}.`,
      te: rainNext48h
        ? `నీటి అవసరం: తక్కువ–మధ్యస్థం (${crop.waterProfile.needMm}). నీటి తడులు ఆపి మురుగునీటి కాలువలు శుభ్రం చేయండి — మిరపలో 24–48 గంటలు నీరు నిలిస్తే వేరు కుళ్ళు (Wilt) వస్తుంది.`
        : `నీటి అవసరం: తక్కువ–మధ్యస్థం (${crop.waterProfile.needMm}). నీరు నిలవకుండా ఉదయం వేళల్లో తేలికపాటి డ్రిప్/బోదెల ద్వారా మాత్రమే నీరు ఇవ్వండి.`,
      hi: rainNext48h
        ? `पानी की जरूरत: कम–मध्यम (${crop.waterProfile.needMm})। सिंचाई रोकें और मेड़ों से पानी निकालें — मिर्च में 24–48 घंटे जलभराव से उकठा/जड़ सड़न हो जाता है।`
        : `पानी की जरूरत: कम–मध्यम (${crop.waterProfile.needMm})। पानी रुकने न दें; सुबह के समय हल्की और नियमित ड्रिप/नाली सिंचाई करें।`,
    },
    tomato: {
      en: rainNext48h
        ? `Water Need: MODERATE (${crop.waterProfile.needMm}). Pause irrigation for 48 hrs and ensure good drainage to prevent Bacterial Wilt and root rot.`
        : `Water Need: MODERATE (${crop.waterProfile.needMm}). Keep soil evenly moist via root-zone DRIP ONLY (never overhead) — uneven watering causes Blossom End Rot & fruit cracking.`,
      te: rainNext48h
        ? `నీటి అవసరం: మధ్యస్థం (${crop.waterProfile.needMm}). 48 గంటలు తడులు ఆపి డ్రైనేజీ సరిచేయండి (బాక్టీరియల్ విల్ట్, వేరు కుళ్ళు నివారణకు).`
        : `నీటి అవసరం: మధ్యస్థం (${crop.waterProfile.needMm}). ఆకులు తడవకుండా డ్రిప్ ద్వారా సమానంగా తేమ ఉండేలా నీరు ఇవ్వండి — లేకపోతే కాయలు పగులుతాయి.`,
      hi: rainNext48h
        ? `पानी की जरूरत: मध्यम (${crop.waterProfile.needMm})। 48 घंटे सिंचाई रोकें और जल निकासी रखें ताकि बैक्टीरियल विल्ट और जड़ सड़न न हो।`
        : `पानी की जरूरत: मध्यम (${crop.waterProfile.needMm})। पत्तियां गीली किए बिना केवल ड्रिप से समान नमी रखें — असमान पानी से फल फट सकते हैं।`,
    },
    maize: {
      en: rainNext48h
        ? `Water Need: MODERATE (${crop.waterProfile.needMm}). Pause irrigation and open furrow drains — standing water quickly triggers Stalk Rot in maize.`
        : `Water Need: MODERATE (${crop.waterProfile.needMm}). Ensure timely ridge-furrow/drip watering especially during knee-high, tasseling & silking stages${hot ? ' to avoid cob-fill loss' : ''}.`,
      te: rainNext48h
        ? `నీటి అవసరం: మధ్యస్థం (${crop.waterProfile.needMm}). వర్ష సూచన ఉన్నందున నీటి తడులు ఆపండి మరియు నీరు నిలవకుండా చూడండి (కాండం కుళ్ళు నివారణకు).`
        : `నీటి అవసరం: మధ్యస్థం (${crop.waterProfile.needMm}). మోకాలు ఎత్తు, పూత (tasseling) మరియు కంకి దశల్లో నీటి లోటు లేకుండా చూడండి.`,
      hi: rainNext48h
        ? `पानी की जरूरत: मध्यम (${crop.waterProfile.needMm})। बारिश के कारण सिंचाई रोकें और नालियां खोलें — जलजमाव से मक्का में तना सड़न (Stalk Rot) होता है।`
        : `पानी की जरूरत: मध्यम (${crop.waterProfile.needMm})। घुटने तक ऊंचाई, भुट्टे निकलने (tasseling/silking) के समय नियमित सिंचाई जरूरी है।`,
    },
  };

  return map[key]?.[lang] || map[key]?.en || crop.waterProfile.method;
};

/**
 * Predicts future crop impact based on weather forecast and the specific crop's
 * water requirement profile & pest/disease triggers in English, Telugu, or Hindi.
 */
export const generateClimateActionPlan = ({
  cropName = 'Crop',
  cropKey = null,
  diseaseName = 'Foliar Issue',
  currentWeather = {},
  forecastDays = [],
  targetLanguage = 'en',
}) => {
  const temp = currentWeather?.temperature ?? 28;
  const humidity = currentWeather?.humidity ?? 75;
  const wind = currentWeather?.windSpeed ?? 10;
  const rainNext48h = forecastDays
    .slice(0, 3)
    .some((d) => (d.precipitationProbability || 0) > 40 || (d.precipitationSum || 0) > 2);

  const lang = ['en', 'te', 'hi'].includes(targetLanguage) ? targetLanguage : 'en';
  const crop = (cropKey && getSupportedCropByKey(cropKey)) || identifySupportedCrop(cropName);
  const irrigationGuidance = getCropSpecificIrrigation({ crop, lang, rainNext48h, temp });

  const waterLevel = crop
    ? lang === 'te'
      ? crop.waterProfile.levelTe
      : lang === 'hi'
      ? crop.waterProfile.levelHi
      : crop.waterProfile.level
    : lang === 'te'
    ? 'మధ్యస్థం'
    : lang === 'hi'
    ? 'मध्यम'
    : 'Moderate';

  const waterNeedMm = crop?.waterProfile?.needMm || '';

  if (lang === 'te') {
    return {
      waterLevel,
      waterNeedMm,
      climateSummary: `${crop ? crop.localizedNames.te + ': ' : ''}ప్రస్తుత ఉష్ణోగ్రత ${temp}°C, గాలిలో తేమ ${humidity}% మరియు గాలి వేగం ${wind} km/h. రాబోయే 3 రోజుల్లో ${rainNext48h ? 'వర్షం కురిసే అవకాశం ఉంది' : 'వాతావరణం పొడిగా ఉండే అవకాశం ఉంది'}. నీటి అవసరం: ${waterLevel}${waterNeedMm ? ` (${waterNeedMm})` : ''}.`,
      predictedImpact: rainNext48h
        ? crop
          ? `${crop.localizedNames.te} — వర్షం/అధిక తేమ వల్ల: ${crop.waterProfile.wetDiseaseNote} (${diseaseName} తీవ్రత పెరిగే అవకాశం ఉంది).`
          : `అధిక తేమ మరియు వర్షం కారణంగా ${diseaseName} వేగంగా వ్యాపించే ప్రమాదం ఉంది.`
        : crop
        ? `${crop.localizedNames.te} — పొడి వాతావరణంలో: ${crop.waterProfile.dryPestNote}`
        : `పొడి వాతావరణం కొనసాగితే రసం పీల్చే పురుగుల బెడద పెరిగే అవకాశం ఉంది.`,
      immediateNaturalAction: crop
        ? `${crop.localizedNames.te} సహజ రక్షణ: ${crop.waterProfile.naturalPrimary}`
        : 'సేంద్రీయ రక్షణ: లీటరు నీటికి 5 మి.లీ వేప నూనె (Neem Oil) లేదా ట్రైకోడెర్మా విరిడి (5 గ్రా/లీ) పిచికారీ చేయండి.',
      chemicalAction: crop
        ? `రసాయన సస్యరక్షణ: ${crop.waterProfile.chemicalNote} ${rainNext48h ? 'వర్షానికి ముందు పిచికారీ చేయవద్దు.' : ''}`
        : 'రసాయన మందులు వాడే ముందు స్థానిక KVK/వ్యవసాయ అధికారి సలహా తప్పనిసరి. వర్షానికి ముందు పిచికారీ చేయవద్దు.',
      irrigationGuidance,
      timelineGuidance: rainNext48h
        ? 'సమయం: వర్షం తగ్గి ఆకులు పూర్తిగా ఆరిన తర్వాత ఉదయం 7:00 – 9:30 గంటల మధ్య (గాలి <12 km/h) మాత్రమే పిచికారీ చేయండి.'
        : 'సమయం: ఉదయం 7:00 నుండి 9:30 గంటల మధ్యలో లేదా సాయంత్రం చల్లబడిన తర్వాత (గాలి <12 km/h) మాత్రమే పిచికారీ చేయండి.',
    };
  }

  if (lang === 'hi') {
    return {
      waterLevel,
      waterNeedMm,
      climateSummary: `${crop ? crop.localizedNames.hi + ': ' : ''}वर्तमान तापमान ${temp}°C, आर्द्रता ${humidity}% और हवा की गति ${wind} km/h है। आगामी 3 दिनों में ${rainNext48h ? 'वर्षा की संभावना है' : 'मौसम सामान्य एवं शुष्क रहेगा'}। पानी की जरूरत: ${waterLevel}${waterNeedMm ? ` (${waterNeedMm})` : ''}।`,
      predictedImpact: rainNext48h
        ? crop
          ? `${crop.localizedNames.hi} — बारिश/नमी का प्रभाव: ${crop.waterProfile.wetDiseaseNote} (${diseaseName} बढ़ सकता है)।`
          : `उच्च आर्द्रता और वर्षा के कारण ${diseaseName} तेजी से फैल सकता है।`
        : crop
        ? `${crop.localizedNames.hi} — शुष्क मौसम में: ${crop.waterProfile.dryPestNote}`
        : 'शुष्क परिस्थितियों में रस चूसक कीटों की सक्रियता बढ़ सकती है।',
      immediateNaturalAction: crop
        ? `${crop.localizedNames.hi} जैविक उपचार: ${crop.waterProfile.naturalPrimary}`
        : 'जैविक उपचार: 5 मिली/लीटर नीम का तेल या ट्राइकोडर्मा विरिडी (5 ग्राम/लीटर) का छिड़काव करें।',
      chemicalAction: crop
        ? `रासायनिक सलाह: ${crop.waterProfile.chemicalNote} ${rainNext48h ? 'बारिश से ठीक पहले छिड़काव न करें।' : ''}`
        : 'रासायनिक उपयोग से पहले KVK/कृषि अधिकारी की सलाह लें और बारिश से पहले छिड़काव न करें।',
      irrigationGuidance,
      timelineGuidance: rainNext48h
        ? 'सही समय: बारिश रुकने और पत्तियां सूखने के बाद सुबह 7:00–9:30 बजे (हवा <12 km/h) छिड़काव करें।'
        : 'सही समय: सुबह 7:00 से 9:30 बजे के बीच जब हवा शांत (<12 km/h) हो, तभी छिड़काव करें।',
    };
  }

  // English
  return {
    waterLevel,
    waterNeedMm,
    climateSummary: `${crop ? `${crop.displayName}: ` : ''}Currently ${temp}°C, ${humidity}% relative humidity, ${wind} km/h wind. Next 3 days show ${rainNext48h ? 'moderate to high rain probability' : 'predominantly dry weather'}. Water requirement: ${waterLevel}${waterNeedMm ? ` (${waterNeedMm})` : ''}.`,
    predictedImpact: rainNext48h
      ? crop
        ? `${crop.displayName} wet-weather risk: ${crop.waterProfile.wetDiseaseNote} Expect higher pressure for ${diseaseName}.`
        : `High moisture combined with upcoming rain accelerates dispersion of ${diseaseName}.`
      : crop
      ? `${crop.displayName} dry-weather watch: ${crop.waterProfile.dryPestNote}`
      : `Drier weather slows fungal spread but may favor sucking pests; monitor canopy closely.`,
    immediateNaturalAction: crop
      ? `${crop.displayName} organic / bio-control: ${crop.waterProfile.naturalPrimary}`
      : `Organic / Bio-control: Cold-pressed Neem Oil (5 ml/L) or Trichoderma viride (5 g/L).`,
    chemicalAction: crop
      ? `Cautious chemical guidance: ${crop.waterProfile.chemicalNote}${rainNext48h ? ' Do NOT spray right before rain.' : ''}`
      : `Follow local KVK / CIBRC label directions strictly. Do NOT spray immediately before rainfall.`,
    irrigationGuidance,
    timelineGuidance: rainNext48h
      ? 'Application Window: Wait until rain passes and foliage dries completely; spray 7:00 AM – 9:30 AM when wind <12 km/h.'
      : 'Application Window: Spray between 7:00 AM – 9:30 AM (or cool evening) when wind is below 12 km/h to reduce drift and evaporation.',
  };
};
