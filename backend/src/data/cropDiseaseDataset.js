/**
 * AgriCare AI — Curated 6-Crop 3-Year Historical Disease & Pest Dataset (2024–2026)
 * Grounded in publicly documented ICAR, ANGRAU, TNAU & CIBRC crop-protection advisories.
 *
 * Hybrid Diagnosis Rule:
 *  - Only the 6 target crops below are supported.
 *  - Other crops (e.g. cabbage, wheat, mango, potato, banana) are rejected as "Unsupported Crop".
 *  - If a detected disease/pest matches this dataset, verified recommendations & metadata are attached.
 *  - If a disease is new/unlisted in this dataset, the live Gemini AI prediction is returned as-is.
 */

export const SUPPORTED_CROPS = [
  {
    key: 'cotton',
    name: 'Cotton',
    displayName: 'Cotton',
    scientificName: 'Gossypium hirsutum',
    aliases: ['cotton', 'gossypium', 'bt cotton', 'kapas', 'పత్తి', 'कपास'],
    localizedNames: { en: 'Cotton', te: 'పత్తి (Cotton)', hi: 'कपास (Cotton)' },
    waterProfile: {
      level: 'Low–Moderate',
      levelTe: 'తక్కువ–మధ్యస్థం',
      levelHi: 'कम–मध्यम',
      needMm: '500–800 mm / season',
      method: 'Drip or alternate-furrow irrigation; avoid standing water.',
      waterloggingRisk: 'High — standing water causes root hypoxia and Boll Rot.',
      droughtRisk: 'Moderate — deep taproot tolerates short dry spells, except during flowering & boll formation.',
      dryPestNote: 'Dry, warm spells favor Whitefly, Thrips, Jassids, and Pink Bollworm.',
      wetDiseaseNote: 'High humidity and rain trigger Boll Rot, Alternaria Leaf Spot, and Bacterial Blight.',
      naturalPrimary: 'Neem oil (Azadirachtin 5 ml/L) and pheromone traps (5/acre) for Pink Bollworm; yellow sticky traps for Whiteflies.',
      chemicalNote: 'Apply need-based sprays only above ETL following ANGRAU/ICAR & CIBRC label rates; avoid prophylactic broad-spectrum sprays.',
    },
  },
  {
    key: 'paddy',
    name: 'Paddy',
    displayName: 'Paddy (Rice)',
    scientificName: 'Oryza sativa',
    aliases: ['paddy', 'rice', 'oryza', 'dhan', 'వరి', 'धान', 'चावल'],
    localizedNames: { en: 'Paddy (Rice)', te: 'వరి (Paddy)', hi: 'धान (Paddy)' },
    waterProfile: {
      level: 'Very High',
      levelTe: 'చాలా ఎక్కువ',
      levelHi: 'बहुत अधिक',
      needMm: '1200–1500 mm / season',
      method: 'Shallow standing water (2–5 cm) using Alternate Wetting & Drying (AWD); drain 10–14 days before harvest.',
      waterloggingRisk: 'Low in vegetative stage, but deep continuous submergence worsens BPH and Sheath Blight.',
      droughtRisk: 'Very High — moisture stress at panicle initiation or flowering severely cuts grain yield.',
      dryPestNote: 'Low water with dense nitrogen canopy can still trigger Stem Borer and Leaf Folder.',
      wetDiseaseNote: 'High humidity (>80%) with cool nights rapidly spreads Rice Blast, Sheath Blight, and Bacterial Leaf Blight.',
      naturalPrimary: 'Pseudomonas fluorescens (10 g/L) bio-fungicide and Trichogramma japonicum egg cards for Stem Borer/Leaf Folder.',
      chemicalNote: 'Avoid excess urea/nitrogen before spraying; follow ICAR/KVK thresholds (especially to avoid Brown Planthopper resurgence).',
    },
  },
  {
    key: 'tomato',
    name: 'Tomato',
    displayName: 'Tomato',
    scientificName: 'Solanum lycopersicum',
    aliases: ['tomato', 'solanum lycopersicum', 'టమాటా', 'టమోటా', 'टमाटर'],
    localizedNames: { en: 'Tomato', te: 'టమాటా (Tomato)', hi: 'टमाटर (Tomato)' },
    waterProfile: {
      level: 'Moderate',
      levelTe: 'మధ్యస్థం',
      levelHi: 'मध्यम',
      needMm: '400–600 mm / season',
      method: 'Consistent drip irrigation at root zone; keep foliage dry (never overhead sprinkle).',
      waterloggingRisk: 'High — poor drainage causes Bacterial Wilt and Pythium root rot.',
      droughtRisk: 'High — uneven watering causes Blossom End Rot, flower drop, and fruit cracking.',
      dryPestNote: 'Warm dry weather accelerates Whitefly (TLCV vector), Leaf Miner, and Fruit Borer.',
      wetDiseaseNote: 'Leaf wetness and high humidity spread Early Blight, Late Blight, and Septoria Leaf Spot.',
      naturalPrimary: 'Trichoderma viride (5 g/L) or cold-pressed Neem oil (3–5 ml/L) plus yellow sticky traps for Whiteflies.',
      chemicalNote: 'Strictly respect minimum pre-harvest interval (PHI) for fruiting tomatoes and verify CIBRC label rates.',
    },
  },
  {
    key: 'chilli',
    name: 'Chilli',
    displayName: 'Chilli',
    scientificName: 'Capsicum annuum',
    aliases: ['chilli', 'chili', 'pepper', 'capsicum annuum', 'hot pepper', 'mirchi', 'మిరప', 'मिर्च'],
    localizedNames: { en: 'Chilli', te: 'మిరప (Chilli)', hi: 'मिर्च (Chilli)' },
    waterProfile: {
      level: 'Low–Moderate',
      levelTe: 'తక్కువ–మధ్యస్థం',
      levelHi: 'कम–मध्यम',
      needMm: '500–700 mm / season',
      method: 'Light, frequent furrow/drip irrigation on raised beds; never allow water to stagnate.',
      waterloggingRisk: 'Very High — even 24–48 hrs of waterlogging triggers Fusarium Wilt and Damping Off.',
      droughtRisk: 'Moderate — water stress during flowering causes flower & pod shedding.',
      dryPestNote: 'Hot dry spells rapidly worsen Chilli Thrips, Yellow Mites (Murda leaf curl), and Whiteflies.',
      wetDiseaseNote: 'Humid/rainy weather triggers Anthracnose (Die-back / Fruit Rot) and Bacterial Leaf Spot.',
      naturalPrimary: 'Neem seed kernel extract (NSKE 5%) or Neem oil (5 ml/L) plus blue/yellow sticky traps for Thrips & Whiteflies.',
      chemicalNote: 'Rotate modes of action to prevent Thrips/Mite resistance; consult KVK before spraying during fruiting.',
    },
  },
  {
    key: 'maize',
    name: 'Maize',
    displayName: 'Maize (Corn)',
    scientificName: 'Zea mays',
    aliases: ['maize', 'corn', 'zea mays', 'sweet corn', 'మొక్కజొన్న', 'मक्का'],
    localizedNames: { en: 'Maize (Corn)', te: 'మొక్కజొన్న (Maize)', hi: 'मक्का (Maize)' },
    waterProfile: {
      level: 'Moderate',
      levelTe: 'మధ్యస్థం',
      levelHi: 'मध्यम',
      needMm: '500–800 mm / season',
      method: 'Ridge-and-furrow or drip irrigation, critical at knee-high, tasseling, silking & grain-fill stages.',
      waterloggingRisk: 'High — maize roots suffer quickly in standing water, inducing Bacterial/Fungal Stalk Rot.',
      droughtRisk: 'High at tasseling/silking — moisture stress causes poor cob filling.',
      dryPestNote: 'Warm dry weather favors Fall Armyworm whorl feeding and Stem Borer activity.',
      wetDiseaseNote: 'Wet monsoon humidity promotes Maydis & Turcicum Leaf Blights and Stalk Rot.',
      naturalPrimary: 'Bacillus thuringiensis (Bt 2 g/L) or Neem oil (5 ml/L) directed into the leaf whorl for Fall Armyworm, plus pheromone traps.',
      chemicalNote: 'Apply whorl-targeted sprays calmly in early morning; strictly follow ICAR/CIBRC dose and PPE safety guidelines.',
    },
  },
  {
    key: 'sugarcane',
    name: 'Sugarcane',
    displayName: 'Sugarcane',
    scientificName: 'Saccharum officinarum',
    aliases: ['sugarcane', 'sugar cane', 'saccharum', 'ganna', 'చెరకు', 'गन्ना'],
    localizedNames: { en: 'Sugarcane', te: 'చెరకు (Sugarcane)', hi: 'गन्ना (Sugarcane)' },
    waterProfile: {
      level: 'High',
      levelTe: 'ఎక్కువ',
      levelHi: 'अधिक',
      needMm: '1500–2200 mm / season',
      method: 'Deep furrow or subsurface drip irrigation with trash mulching to conserve soil moisture during tillering & grand growth.',
      waterloggingRisk: 'High — poor drainage severely promotes Red Rot spread and root suffocation.',
      droughtRisk: 'High — prolonged dry heat causes short internodes, pithiness, and lower sugar recovery.',
      dryPestNote: 'Dry heat favors Early Shoot Borer, Pyrilla, and Woolly Aphid outbreaks.',
      wetDiseaseNote: 'High humidity and monsoon rains drive Red Rot and Pokkah Boeng top growth distortion.',
      naturalPrimary: 'Trash mulching, Trichoderma viride sett/soil treatment, and Trichogramma chilonis bio-agent releases for borers.',
      chemicalNote: 'For endemic Red Rot fields, avoid ratooning and use disease-free setts; follow KVK/ICAR-SBI guidelines for any chemical dip.',
    },
  },
];

export const identifySupportedCrop = (cropName = '', scientificName = '') => {
  const combined = `${cropName} ${scientificName}`.toLowerCase().trim();
  if (!combined) return null;

  for (const crop of SUPPORTED_CROPS) {
    if (crop.aliases.some((alias) => combined.includes(alias.toLowerCase()))) {
      return crop;
    }
  }
  return null;
};

export const getSupportedCropByKey = (key = '') =>
  SUPPORTED_CROPS.find((c) => c.key === String(key).toLowerCase()) || null;

// Helper for concise dataset records
const makeRecord = ({
  id,
  cropKey,
  diseaseName,
  aliases = [],
  pathogen = '',
  category = 'Suspected Disease',
  severityDefault = 'Moderate',
  recentYears = ['2024', '2025', '2026'],
  sourceRef = 'ICAR / ANGRAU / TNAU Extension Advisory (2024–2026)',
  symptoms,
  causes,
  cultural,
  organic,
  preventive,
  chemical,
  expertEscalation,
}) => ({
  id,
  cropKey,
  diseaseName,
  aliases,
  pathogen,
  category,
  severityDefault,
  recentYears,
  sourceRef,
  symptoms,
  causes,
  recommendations: {
    cultural,
    organic,
    preventive,
    cautiousChemicalNotes: chemical,
  },
  expertEscalation,
});

export const CROP_DISEASE_DATASET = [
  // ======================== COTTON (6) ========================
  makeRecord({
    id: 'COT-PBW-01',
    cropKey: 'cotton',
    diseaseName: 'Pink Bollworm',
    aliases: ['pink bollworm', 'bollworm', 'pectinophora', 'rosette flower', 'గులాబీ రంగు పురుగు'],
    pathogen: 'Pectinophora gossypiella',
    category: 'Pest Damage',
    severityDefault: 'High',
    sourceRef: 'ICAR-CICR & ANGRAU Pink Bollworm Advisory (2024–2026)',
    symptoms: [
      'Rosette-shaped closed flowers where petals fail to open normally',
      'Small pinholes or entry scars on green bolls with premature opening and stained lint',
      'Pinkish larvae feeding on seeds inside cut bolls',
    ],
    causes: [
      'Extended crop duration or ratooning carrying larvae across seasons',
      'Over-reliance on non-rotated Bt cotton without refugia or pheromone monitoring',
    ],
    cultural: [
      'Destroy infested rosette flowers and fallen bolls promptly',
      'Terminate cotton crop on time (within 150–165 days) and avoid ratooning',
      'Install pheromone traps (5 traps/acre) to monitor moth activity',
    ],
    organic: [
      'Spray Neem oil (Azadirachtin 1500 ppm @ 5 ml/L) during early flowering/squaring',
      'Release Trichogramma bactrae egg parasitoids as recommended by local KVK',
    ],
    preventive: [
      'Plant recommended refugia rows and practice crop rotation with maize or pulses',
      'Deep summer ploughing and shredding leftover stalks after harvest',
    ],
    chemical: [
      'Apply CIBRC-approved insecticides only when pheromone trap catches exceed ETL (8 moths/trap/night for 3 consecutive nights), strictly following label rates.',
    ],
    expertEscalation: 'Contact local KVK/ANGRAU extension center immediately if green boll infestation exceeds 10%.',
  }),
  makeRecord({
    id: 'COT-CLCV-02',
    cropKey: 'cotton',
    diseaseName: 'Cotton Leaf Curl Virus (CLCuV)',
    aliases: ['leaf curl', 'clcuv', 'cotton leaf curl', 'begomovirus', 'enations', 'ఆకు ముడత'],
    pathogen: 'Cotton leaf curl virus (Begomovirus)',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ICAR-CICR Disease Bulletin (2024–2026)',
    symptoms: [
      'Upward or downward curling of leaf margins with thickened, darkened veins',
      'Small cup-like leaf enations (outgrowths) on undersides of veins',
      'Stunted plant growth and reduced boll setting in severe infections',
    ],
    causes: [
      'Transmitted primarily by Whitefly (Bemisia tabaci) vectors',
      'Warm humid weather favoring rapid whitefly breeding near alternate weed hosts',
    ],
    cultural: [
      'Uproot and destroy severely infected stunted plants early in the season',
      'Keep field bunds free of alternate weed hosts (e.g. Abutilon, wild okra)',
      'Install yellow sticky traps (10–12/acre) to suppress adult whiteflies',
    ],
    organic: [
      'Spray Neem Seed Kernel Extract (NSKE 5%) or Neem oil (5 ml/L) on leaf undersides',
      'Encourage natural predators like ladybird beetles and lacewings (avoid broad-spectrum sprays)',
    ],
    preventive: [
      'Grow tolerant/resistant cotton hybrids suited to your district',
      'Complete sowing within the recommended district window to dodge peak whitefly pressure',
    ],
    chemical: [
      'Virus cannot be cured chemically; manage whitefly vectors only using KVK/CIBRC-recommended selective insecticides at ETL.',
    ],
    expertEscalation: 'Consult your district agricultural officer if curling appears in more than 15% of plants before flowering.',
  }),
  makeRecord({
    id: 'COT-BROT-03',
    cropKey: 'cotton',
    diseaseName: 'Boll Rot Complex',
    aliases: ['boll rot', 'internal boll rot', 'cotton rot', 'కాయ కుళ్ళు'],
    pathogen: 'Fungal–Bacterial Complex (Fusarium / Colletotrichum / Xanthomonas)',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-NRIIPM & ANGRAU Wet-Spell Advisory (2024–2026)',
    symptoms: [
      'Dark brown, water-soaked or blackened patches on developing lower bolls',
      'Hardened, mummified bolls with discoloured or rotting lint inside',
      'Pinkish or greyish fungal growth visible after continuous rainfall',
    ],
    causes: [
      'Prolonged wet, cloudy, and humid weather (>80% RH) with dense canopy',
      'Insect punctures (bollworms, stainer bugs) creating entry wounds for microbes',
    ],
    cultural: [
      'Improve drainage immediately to remove standing water around roots',
      'Prune excessive vegetative lower branches if canopy is overly dense',
      'Collect and remove visibly rotting bolls from the field',
    ],
    organic: [
      'Apply Trichoderma viride or Pseudomonas fluorescens (5–10 g/L) protectively after rain stops and foliage dries',
    ],
    preventive: [
      'Maintain proper row spacing and avoid excess nitrogen fertilizer',
      'Control bollworms and sucking bugs early to eliminate boll wounds',
    ],
    chemical: [
      'After heavy continuous rain, consult KVK regarding CIBRC-approved copper-based protective fungicides; never spray before rainfall.',
    ],
    expertEscalation: 'Seek KVK inspection if rotting spreads above the lower third of the plant canopy.',
  }),
  makeRecord({
    id: 'COT-ALT-04',
    cropKey: 'cotton',
    diseaseName: 'Alternaria Leaf Spot',
    aliases: ['alternaria', 'leaf spot', 'brown spot', 'cotton leaf spot', 'ఆకుమచ్చ'],
    pathogen: 'Alternaria macrospora',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ANGRAU & TNAU Cotton Pathology Guide (2024–2026)',
    symptoms: [
      'Small circular brown to grey spots with faint concentric rings and purple margins',
      'Severe spotting leads to premature yellowing and dropping of older leaves',
    ],
    causes: [
      'High humidity, warm temperatures (25–30°C), and intermittent rain splash',
      'Potassium-deficient stressed crops are noticeably more susceptible',
    ],
    cultural: [
      'Collect and destroy heavily infected fallen leaves',
      'Ensure balanced potash (K) nutrition to strengthen leaf tissue',
    ],
    organic: [
      'Spray Neem oil (5 ml/L) or Pseudomonas fluorescens (5 g/L) during early morning hours',
    ],
    preventive: [
      'Rotate cotton with cereals or pulses and use certified disease-free seed',
      'Maintain recommended plant spacing for good airflow',
    ],
    chemical: [
      'If leaf spotting crosses 15% canopy area, consult KVK for approved protective fungicide options and label dilution.',
    ],
    expertEscalation: 'Consult an agronomist if defoliation accelerates during boll filling.',
  }),
  makeRecord({
    id: 'COT-BLB-05',
    cropKey: 'cotton',
    diseaseName: 'Bacterial Leaf Blight (Angular Leaf Spot)',
    aliases: ['bacterial blight', 'angular leaf spot', 'black arm', 'xanthomonas'],
    pathogen: 'Xanthomonas axonopodis pv. malvacearum',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-CICR Advisory (2024–2026)',
    symptoms: [
      'Angular water-soaked dark green lesions bounded by leaf veins',
      'Spots turn dark brown to black and may extend along petioles ("black arm")',
    ],
    causes: [
      'Wind-driven rain splashing bacteria across foliage',
      'Carryover in un-treated infected seed and leftover crop debris',
    ],
    cultural: [
      'Avoid walking or spraying through wet fields to reduce mechanical spread',
      'Remove and burn infected crop debris after harvest',
    ],
    organic: [
      'Protective spray of Pseudomonas fluorescens (10 g/L) once foliage is dry',
    ],
    preventive: [
      'Use certified acid-delinted, treated seeds and tolerant hybrids',
      'Practice at least 1–2 years rotation with non-host crops',
    ],
    chemical: [
      'Follow local university/CIBRC advisories for copper-based protective sprays strictly when needed.',
    ],
    expertEscalation: 'Contact local agricultural officer if black-arm stem lesions begin causing branch breakage.',
  }),
  makeRecord({
    id: 'COT-SUCK-06',
    cropKey: 'cotton',
    diseaseName: 'Sucking Pest Complex (Jassids / Whitefly / Thrips)',
    aliases: ['jassid', 'whitefly', 'thrips', 'aphid', 'hopper burn', 'sucking pest', 'రసం పీల్చే పురుగులు'],
    pathogen: 'Amrasca biguttula / Bemisia tabaci / Thrips tabaci',
    category: 'Pest Damage',
    severityDefault: 'Moderate',
    sourceRef: 'ANGRAU & ICAR-CRIDA Cotton Advisory (2024–2026)',
    symptoms: [
      'Yellowing, downward cupping, and reddening/browning of leaf margins ("hopper burn")',
      'Silvery speckling from thrips or sticky honeydew with black sooty mold from whiteflies',
    ],
    causes: [
      'Warm, dry spells with low rainfall encouraging rapid pest multiplication',
      'Excessive nitrogen application producing lush, tender leaves',
    ],
    cultural: [
      'Place yellow sticky traps (for whiteflies/jassids) and blue traps (for thrips)',
      'Avoid excess urea application during dry spells',
    ],
    organic: [
      'Spray cold-pressed Neem oil (5 ml/L) with mild soap emulsifier covering leaf undersides',
      'Use NSKE 5% early in the morning before pest migration peaks',
    ],
    preventive: [
      'Plant border crops like maize/sorghum to shelter natural predators',
      'Adopt seed treatment recommended for sucking pest protection at sowing',
    ],
    chemical: [
      'Use selective, ETL-based sprays only if pest counts cross local university thresholds; rotate chemistries to prevent resistance.',
    ],
    expertEscalation: 'Consult KVK if leaf-edge scorching spreads rapidly across young squares.',
  }),

  // ======================== PADDY / RICE (6) ========================
  makeRecord({
    id: 'PAD-BLST-01',
    cropKey: 'paddy',
    diseaseName: 'Rice Blast',
    aliases: ['rice blast', 'leaf blast', 'neck blast', 'magnaporthe', 'pyricularia', 'అగ్గి తెగులు'],
    pathogen: 'Magnaporthe oryzae (Pyricularia oryzae)',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ICAR-IIRR & ANGRAU Paddy Advisory (2024–2026)',
    symptoms: [
      'Spindle-shaped (diamond) spots with grey/whitish centres and dark brown borders on leaves',
      'In neck blast, dark brownish rot at panicle base causing empty white chaffy grains',
    ],
    causes: [
      'High humidity (>85%), cool nights (20–25°C), morning dew, and cloudy skies',
      'Heavy excess nitrogen fertilization and dense spacing',
    ],
    cultural: [
      'Temporarily stop top-dressing nitrogen/urea immediately',
      'Maintain thin standing water carefully — avoid drying stress during blast outbreak',
      'Remove blast-infected grass weeds around bunds',
    ],
    organic: [
      'Foliar spray of Pseudomonas fluorescens (10 g/L) at early spot detection',
    ],
    preventive: [
      'Select blast-tolerant paddy varieties recommended for your zone',
      'Follow split, balanced NPK fertilization (avoid single heavy urea dose)',
    ],
    chemical: [
      'Consult KVK/ANGRAU before applying CIBRC-approved systemic fungicides (especially prophylactically at booting for neck blast).',
    ],
    expertEscalation: 'Urgently consult an extension officer if lesions reach the upper flag leaf or panicle neck.',
  }),
  makeRecord({
    id: 'PAD-SHB-02',
    cropKey: 'paddy',
    diseaseName: 'Sheath Blight',
    aliases: ['sheath blight', 'rhizoctonia', 'పాము పొడ తెగులు'],
    pathogen: 'Rhizoctonia solani',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-IIRR & TNAU Rice Protection Guide (2024–2026)',
    symptoms: [
      'Oval greenish-grey water-soaked lesions on leaf sheaths just above the waterline',
      'Lesions enlarge into irregular banded patches with dark brown borders ("cobra-skin" pattern)',
    ],
    causes: [
      'High humidity, warm temperatures (28–32°C), and overly dense planting',
      'Excess nitrogen fertilizer and carryover sclerotia in rice straw',
    ],
    cultural: [
      'Follow Alternate Wetting & Drying (AWD) to reduce prolonged sheath wetness',
      'Avoid excessive nitrogen top-dressing and keep bunds weed-free',
    ],
    organic: [
      'Apply Pseudomonas fluorescens or Trichoderma viride (10 g/L) directed toward the lower canopy base',
    ],
    preventive: [
      'Adopt recommended hill spacing for airflow between tillers',
      'Do not leave infected straw piled in corners of wet fields',
    ],
    chemical: [
      'Apply KVK/CIBRC-recommended fungicides targeting the lower sheath only if lesions climb upward toward the flag leaf.',
    ],
    expertEscalation: 'Contact local agricultural officer if patches start coalescing across the upper half of tillers.',
  }),
  makeRecord({
    id: 'PAD-BLB-03',
    cropKey: 'paddy',
    diseaseName: 'Bacterial Leaf Blight (BLB)',
    aliases: ['bacterial leaf blight', 'blb', 'kresek', 'xanthomonas oryzae', 'ఎండు తెగులు'],
    pathogen: 'Xanthomonas oryzae pv. oryzae',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ICAR-IIRR & ANGRAU Advisory (2024–2026)',
    symptoms: [
      'Yellowish-white wavy stripes starting at leaf tips and spreading down leaf margins',
      'Pale yellow milky ooze droplets visible in morning dew; leaves dry straw-colored',
    ],
    causes: [
      'Heavy monsoon rains, strong winds causing leaf rubbing wounds, and standing high water',
      'Excess nitrogen fertilization with low potash',
    ],
    cultural: [
      'Drain excess deep standing water (maintain only thin moisture/moist soil temporarily)',
      'Suspend nitrogen top-dressing and apply supplemental potash (K) if advised',
      'Avoid walking through wet diseased fields into healthy plots',
    ],
    organic: [
      'Spray fresh cow-dung filtrate (20%) or Pseudomonas fluorescens (10 g/L) as a mild supportive bio-measure',
    ],
    preventive: [
      'Grow BLB-resistant rice varieties and keep irrigation channels clear',
      'Avoid deep water submergence and close transplanting',
    ],
    chemical: [
      'Antibiotics/copper sprays have limited curative effect once systemic; follow strict KVK guidance only for CIBRC-permitted options.',
    ],
    expertEscalation: 'Alert your local RBK/KVK scientist if wavy blighting spreads rapidly after stormy rain.',
  }),
  makeRecord({
    id: 'PAD-BPH-04',
    cropKey: 'paddy',
    diseaseName: 'Brown Planthopper (BPH)',
    aliases: ['brown planthopper', 'bph', 'hopper burn', 'planthopper', 'సుడిదోమ'],
    pathogen: 'Nilaparvata lugens',
    category: 'Pest Damage',
    severityDefault: 'High',
    sourceRef: 'ANGRAU & ICAR-IIRR BPH Alert (2024–2026)',
    symptoms: [
      'Circular patches of yellowing and drying paddy plants ("hopper burn")',
      'Numerous tiny brownish hoppers clustered at the base of tillers just above waterline',
    ],
    causes: [
      'Warm humid microclimate inside dense, heavily fertilized rice canopies',
      'Unnecessary early broad-spectrum sprays killing friendly spiders & mirid bugs',
    ],
    cultural: [
      'Drain standing water completely for 3–4 days to break BPH multiplication',
      'Leave "alleyways" (30 cm paths every 2–3 m) during transplanting for sunlight & airflow',
    ],
    organic: [
      'Direct Neem oil (5 ml/L) carefully onto the base of tillers (not just leaf tips)',
      'Conserve natural predators (wolf spiders, green mirid bugs) by avoiding toxic pyrethroids',
    ],
    preventive: [
      'Use resistant varieties and avoid excess nitrogen',
      'Monitor tiller bases weekly during cloudy humid weather',
    ],
    chemical: [
      'Treat only when counts reach 10–15 hoppers/hill using KVK-recommended BPH-specific sprays directed at the stem base (never synthetic pyrethroids which trigger resurgence).',
    ],
    expertEscalation: 'Seek immediate local extension advice at the first sign of circular yellowing patches.',
  }),
  makeRecord({
    id: 'PAD-YSB-05',
    cropKey: 'paddy',
    diseaseName: 'Yellow Stem Borer',
    aliases: ['stem borer', 'yellow stem borer', 'dead heart', 'white ear', 'కాండం తొలుచు పురుగు'],
    pathogen: 'Scirpophaga incertulas',
    category: 'Pest Damage',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-IIRR & NBAIR Rice Advisory (2024–2026)',
    symptoms: [
      'Dried central shoot ("dead heart") that pulls out easily during vegetative stage',
      'Empty bleached whitish panicles ("white ears") standing erect during flowering/grain stage',
    ],
    causes: [
      'Staggered planting dates allowing continuous moth generations',
      'Warm humid evenings favoring moth egg laying on leaf tips',
    ],
    cultural: [
      'Clip seedling leaf tips before transplanting to remove egg masses',
      'Install pheromone traps (3–5/acre) or light traps to track moth flight',
      'Collect and remove dead hearts/white ears when scouting',
    ],
    organic: [
      'Release Trichogramma japonicum egg cards (20,000/acre) as guided by KVK/NBAIR',
      'Apply Neem oil (5 ml/L) during early egg-hatching window',
    ],
    preventive: [
      'Synchronize transplanting with neighboring fields and harvest low to destroy stubbles',
    ],
    chemical: [
      'Apply selective granular/foliar insecticides strictly above ETL (>5% dead hearts or >2% white ears) per CIBRC label rates.',
    ],
    expertEscalation: 'Contact local KVK if dead hearts exceed 5% across multiple hills.',
  }),
  makeRecord({
    id: 'PAD-LFL-06',
    cropKey: 'paddy',
    diseaseName: 'Rice Leaf Folder',
    aliases: ['leaf folder', 'leaffolder', 'cnaphalocrocis', 'ఆకుచుట్టు పురుగు'],
    pathogen: 'Cnaphalocrocis medinalis',
    category: 'Pest Damage',
    severityDefault: 'Low',
    sourceRef: 'TNAU & ANGRAU Paddy Guide (2024–2026)',
    symptoms: [
      'Leaves folded lengthwise and stitched together with silky threads',
      'Whitish translucent scraped streaks along inner leaf blade from larval feeding',
    ],
    causes: [
      'Over-shaded fields, cloudy humid weather, and heavy nitrogen application',
    ],
    cultural: [
      'Avoid spraying in early vegetative stage (healthy rice recovers from minor leaf folding)',
      'Draw a rope gently across flooded field to dislodge larvae into water if minor',
    ],
    organic: [
      'Spray Neem oil (5 ml/L) or NSKE 5%; release Trichogramma chilonis cards',
    ],
    preventive: [
      'Apply balanced nitrogen and avoid unnecessary early insecticide sprays',
    ],
    chemical: [
      'Spray only if >2 freshly folded leaves/hill occur after active tillering, following KVK/label instructions.',
    ],
    expertEscalation: 'Consult local officer if leaf folding heavily impacts the upper flag leaf at panicle emergence.',
  }),

  // ======================== TOMATO (6) ========================
  makeRecord({
    id: 'TOM-EBL-01',
    cropKey: 'tomato',
    diseaseName: 'Early Blight',
    aliases: ['early blight', 'alternaria solani', 'target spot', 'ముందస్తు ఆకుమచ్చ', 'अगेती झुलसा'],
    pathogen: 'Alternaria solani',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-IIHR & ANGRAU Tomato Advisory (2024–2026)',
    symptoms: [
      'Dark brown concentric circular rings ("target-board" spots) starting on older lower leaves',
      'Yellow chlorotic halo around spots leading to gradual lower leaf drop',
    ],
    causes: [
      'Warm temperatures (24–29°C), morning dew, and soil-splash from overhead watering',
      'Overwintering pathogen on previous tomato/brinjal/potato crop debris',
    ],
    cultural: [
      'Prune infected lower leaves within 30 cm of ground and remove from field',
      'Switch to drip irrigation — keep foliage dry',
      'Mulch around stems with clean straw or plastic mulch to prevent soil splash',
    ],
    organic: [
      'Spray cold-pressed Neem oil (3–5 ml/L) or Trichoderma viride (5 g/L) weekly during humid spells',
    ],
    preventive: [
      'Rotate away from solanaceous crops (tomato, chilli, potato, brinjal) for 2 years',
      'Stake plants and maintain wide spacing for rapid leaf drying',
    ],
    chemical: [
      'If concentric lesions spread past lower canopy (>15%), consult KVK for approved fungicides and obey pre-harvest intervals (PHI).',
    ],
    expertEscalation: 'Consult local KVK if lesions spread onto stems or green fruits.',
  }),
  makeRecord({
    id: 'TOM-LBL-02',
    cropKey: 'tomato',
    diseaseName: 'Late Blight',
    aliases: ['late blight', 'phytophthora infestans', 'పछेती झुलसा', 'లేట్ బ్లైట్'],
    pathogen: 'Phytophthora infestans',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ICAR-IIHR Alert (2024–2026)',
    symptoms: [
      'Large irregular dark greenish-black water-soaked blotches on leaves and stems',
      'Delicate white downy fungal fuzz on leaf undersides during cool humid mornings',
      'Firm dark greasy brown lesions on green tomatoes',
    ],
    causes: [
      'Cool nights (12–18°C), cloudy fog, drizzle, and >90% relative humidity',
    ],
    cultural: [
      'Remove and bag/destroy infected foliage immediately (do not compost)',
      'Stop any overhead irrigation and improve inter-row ventilation',
    ],
    organic: [
      'Preventive sprays of Trichoderma / copper-compatible protectants before foggy weather hits',
    ],
    preventive: [
      'Plant late-blight-tolerant hybrids and avoid planting near infected potato plots',
    ],
    chemical: [
      'Late blight spreads very fast — consult your KVK officer immediately for CIBRC-approved protective/curative fungicides and strictly observe PHI.',
    ],
    expertEscalation: 'Seek urgent KVK/agronomist support at the very first greasy dark blotch.',
  }),
  makeRecord({
    id: 'TOM-TLCV-03',
    cropKey: 'tomato',
    diseaseName: 'Tomato Leaf Curl Virus (TLCV)',
    aliases: ['leaf curl', 'tlcv', 'tylc', 'yellow leaf curl', 'ఆకు ముడత'],
    pathogen: 'Tomato leaf curl virus (Begomovirus)',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ICAR-IIHR & ANGRAU Advisory (2024–2026)',
    symptoms: [
      'Upward curling, puckering, and leathery thickening of young leaves with yellowing margins',
      'Severe plant stunting and poor flower/fruit set ("bushy top" appearance)',
    ],
    causes: [
      'Transmitted by Whitefly (Bemisia tabaci) feeding on young seedlings',
      'Warm dry periods boosting whitefly reproduction',
    ],
    cultural: [
      'Rogue out (uproot & destroy) infected plants early so whiteflies do not spread virus',
      'Place yellow sticky traps (10–12/acre) around nurseries and main fields',
    ],
    organic: [
      'Spray Neem oil (5 ml/L) or NSKE 5% covering undersides of leaves',
      'Use insect-proof 40-mesh nylon netting over nurseries',
    ],
    preventive: [
      'Grow TLCV-resistant tomato hybrids and remove weed hosts along borders',
    ],
    chemical: [
      'No chemical cures the virus; manage whitefly vectors conservatively using KVK-approved selective options.',
    ],
    expertEscalation: 'Consult KVK if more than 10% of young plants show puckered curling.',
  }),
  makeRecord({
    id: 'TOM-BWLT-04',
    cropKey: 'tomato',
    diseaseName: 'Bacterial Wilt',
    aliases: ['bacterial wilt', 'ralstonia', 'wilt', 'ఎండు తెగులు'],
    pathogen: 'Ralstonia solanacearum',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ICAR-CCARI & IIHR Bulletin (2024–2026)',
    symptoms: [
      'Sudden green wilting of entire plant during sunny afternoons even when soil is moist',
      'Brownish vascular discoloration inside cut lower stem; milky bacterial threads ooze in clean water test',
    ],
    causes: [
      'Soil-borne bacteria thriving in warm, wet, poorly drained acidic/red soils',
    ],
    cultural: [
      'Uproot wilted plants along with clinging root soil and dispose away from field',
      'Ensure raised beds and rapid drainage — never allow standing water',
    ],
    organic: [
      'Drench root zone with Pseudomonas fluorescens or Trichoderma viride (10 g/L) around healthy neighboring plants',
    ],
    preventive: [
      'Use grafted/resistant varieties and rotate with maize, marigold, or cereals',
      'Solarize nursery beds before sowing',
    ],
    chemical: [
      'Chemical control of soil-borne bacterial wilt is generally ineffective; focus on sanitation, drainage, and resistant hybrids per KVK.',
    ],
    expertEscalation: 'Confirm with an agricultural officer using the stem-ooze test before replanting the plot.',
  }),
  makeRecord({
    id: 'TOM-FRB-05',
    cropKey: 'tomato',
    diseaseName: 'Tomato Fruit Borer',
    aliases: ['fruit borer', 'helicoverpa', 'bollworm', 'caterpillar', 'కాయ తొలుచు పురుగు'],
    pathogen: 'Helicoverpa armigera',
    category: 'Pest Damage',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-IIHR IPM Package (2024–2026)',
    symptoms: [
      'Circular bored holes on green and ripening tomato fruits with caterpillar frass outside',
      'Hollowed decaying fruit interiors leading to secondary bacterial rot',
    ],
    causes: [
      'Warm weather promoting moth flight; absence of trap crops or pheromone traps',
    ],
    cultural: [
      'Hand-pick and destroy bored fruits and visible larvae early',
      'Install pheromone traps (5/acre) and plant African marigold trap-crop rows',
    ],
    organic: [
      'Spray Bacillus thuringiensis (Bt @ 2 g/L) or HaNPV bio-agent during evening hours',
      'Apply Neem oil / NSKE 5% at flower initiation to deter egg laying',
    ],
    preventive: [
      'Deep summer ploughing to expose soil pupae to sunlight and birds',
    ],
    chemical: [
      'Use CIBRC-registered fruit-borer insecticides strictly when threshold is crossed and observe pre-harvest safety interval (PHI).',
    ],
    expertEscalation: 'Consult local KVK if fruit boring exceeds 5% of developing trusses.',
  }),
  makeRecord({
    id: 'TOM-SEP-06',
    cropKey: 'tomato',
    diseaseName: 'Septoria Leaf Spot',
    aliases: ['septoria', 'septoria leaf spot', 'small grey spots'],
    pathogen: 'Septoria lycopersici',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-IIHR Tomato Guide (2024–2026)',
    symptoms: [
      'Many small circular spots with pale greyish-white centres and dark brown borders on lower leaves',
      'Tiny black pinpoint pycnidia visible inside spots under close inspection',
    ],
    causes: [
      'Prolonged leaf wetness, warm humid air, and rain splash from infected soil',
    ],
    cultural: [
      'Prune heavily spotted lower leaves and mulch soil surface',
      'Water strictly at soil level using drip irrigation',
    ],
    organic: [
      'Apply Neem oil (3–5 ml/L) or bio-compatible copper protectant in early morning',
    ],
    preventive: [
      'Follow 2-year crop rotation and disinfect stakes/twine between seasons',
    ],
    chemical: [
      'Follow KVK-recommended protective fungicide schedules only when disease moves rapidly upward.',
    ],
    expertEscalation: 'Seek local guidance if severe defoliation exposes fruits to sunscald.',
  }),

  // ======================== CHILLI (6) ========================
  makeRecord({
    id: 'CHL-MURDA-01',
    cropKey: 'chilli',
    diseaseName: 'Chilli Leaf Curl / Murda Complex (Thrips & Mites)',
    aliases: ['leaf curl', 'murda', 'chilli thrips', 'yellow mites', 'scirtothrips', 'మిరప ముడత', 'తామర పురుగులు'],
    pathogen: 'Scirtothrips dorsalis / Polyphagotarsonemus latus / Begomovirus',
    category: 'Pest Damage',
    severityDefault: 'High',
    sourceRef: 'ANGRAU Guntur & ICAR-IIHR Chilli Advisory (2024–2026)',
    symptoms: [
      'Upward boat-shaped curling of leaves (Thrips) or downward curling with bronzed/shiny undersides (Mites)',
      'Crinkled, narrow distorted young shoots and stunted plant tops',
    ],
    causes: [
      'Hot, dry, low-humidity weather driving rapid Thrips & Yellow Mite outbreaks',
      'Vector transmission of Chilli Leaf Curl Virus by Whiteflies',
    ],
    cultural: [
      'Install blue sticky traps (for thrips) and yellow sticky traps (for whiteflies)',
      'Raise 2 border rows of maize/sorghum around chilli plots to intercept drifting pests',
      'Remove severely virus-stunted plants immediately',
    ],
    organic: [
      'Spray NSKE 5% or cold-pressed Neem oil (5 ml/L) thoroughly under leaf surfaces',
      'For yellow mites, wettable sulphur (bio-compatible mineral) may be applied during cool hours per KVK guidance',
    ],
    preventive: [
      'Avoid continuous chilli monocropping and keep nursery protected with 40-mesh net',
    ],
    chemical: [
      'Rotate different modes of action strictly above ETL — overuse of the same insecticide causes severe Thrips resistance (per ANGRAU advisories).',
    ],
    expertEscalation: 'Contact local RBK/KVK immediately if black/invasive Thrips (Thrips parvispinus) appear inside flowers.',
  }),
  makeRecord({
    id: 'CHL-ANTH-02',
    cropKey: 'chilli',
    diseaseName: 'Anthracnose / Die-back (Fruit Rot)',
    aliases: ['anthracnose', 'die-back', 'dieback', 'fruit rot', 'colletotrichum', 'కొమ్మ ఎండు తెగులు'],
    pathogen: 'Colletotrichum capsici',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ANGRAU & TNAU Chilli Protection Bulletin (2024–2026)',
    symptoms: [
      'Sunken dark brown/black circular lesions on green or ripe red chillies with pinkish-orange spore rings',
      'Twig drying progressing downward from tips ("die-back") with greyish bleached bark',
    ],
    causes: [
      'High humidity (>80%), heavy dew, and intermittent rainy spells',
      'Infected saved seed and carryover crop residue',
    ],
    cultural: [
      'Pick and destroy infected rotting pods and prune dead twigs cleanly',
      'Ensure quick field drainage after rains and avoid overhead sprinkling',
    ],
    organic: [
      'Spray Pseudomonas fluorescens or Trichoderma viride (5–10 g/L) protectively after rain stops',
    ],
    preventive: [
      'Use certified disease-free treated seeds and maintain wider row spacing',
      'Rotate with maize, cotton, or legumes',
    ],
    chemical: [
      'Consult KVK for CIBRC-approved fungicides suitable for fruiting chillies and strictly respect Pre-Harvest Intervals (PHI).',
    ],
    expertEscalation: 'Contact local agricultural officer if rotting affects >10% of harvestable pods.',
  }),
  makeRecord({
    id: 'CHL-BLS-03',
    cropKey: 'chilli',
    diseaseName: 'Bacterial Leaf Spot',
    aliases: ['bacterial spot', 'bacterial leaf spot', 'xanthomonas'],
    pathogen: 'Xanthomonas euvesicatoria',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-IIHR Chilli Guide (2024–2026)',
    symptoms: [
      'Small water-soaked dark green spots turning brown/scabby with yellow halos',
      'Severe spotting causes yellowing and heavy shedding of lower/mid leaves',
    ],
    causes: [
      'Warm wet weather and wind-driven rain splash spreading bacteria across leaves',
    ],
    cultural: [
      'Avoid handling wet foliage and clear drainage channels immediately',
      'Remove heavily spotted plant residue after final pick',
    ],
    organic: [
      'Apply Pseudomonas fluorescens (10 g/L) protectively when leaf surfaces are dry',
    ],
    preventive: [
      'Use certified clean seeds and avoid working in fields right after rain',
    ],
    chemical: [
      'Seek KVK guidance on approved copper-based protectants; never spray right before rain.',
    ],
    expertEscalation: 'Consult local officer if raised corky scabs appear on developing pods.',
  }),
  makeRecord({
    id: 'CHL-PM-04',
    cropKey: 'chilli',
    diseaseName: 'Powdery Mildew',
    aliases: ['powdery mildew', 'leveillula', 'white powder', 'బూడిద తెగులు'],
    pathogen: 'Leveillula taurica',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ANGRAU & TNAU Advisory (2024–2026)',
    symptoms: [
      'White powdery patches mostly on leaf undersides with matching yellow blotches on top',
      'Gradual curling and heavy premature leaf drop exposing pods to sunburn',
    ],
    causes: [
      'Warm dry days paired with cool humid nights (does not need free rain)',
    ],
    cultural: [
      'Maintain balanced irrigation (avoid drought stress) and good airflow',
    ],
    organic: [
      'Spray Neem oil (3–5 ml/L) covering undersides of leaves early in the morning',
    ],
    preventive: [
      'Grow tolerant hybrids and destroy old infected crop stalks promptly',
    ],
    chemical: [
      'Consult KVK for safe CIBRC-approved protectants/fungicides if white patches expand rapidly.',
    ],
    expertEscalation: 'Contact local extension officer if leaf drop exceeds 15% of canopy.',
  }),
  makeRecord({
    id: 'CHL-WILT-05',
    cropKey: 'chilli',
    diseaseName: 'Fusarium Wilt / Root Rot',
    aliases: ['fusarium wilt', 'root rot', 'wilt', 'damping off', 'వేరు కుళ్ళు'],
    pathogen: 'Fusarium oxysporum / Phytophthora capsici',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ANGRAU Soil-Borne Disease Guide (2024–2026)',
    symptoms: [
      'Sudden drooping and yellowing of leaves starting on lower branches',
      'Dark brown rotting near the collar/roots and discoloured vascular tissue inside stem',
    ],
    causes: [
      'Waterlogging, heavy clay soils with poor drainage, and repeated chilli planting',
    ],
    cultural: [
      'Immediately stop irrigation around affected patches and open drainage furrows',
      'Pull out dead/wilted plants carefully to prevent spreading infected soil',
    ],
    organic: [
      'Drench root zones of surrounding healthy plants with Trichoderma viride (10 g/L) mixed in well-rotted FYM',
    ],
    preventive: [
      'Plant on raised beds and practice 2–3 year rotation with maize/sorghum',
    ],
    chemical: [
      'Follow strict KVK guidance for targeted collar drenching only where needed.',
    ],
    expertEscalation: 'Consult local KVK if wilting clusters expand after irrigation or rain.',
  }),
  makeRecord({
    id: 'CHL-FRB-06',
    cropKey: 'chilli',
    diseaseName: 'Chilli Fruit Borer',
    aliases: ['fruit borer', 'pod borer', 'spodoptera', 'helicoverpa', 'లద్దె పురుగు'],
    pathogen: 'Helicoverpa armigera / Spodoptera litura',
    category: 'Pest Damage',
    severityDefault: 'Moderate',
    sourceRef: 'ANGRAU Chilli IPM (2024–2026)',
    symptoms: [
      'Irregular chewed holes in green/red chillies and skeletonized leaves near egg masses',
      'Frass pellets near stem bases and premature fruit drop',
    ],
    causes: [
      'Warm evenings supporting moth migration from neighboring crops',
    ],
    cultural: [
      'Collect egg masses, hand-pick damaged pods, and install pheromone traps (5/acre)',
    ],
    organic: [
      'Spray Bacillus thuringiensis (Bt @ 2 g/L) or Neem oil (5 ml/L) in late evening',
    ],
    preventive: [
      'Deep summer ploughing and bird perches (10/acre) across the field',
    ],
    chemical: [
      'Apply ETL-based CIBRC-registered options strictly obeying pre-harvest intervals.',
    ],
    expertEscalation: 'Seek KVK advice if pod damage exceeds 5% during active fruiting.',
  }),

  // ======================== MAIZE / CORN (5) ========================
  makeRecord({
    id: 'MAZ-FAW-01',
    cropKey: 'maize',
    diseaseName: 'Fall Armyworm',
    aliases: ['fall armyworm', 'armyworm', 'faw', 'spodoptera frugiperda', 'కత్తెర పురుగు', 'फॉल आर्मीवर्म'],
    pathogen: 'Spodoptera frugiperda',
    category: 'Pest Damage',
    severityDefault: 'High',
    sourceRef: 'ICAR-IIMR & ANGRAU Fall Armyworm Advisory (2024–2026)',
    symptoms: [
      'Ragged chewed holes and window-pane transparent scrapes across emerging whorl leaves',
      'Sawdust-like yellowish-brown frass pellets packed inside the central leaf whorl',
      'Curling/shredded funnel leaves and occasionally damaged developing tassels/cobs',
    ],
    causes: [
      'Warm humid weather driving rapid moth egg-laying in young maize whorls (10–45 DAS)',
      'Staggered sowing providing continuous host fields across the village',
    ],
    cultural: [
      'Install Fall Armyworm pheromone traps (4–5/acre) right after germination to catch male moths',
      'Crush visible egg masses and apply clean dry sand + lime (9:1) or ash gently into young whorls (traditional low-cost physical check)',
      'Plant intercrops like cowpea/soybean to boost beneficial predators',
    ],
    organic: [
      'Whorl-directed spray of Neem oil (Azadirachtin 1500 ppm @ 5 ml/L) during early hatching',
      'Apply Bacillus thuringiensis (Bt @ 2 g/L) or Metarhizium rileyi / entomopathogenic fungi in late evening directly into the funnel',
    ],
    preventive: [
      'Synchronize sowing dates regionally and do deep summer ploughing to expose pupae',
      'Avoid excessive urea that creates soft attractive whorls',
    ],
    chemical: [
      'If >10% plants show fresh whorl damage (early stage), follow ICAR-IIMR/KVK-approved whorl-directed sprays strictly with label dilution and PPE.',
    ],
    expertEscalation: 'Contact local KVK immediately if whorl damage spreads rapidly past 15–20% of plants.',
  }),
  makeRecord({
    id: 'MAZ-MLB-02',
    cropKey: 'maize',
    diseaseName: 'Maydis Leaf Blight (Southern Corn Leaf Blight)',
    aliases: ['maydis leaf blight', 'southern corn leaf blight', 'bipolaris maydis', 'leaf blight'],
    pathogen: 'Bipolaris maydis',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-IIMR Maize Pathology Guide (2024–2026)',
    symptoms: [
      'Small tan elongated rectangular lesions bounded by parallel leaf veins with reddish-brown margins',
      'Lesions coalesce in humid weather causing premature blighting and drying of foliage',
    ],
    causes: [
      'Warm temperatures (25–32°C), prolonged dew, and humid monsoon spells',
    ],
    cultural: [
      'Ensure quick field drainage and avoid overly dense plant stands',
      'Incorporate or clear heavily infected dry stalks after harvest',
    ],
    organic: [
      'Protective spray of Trichoderma viride or Pseudomonas fluorescens (5–10 g/L) during early spotting',
    ],
    preventive: [
      'Select resistant maize hybrids recommended by ICAR-IIMR/ANGRAU',
      'Rotate with pulses or oilseeds',
    ],
    chemical: [
      'Only apply KVK/CIBRC-recommended protective fungicides if upper ear-leaves become infected before tasseling.',
    ],
    expertEscalation: 'Consult local agronomist if blight reaches the cob-bearing leaf before silking.',
  }),
  makeRecord({
    id: 'MAZ-TLB-03',
    cropKey: 'maize',
    diseaseName: 'Turcicum Leaf Blight (Northern Corn Leaf Blight)',
    aliases: ['turcicum', 'northern corn leaf blight', 'exserohilum'],
    pathogen: 'Exserohilum turcicum',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-IIMR Bulletin (2024–2026)',
    symptoms: [
      'Long cigar-shaped greyish-green to tan necrotic lesions (2–15 cm) along lower leaves',
      'Severe cases look frosted/scorched, lowering grain weight',
    ],
    causes: [
      'Cooler humid weather (18–25°C) with heavy morning dew or prolonged fog/rain',
    ],
    cultural: [
      'Remove heavily infected residue and ensure balanced NPK fertilization',
    ],
    organic: [
      'Apply Pseudomonas fluorescens (10 g/L) at early lesion appearance',
    ],
    preventive: [
      'Grow Turcicum-tolerant hybrids and rotate away from continuous maize',
    ],
    chemical: [
      'Follow KVK-approved fungicide advice if lesions climb toward the ear leaf prior to grain fill.',
    ],
    expertEscalation: 'Seek local extension advice if >20% of upper leaves develop cigar-shaped lesions.',
  }),
  makeRecord({
    id: 'MAZ-SB-04',
    cropKey: 'maize',
    diseaseName: 'Maize Stem Borer',
    aliases: ['stem borer', 'spotted stem borer', 'chilo partellus', 'dead heart', 'కాండం తొలుచు'],
    pathogen: 'Chilo partellus',
    category: 'Pest Damage',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-IIMR IPM Guide (2024–2026)',
    symptoms: [
      'Neat rows of pinholes across newly unfurled leaves ("shot-hole" pattern)',
      'Withered central whorl ("dead heart") and bored tunnels inside lower stalks',
    ],
    causes: [
      'Warm dry-to-humid transitions and leftover infested maize/sorghum stubbles',
    ],
    cultural: [
      'Uproot and destroy dead-heart seedlings early to kill hidden larvae',
      'Destroy or compost dried stalks thoroughly after harvest',
    ],
    organic: [
      'Release Trichogramma chilonis cards (20,000/acre) and spray Neem oil (5 ml/L) in whorl',
    ],
    preventive: [
      'Follow timely regional sowing and deep summer tillage',
    ],
    chemical: [
      'Apply whorl-targeted approved controls strictly per KVK/label instructions only above ETL (>10% dead hearts).',
    ],
    expertEscalation: 'Consult local KVK if stem tunneling causes widespread lodging.',
  }),
  makeRecord({
    id: 'MAZ-SROT-05',
    cropKey: 'maize',
    diseaseName: 'Stalk Rot (Bacterial / Post-Flowering)',
    aliases: ['stalk rot', 'bacterial stalk rot', 'stem rot', 'lodging'],
    pathogen: 'Dickeya zeae / Fusarium / Macrophomina',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ICAR-IIMR Monsoon Advisory (2024–2026)',
    symptoms: [
      'Soft water-soaked dark brown basal internodes that bend/topple easily',
      'Foul fermenting odour (bacterial rot) or shredded dry pinkish pith (fungal rot)',
    ],
    causes: [
      'Waterlogging during heavy monsoon rain combined with warm temperatures',
      'High plant density and potassium deficiency',
    ],
    cultural: [
      'Open drainage channels immediately to prevent standing water around ridges',
      'Remove toppled rotting stalks and apply adequate potash in future crops',
    ],
    organic: [
      'Soil application of Trichoderma viride enriched in FYM during field preparation',
    ],
    preventive: [
      'Plant on ridges for quick runoff and select stalk-rot-resistant hybrids',
    ],
    chemical: [
      'Chemical rescue once stalks rot is ineffective; prioritize drainage, hygiene, and resistant hybrids per KVK.',
    ],
    expertEscalation: 'Contact local agricultural officer if sudden toppling exceeds 5–10% of rows.',
  }),

  // ======================== SUGARCANE (5) ========================
  makeRecord({
    id: 'SUG-RED-01',
    cropKey: 'sugarcane',
    diseaseName: 'Red Rot',
    aliases: ['red rot', 'colletotrichum falcatum', 'red patches', 'ఎర్ర కుళ్ళు తెగులు', 'लाल सड़न'],
    pathogen: 'Colletotrichum falcatum',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ICAR-SBI & ANGRAU Sugarcane Red Rot Alert (2024–2026)',
    symptoms: [
      'Yellowing and drying of 3rd/4th top leaves spreading to whole crown',
      'Splitting stalk lengthwise reveals bright red internal tissue crossed by distinct WHITE horizontal bands',
      'Faint sour alcoholic odour from split rotting canes',
    ],
    causes: [
      'Infected seed setts, waterlogged poorly drained soils, and susceptible varieties',
      'Continuous ratooning carrying soil/debris inoculum forward',
    ],
    cultural: [
      'Immediately uproot and burn affected clumps — do NOT throw in irrigation channels',
      'Drain stagnant water promptly and avoid taking a ratoon crop in affected fields',
    ],
    organic: [
      'Apply Trichoderma viride enriched compost to surrounding soil as preventive biological suppression',
    ],
    preventive: [
      'Use ONLY certified disease-free seed setts from clean nurseries',
      'Plant Red-Rot-resistant varieties recommended by ICAR-SBI/ANGRAU and rotate with paddy/legumes for 1–2 years',
    ],
    chemical: [
      'Red Rot cannot be cured chemically once inside the stalk; follow KVK guidance for preventive sett treatment before planting.',
    ],
    expertEscalation: 'Alert your local sugar-mill cane officer or KVK immediately upon seeing white-banded red pith.',
  }),
  makeRecord({
    id: 'SUG-SMUT-02',
    cropKey: 'sugarcane',
    diseaseName: 'Sugarcane Smut',
    aliases: ['smut', 'whip smut', 'sporisorium', 'కాటుక తెగులు'],
    pathogen: 'Sporisorium scitamineum',
    category: 'Suspected Disease',
    severityDefault: 'High',
    sourceRef: 'ICAR-SBI Disease Advisory (2024–2026)',
    symptoms: [
      'Distinct long black curved whip-like structure emerging from the central growing shoot',
      'Excessive grassy thin tillers with narrow erect leaves',
    ],
    causes: [
      'Airborne black smut spores from ruptured whips and infected planting setts',
      'Dry hot stress conditions favoring symptom expression in ratoons',
    ],
    cultural: [
      'Slip a cloth/polythene bag over the black whip BEFORE cutting to prevent spore scattering, then destroy/burn',
      'Uproot entire smutted clump and avoid ratooning heavily infected fields',
    ],
    organic: [
      'Use clean biological soil care (Trichoderma in FYM) and healthy moisture management',
    ],
    preventive: [
      'Plant smut-resistant varieties and use hot-water treated clean seed setts',
    ],
    chemical: [
      'No foliar spray cures systemic smut; follow KVK sett-treatment recommendations strictly before next planting.',
    ],
    expertEscalation: 'Consult local cane extension officer if smutted whips appear in >2% of clumps.',
  }),
  makeRecord({
    id: 'SUG-POKK-03',
    cropKey: 'sugarcane',
    diseaseName: 'Pokkah Boeng',
    aliases: ['pokkah boeng', 'twisted top', 'top rot', 'fusarium'],
    pathogen: 'Fusarium verticillioides / Fusarium sacchari',
    category: 'Suspected Disease',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-SBI & VSI Advisory (2024–2026)',
    symptoms: [
      'Chlorotic yellowish base on young unfolding leaves with wrinkled, twisted or "knife-cut" distorted tops',
      'In severe stage, internal browning and top rot of the growing point',
    ],
    causes: [
      'Rapid lush growth during early monsoon showers after a hot dry summer',
      'Airborne spores trapped inside moist leaf spindles',
    ],
    cultural: [
      'Avoid excessive nitrogen immediately during onset of monsoon showers',
      'Remove severely top-rotted stalks cleanly and maintain field drainage',
    ],
    organic: [
      'Spray Trichoderma viride or Pseudomonas fluorescens (5–10 g/L) directed toward upper spindle',
    ],
    preventive: [
      'Choose less-susceptible varieties and ensure balanced NPK (especially potash)',
    ],
    chemical: [
      'Many mild cases recover naturally as weather stabilizes; consult KVK before spraying any approved fungicide.',
    ],
    expertEscalation: 'Consult local KVK if top rot progresses down into stem nodes.',
  }),
  makeRecord({
    id: 'SUG-ESB-04',
    cropKey: 'sugarcane',
    diseaseName: 'Early Shoot Borer',
    aliases: ['early shoot borer', 'shoot borer', 'chilo infuscatellus', 'dead heart'],
    pathogen: 'Chilo infuscatellus',
    category: 'Pest Damage',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-SBI & ANGRAU Advisory (2024–2026)',
    symptoms: [
      'Dried central spindle ("dead heart") in young 1–3 month old canes',
      'Dead heart pulls out easily and often carries a foul odour with borehole at ground level',
    ],
    causes: [
      'High summer temperatures and dry, moisture-stressed young cane fields',
    ],
    cultural: [
      'Apply trash mulching (10 cm thick) between rows to cool soil & suppress borer',
      'Give light, frequent irrigation during hot dry months and do early earthing-up',
      'Install pheromone traps (4–5/acre) and remove dead hearts regularly',
    ],
    organic: [
      'Release Trichogramma chilonis egg cards (20,000/acre) or apply Granulosis Virus (GV) as guided by KVK',
    ],
    preventive: [
      'Avoid late spring planting during peak heat where possible',
    ],
    chemical: [
      'Apply CIBRC-approved soil/whorl measures only when dead hearts exceed 15% ETL, per KVK guidance.',
    ],
    expertEscalation: 'Consult local cane officer if dead hearts exceed 15% during tillering.',
  }),
  makeRecord({
    id: 'SUG-PYR-05',
    cropKey: 'sugarcane',
    diseaseName: 'Pyrilla / Sugarcane Woolly Aphid',
    aliases: ['pyrilla', 'woolly aphid', 'sugarcane aphid', 'ceratovacuna', 'sooty mold'],
    pathogen: 'Pyrilla perpusilla / Ceratovacuna lanigera',
    category: 'Pest Damage',
    severityDefault: 'Moderate',
    sourceRef: 'ICAR-SBI & NBAIR Biocontrol Advisory (2024–2026)',
    symptoms: [
      'Dense white cottony/woolly patches under leaves (Woolly Aphid) or pale leafhoppers with long snouts (Pyrilla)',
      'Yellowed leaves coated in sticky honeydew and black sooty mold',
    ],
    causes: [
      'Shaded, humid, lush nitrogen-rich crops with poor wind circulation',
    ],
    cultural: [
      'Detrash dried lower leaves cleanly to boost sunlight and airflow',
      'Avoid heavy broad-spectrum chemical sprays that destroy natural Epiricania / Micromus predators',
    ],
    organic: [
      'Spray Neem oil (5 ml/L) carefully onto leaf undersides',
      'Conserve/release natural biocontrol agents (Epiricania melanoleuca for Pyrilla; Micromus igorotus / Dipha aphidivora for Woolly Aphid) via KVK',
    ],
    preventive: [
      'Follow balanced fertilization (avoid excess urea) and recommended paired-row spacing',
    ],
    chemical: [
      'Only consider KVK-approved selective sprays if natural predators are absent and infestation severely threatens sugar recovery.',
    ],
    expertEscalation: 'Contact local KVK/sugar-mill biocontrol lab to source natural predator releases.',
  }),
];

/**
 * Matches a live AI-detected disease/pest name (and symptoms) against our curated 3-year dataset.
 * Uses strict scoring so genuinely NEW / unlisted diseases do NOT falsely match a wrong record.
 */
export const matchDiseaseFromDataset = (cropKey, diseaseName = '', visibleSymptoms = []) => {
  if (!cropKey || !diseaseName) return null;

  const target = String(diseaseName).toLowerCase().trim();
  if (!target || /healthy|none|not a crop|inconclusive/i.test(target)) {
    return null;
  }

  const cropRecords = CROP_DISEASE_DATASET.filter((r) => r.cropKey === cropKey);
  if (cropRecords.length === 0) return null;

  const symptomsText = Array.isArray(visibleSymptoms) ? visibleSymptoms.join(' ').toLowerCase() : '';
  const targetTokens = target
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !['disease', 'virus', 'damage', 'infestation', 'suspected', 'crop', 'leaf', 'leaves'].includes(w));

  let bestRecord = null;
  let bestScore = 0;

  for (const record of cropRecords) {
    let score = 0;
    const recName = record.diseaseName.toLowerCase();

    if (target === recName || target.includes(recName) || recName.includes(target)) {
      score += 100;
    }

    for (const alias of record.aliases) {
      const a = alias.toLowerCase();
      if (target.includes(a) || a.includes(target)) {
        score += 80;
        break;
      }
    }

    // Token overlap on disease name + pathogen
    const recTokens = `${recName} ${record.pathogen.toLowerCase()} ${record.aliases.join(' ')}`.toLowerCase();
    for (const tok of targetTokens) {
      if (recTokens.includes(tok)) {
        score += 20;
      }
    }

    // Small boost for matching distinctive symptom words (only helps disambiguate)
    if (score >= 20 && symptomsText) {
      for (const alias of record.aliases) {
        if (alias.length >= 5 && symptomsText.includes(alias.toLowerCase())) {
          score += 10;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestRecord = record;
    }
  }

  // Require strong confidence match (>= 40) so novel diseases keep Gemini's live prediction!
  return bestScore >= 40 ? bestRecord : null;
};
