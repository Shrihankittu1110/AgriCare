import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ScanLine,
  CloudSun,
  Bot,
  Mic,
  Languages,
  History,
  ShieldCheck,
  Activity,
  ArrowRight,
  CheckCircle,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Sparkles,
  PhoneCall,
  Leaf,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const HomePage = () => {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(null);
  const [activeCropIdx, setActiveCropIdx] = useState(0);

  const heroCrops = [
    {
      name: 'Cotton',
      issue: 'Leaf Curl Virus (CLCuV)',
      water: 'Low–Moderate',
      image: '/samples/cotton_leaf_curl.jpg',
      tip: 'Stop irrigation before rain to prevent Boll Rot; use yellow sticky traps for Whiteflies.',
      datasetId: 'COT-CLCV-02',
    },
    {
      name: 'Paddy',
      issue: 'Rice Blast',
      water: 'Very High',
      image: '/samples/paddy_rice_blast.jpg',
      tip: 'Maintain 2–5 cm shallow standing water (AWD) and avoid excess urea during humid nights.',
      datasetId: 'PAD-BLST-01',
    },
    {
      name: 'Tomato',
      issue: 'Early Blight',
      water: 'Moderate',
      image: '/samples/tomato_early_blight.jpg',
      tip: 'Use root-zone drip irrigation only and prune infected lower leaves to keep foliage dry.',
      datasetId: 'TOM-EBL-01',
    },
    {
      name: 'Chilli',
      issue: 'Leaf Curl (Murda)',
      water: 'Low–Moderate',
      image: '/samples/chilli_leaf_curl.jpg',
      tip: 'Use raised beds with strict drainage; apply Neem oil / NSKE 5% for Thrips & Mites.',
      datasetId: 'CHL-MURDA-01',
    },
    {
      name: 'Maize',
      issue: 'Fall Armyworm',
      water: 'Moderate',
      image: '/samples/corn_fall_armyworm.jpg',
      tip: 'Direct Bt (2 g/L) or Neem oil into young whorls early morning; set pheromone traps.',
      datasetId: 'MAZ-FAW-01',
    },
    {
      name: 'Sugarcane',
      issue: 'Red Rot',
      water: 'High',
      image: '/samples/sugarcane_red_rot.jpg',
      tip: 'Use certified clean setts, apply trash mulching, and drain standing water promptly.',
      datasetId: 'SUG-RED-01',
    },
  ];
  const activeCrop = heroCrops[activeCropIdx];

  const handleScanClick = () => {
    if (isAuthenticated) {
      navigate('/scan');
    } else {
      navigate('/register', {
        state: { message: 'Please create a free farmer account to scan and save your crop health records.' },
      });
    }
  };

  const featureCards = [
    {
      icon: <ScanLine className="w-7 h-7 text-emerald-600" />,
      title: t('features.leafDetection.title'),
      desc: t('features.leafDetection.desc'),
      bg: 'bg-emerald-50',
    },
    {
      icon: <Activity className="w-7 h-7 text-teal-600" />,
      title: t('features.cropHealth.title'),
      desc: t('features.cropHealth.desc'),
      bg: 'bg-teal-50',
    },
    {
      icon: <CloudSun className="w-7 h-7 text-blue-600" />,
      title: t('features.localWeather.title'),
      desc: t('features.localWeather.desc'),
      bg: 'bg-blue-50',
    },
    {
      icon: <Bot className="w-7 h-7 text-agri-700" />,
      title: t('features.aiAssistant.title'),
      desc: t('features.aiAssistant.desc'),
      bg: 'bg-agri-50',
    },
    {
      icon: <Mic className="w-7 h-7 text-amber-600" />,
      title: t('features.voiceInteraction.title'),
      desc: t('features.voiceInteraction.desc'),
      bg: 'bg-amber-50',
    },
    {
      icon: <Languages className="w-7 h-7 text-indigo-600" />,
      title: t('features.multilingual.title'),
      desc: t('features.multilingual.desc'),
      bg: 'bg-indigo-50',
    },
    {
      icon: <History className="w-7 h-7 text-purple-600" />,
      title: t('features.history.title'),
      desc: t('features.history.desc'),
      bg: 'bg-purple-50',
    },
    {
      icon: <ShieldCheck className="w-7 h-7 text-emerald-700" />,
      title: t('features.preventive.title'),
      desc: t('features.preventive.desc'),
      bg: 'bg-emerald-50',
    },
  ];

  const faqs = [
    {
      q: 'How does AgriCare AI detect leaf diseases?',
      a: 'AgriCare AI uses deep vision neural models trained on plant pathology datasets. It analyzes foliar lesion shapes, yellow halos (chlorosis), discoloration, and necrosis patterns to provide preliminary disease assessments and verified cultural remedies.',
    },
    {
      q: 'Which languages are supported?',
      a: 'AgriCare AI natively supports English, Telugu (తెలుగు), and Hindi (हिन्दी) across the entire platform, including user interface text, AI agronomic guidance, and voice speech.',
    },
    {
      q: 'Does it work if I don’t have an active internet connection or high-end smartphone?',
      a: 'AgriCare AI is designed mobile-first and works across standard smartphone browsers. We also provide offline-resilient demo models and graceful fallbacks so you can test and explore features smoothly.',
    },
    {
      q: 'Are the chemical pesticide recommendations safe?',
      a: 'Yes. AgriCare AI enforces a strict conservative agronomic policy prioritizing cultural hygiene, biological treatments (such as Neem and Trichoderma), and preventive crop rotation. Any synthetic chemical advice strictly directs farmers to consult local agricultural extension officers (KVK/ICAR) and follow certified government product labels.',
    },
  ];

  return (
    <div className="space-y-16 sm:space-y-24 pb-16">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-8 sm:pt-16 pb-12 sm:pb-20 bg-gradient-to-b from-cream-100 via-cream-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-agri-100 border border-agri-200 text-agri-800 text-xs font-semibold shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-agri-600" />
                <span>{t('hero.tag')}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-agri-dark tracking-tight leading-[1.15]">
                {t('hero.title')}
              </h1>

              <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                {t('hero.subtitle')}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <button
                  onClick={handleScanClick}
                  className="w-full sm:w-auto px-7 py-3.5 bg-agri-600 hover:bg-agri-700 text-white font-bold rounded-2xl shadow-soft hover:shadow-soft-lg transition-all active:scale-95 flex items-center justify-center gap-2.5"
                >
                  <ScanLine className="w-5 h-5" />
                  <span>{t('hero.scanCrop')}</span>
                </button>

                <a
                  href="#features"
                  className="w-full sm:w-auto px-7 py-3.5 bg-white hover:bg-cream-100 text-agri-900 font-bold rounded-2xl border border-agri-200 shadow-xs transition-all flex items-center justify-center gap-2"
                >
                  <span>{t('hero.exploreFeatures')}</span>
                  <ArrowRight className="w-4 h-4 text-agri-600" />
                </a>
              </div>

              {/* Trust Badge */}
              <div className="pt-4 flex items-center justify-center lg:justify-start gap-3 text-xs text-agri-800 font-medium">
                <div className="flex -space-x-2">
                  <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold border-2 border-white">
                    TN
                  </div>
                  <div className="w-7 h-7 rounded-full bg-teal-600 text-white flex items-center justify-center text-[10px] font-bold border-2 border-white">
                    AP
                  </div>
                  <div className="w-7 h-7 rounded-full bg-agri-700 text-white flex items-center justify-center text-[10px] font-bold border-2 border-white">
                    MH
                  </div>
                </div>
                <span>{t('hero.badge')}</span>
              </div>
            </div>

            {/* Right Visual Card: Real 6-Crop Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md bg-white rounded-3xl p-5 sm:p-6 shadow-soft-lg border border-agri-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-agri-dark">
                      6 Supported Crops
                    </h3>
                    <p className="text-[11px] text-gray-500">
                      3-Year Dataset (2024–2026) • Live AI Detection
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                    ✓ Verified
                  </span>
                </div>

                {/* Real 3×2 Crop Photo Grid */}
                <div className="grid grid-cols-3 gap-2.5">
                  {heroCrops.map((crop, idx) => {
                    const isSelected = idx === activeCropIdx;
                    return (
                      <button
                        key={crop.name}
                        type="button"
                        onClick={() => setActiveCropIdx(idx)}
                        className={`group relative rounded-2xl overflow-hidden border-2 transition-all focus:outline-none ${
                          isSelected
                            ? 'border-agri-600 shadow-sm scale-[1.02]'
                            : 'border-transparent hover:border-agri-200'
                        }`}
                      >
                        <div className="aspect-square w-full bg-gray-100 overflow-hidden">
                          <img
                            src={crop.image}
                            alt={`${crop.name} — ${crop.issue}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-2 py-1.5 text-left">
                          <span className="text-[11px] font-bold text-white block leading-tight">
                            {crop.name}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Crop Live Detail */}
                <div className="rounded-2xl bg-agri-50/80 border border-agri-100 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-semibold text-agri-700 uppercase tracking-wider">
                        {activeCrop.datasetId} • Dataset Match
                      </div>
                      <div className="text-sm font-extrabold text-agri-dark">
                        {activeCrop.name} — {activeCrop.issue}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-900 border border-cyan-200 text-[10px] font-bold whitespace-nowrap flex-shrink-0">
                      Water: {activeCrop.water}
                    </span>
                  </div>
                  <p className="text-xs text-agri-900 leading-relaxed">
                    {activeCrop.tip}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1 border-t border-gray-100">
                  <span className="font-semibold text-agri-700">English • తెలుగు • हिन्दी</span>
                  <button
                    type="button"
                    onClick={handleScanClick}
                    className="inline-flex items-center gap-1 font-bold text-agri-700 hover:text-agri-900"
                  >
                    <span>Try Live Scan</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8 FEATURE CARDS */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-agri-dark tracking-tight mb-3">
            {t('features.title')}
          </h2>
          <p className="text-sm sm:text-base text-gray-600">
            {t('features.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featureCards.map((feat, idx) => (
            <div
              key={idx}
              className="p-6 bg-white rounded-3xl border border-agri-100 shadow-card hover:shadow-soft-lg hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className={`w-14 h-14 rounded-2xl ${feat.bg} flex items-center justify-center mb-5`}>
                  {feat.icon}
                </div>
                <h3 className="text-base font-bold text-agri-dark mb-2">{feat.title}</h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{feat.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS (4 SIMPLE STEPS) */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-agri-900 via-agri-800 to-agri-dark rounded-3xl p-8 sm:p-14 text-white shadow-2xl">
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-3 text-cream-50">
              {t('howItWorks.title')}
            </h2>
            <p className="text-sm sm:text-base text-cream-200/80">
              {t('howItWorks.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="relative space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-agri-700/80 border border-agri-500/40 text-accent-gold flex items-center justify-center font-black text-xl">
                1
              </div>
              <h3 className="text-base font-bold text-white">{t('howItWorks.step1.title')}</h3>
              <p className="text-xs text-cream-200/70 leading-relaxed">{t('howItWorks.step1.desc')}</p>
            </div>

            <div className="relative space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-agri-700/80 border border-agri-500/40 text-accent-gold flex items-center justify-center font-black text-xl">
                2
              </div>
              <h3 className="text-base font-bold text-white">{t('howItWorks.step2.title')}</h3>
              <p className="text-xs text-cream-200/70 leading-relaxed">{t('howItWorks.step2.desc')}</p>
            </div>

            <div className="relative space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-agri-700/80 border border-agri-500/40 text-accent-gold flex items-center justify-center font-black text-xl">
                3
              </div>
              <h3 className="text-base font-bold text-white">{t('howItWorks.step3.title')}</h3>
              <p className="text-xs text-cream-200/70 leading-relaxed">{t('howItWorks.step3.desc')}</p>
            </div>

            <div className="relative space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-agri-700/80 border border-agri-500/40 text-accent-gold flex items-center justify-center font-black text-xl">
                4
              </div>
              <h3 className="text-base font-bold text-white">{t('howItWorks.step4.title')}</h3>
              <p className="text-xs text-cream-200/70 leading-relaxed">{t('howItWorks.step4.desc')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* REGIONAL FARMER BENEFITS */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="text-xs font-bold text-agri-600 uppercase tracking-wider">
              Farmer-First Agronomy
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-agri-dark tracking-tight">
              Designed for Smallholders, Commercial Growers & Agricultural Officers
            </h2>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
              Plant diseases cause significant yield loss annually across Indian agriculture. AgriCare AI bridges the gap between laboratory pathology research and rural farming reality through instant AI diagnostics on everyday smartphones.
            </p>

            <div className="space-y-3">
              {[
                'Instant leaf scanning with immediate disease probability scoring',
                'Weather risk alerts warning when high humidity promotes fungal spores',
                'Speak and listen naturally in Telugu (తెలుగు), Hindi (हिन्दी), or English',
                'Conservative IPM guidance prioritizing biological neem and cultural spacing',
              ].map((benefit, i) => (
                <div key={i} className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-agri-600 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-gray-700">{benefit}</span>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 bg-agri-600 hover:bg-agri-700 text-white font-bold rounded-xl shadow-md transition-all"
              >
                <span>Create Free Farmer Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="bg-cream-100/90 rounded-3xl p-6 sm:p-8 border border-cream-300/80 shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-agri-dark">
              Supported Agricultural Diagnostics
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3.5 rounded-2xl border border-cream-200">
                <span className="font-bold text-agri-900 block mb-1">Tomato (టమోటా / टमाटर)</span>
                <span className="text-gray-500">Early Blight, Late Blight, Leaf Mold, Bacterial Spot</span>
              </div>
              <div className="bg-white p-3.5 rounded-2xl border border-cream-200">
                <span className="font-bold text-agri-900 block mb-1">Cotton (పత్తి / कपास)</span>
                <span className="text-gray-500">Leaf Curl Virus, Bacterial Blight, Grey Mildew</span>
              </div>
              <div className="bg-white p-3.5 rounded-2xl border border-cream-200">
                <span className="font-bold text-agri-900 block mb-1">Rice / Paddy (వరి / धान)</span>
                <span className="text-gray-500">Blast, Brown Spot, Bacterial Leaf Blight, Sheath Rot</span>
              </div>
              <div className="bg-white p-3.5 rounded-2xl border border-cream-200">
                <span className="font-bold text-agri-900 block mb-1">Potato (బంగాళాదుంప / आलू)</span>
                <span className="text-gray-500">Late Blight, Early Blight, Black Scurf</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-cream-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-agri-900 block">Kisan Call Center Integration</span>
                <span className="text-[11px] text-gray-500">Toll-free advisory 1800-180-1551</span>
              </div>
              <PhoneCall className="w-5 h-5 text-accent-amber" />
            </div>
          </div>
        </div>
      </section>

      {/* FAQS SECTION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-agri-dark tracking-tight mb-2">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-gray-500">
            Answers to common queries regarding AI accuracy, languages, and weather alerts.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-agri-100 overflow-hidden shadow-card transition-all"
            >
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full p-4 sm:p-5 text-left flex items-center justify-between font-bold text-sm text-agri-dark hover:bg-agri-50/50"
              >
                <span>{faq.q}</span>
                {openFaq === idx ? (
                  <ChevronUp className="w-4 h-4 text-agri-600 flex-shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
                )}
              </button>
              {openFaq === idx && (
                <div className="px-4 sm:px-5 pb-5 text-xs sm:text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
