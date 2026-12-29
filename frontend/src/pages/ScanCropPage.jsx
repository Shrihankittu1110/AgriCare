import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, UploadCloud, RefreshCw, Sparkles, AlertCircle, ArrowLeft } from 'lucide-react';
import { CameraCapture } from '../components/scan/CameraCapture';
import { ImageUploader } from '../components/scan/ImageUploader';
import { ScanGuidance } from '../components/scan/ScanGuidance';
import { ScanResultCard } from '../components/scan/ScanResultCard';
import { PermissionModal } from '../components/common/PermissionModal';
import { scanService } from '../services/scanService';
import { compressLeafImage, checkImageQuality } from '../utils/imageCompressor';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const ScanCropPage = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('upload'); // 'upload' or 'camera'
  const [selectedFile, setSelectedFile] = useState(null);
  const [imageQuality, setImageQuality] = useState(null);
  const [plantPart, setPlantPart] = useState('');
  const [growthStage, setGrowthStage] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzedScan, setAnalyzedScan] = useState(null);
  const [error, setError] = useState(null);

  // Permission modal for camera
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraGranted, setCameraGranted] = useState(false);

  const handleTabChange = (tab) => {
    if (tab === 'camera') {
      const hasAllowed = localStorage.getItem('agricare_camera_permission_prompted');
      if (!hasAllowed && !cameraGranted) {
        setCameraModalOpen(true);
        return;
      }
    }
    setActiveTab(tab);
  };

  const handleAllowCamera = () => {
    localStorage.setItem('agricare_camera_permission_prompted', 'true');
    setCameraGranted(true);
    setCameraModalOpen(false);
    setActiveTab('camera');
  };

  const handleDenyCamera = () => {
    localStorage.setItem('agricare_camera_permission_prompted', 'true');
    setCameraModalOpen(false);
    setActiveTab('upload');
  };

  const handleImageCaptureOrSelect = async (file) => {
    setSelectedFile(file);
    setActiveTab('upload'); // Switch to preview in upload tab
    setError(null);
    const quality = await checkImageQuality(file);
    setImageQuality(quality);
  };

  const handleSelectSample = async (samplePath, filename) => {
    try {
      const response = await fetch(samplePath);
      const blob = await response.blob();
      const file = new File([blob], filename, { type: 'image/jpeg' });
      setSelectedFile(file);
      setImageQuality(null);
      setActiveTab('upload');
      setError(null);
      showToast('Sample leaf loaded! Click "Analyze Leaf Health" below.', 'info');
    } catch (err) {
      console.warn('Could not load sample file:', err);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please select or capture a crop leaf image first.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    const optimizedFile = await compressLeafImage(selectedFile);

    const formData = new FormData();
    formData.append('image', optimizedFile);
    formData.append('language', i18n.language);
    if (plantPart) formData.append('plantPart', plantPart);
    if (growthStage) formData.append('growthStage', growthStage);
    if (user?.location?.latitude) {
      formData.append('latitude', user.location.latitude);
      formData.append('longitude', user.location.longitude);
      formData.append('locationName', user.location.name);
    }

    try {
      const res = await scanService.analyzeCrop(formData);
      if (res.success && res.scan) {
        setAnalyzedScan(res.scan);
        showToast('Crop leaf analyzed successfully!', 'success');
      }
    } catch (err) {
      console.error('[ScanCropPage] Analysis failed:', err);
      const status = err.response?.status;
      const serverMsg = err.response?.data?.message;
      let msg = serverMsg || 'Failed to complete leaf analysis. Please try again.';
      if (!serverMsg && err.code === 'ECONNABORTED') {
        msg = 'Analysis timed out. Please try again with a clearer photo or better connection.';
      } else if (!serverMsg && status === 429) {
        msg = 'AI quota limit reached right now. Please wait a minute and retry.';
      } else if (!serverMsg && status === 503) {
        msg = 'AI service is temporarily busy. Please retry in a few seconds.';
      }
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleResetScan = () => {
    setSelectedFile(null);
    setImageQuality(null);
    setPlantPart('');
    setGrowthStage('');
    setAnalyzedScan(null);
    setError(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      {/* Page Header */}
      <div className="text-center max-w-xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-agri-100 text-agri-800 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-agri-600" />
          <span>Computer Vision Pathology</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-agri-dark tracking-tight">
          {t('scan.title')}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500">
          {t('scan.subtitle')}
        </p>

        {/* Supported 6 Crops Strip */}
        <div className="pt-2 space-y-1.5">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {['Cotton', 'Paddy (Rice)', 'Tomato', 'Chilli', 'Maize (Corn)', 'Sugarcane'].map((name) => (
              <span
                key={name}
                className="px-2.5 py-1 rounded-full bg-white border border-agri-200 text-agri-800 text-[11px] font-bold shadow-2xs"
              >
                {name}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-gray-400">
            Focused on these 6 crops with a 3-year disease &amp; pest dataset (2024–2026) + live AI for new diseases
          </p>
        </div>
      </div>

      {analyzedScan ? (
        /* Diagnostic Result Card */
        <ScanResultCard
          scan={analyzedScan}
          onScanAnother={handleResetScan}
          onScanUpdated={setAnalyzedScan}
        />
      ) : (
        /* Capture & Upload Interface */
        <div className="space-y-6">
          {/* Mode Switch Tabs */}
          <div className="flex bg-white p-1.5 rounded-2xl border border-agri-100 max-w-xs mx-auto shadow-xs">
            <button
              type="button"
              onClick={() => handleTabChange('upload')}
              className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'upload'
                  ? 'bg-agri-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-agri-800'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>{t('scan.uploadTab')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('camera')}
              className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'camera'
                  ? 'bg-agri-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-agri-800'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>{t('scan.cameraTab')}</span>
            </button>
          </div>

          {/* Active Mode Component */}
          {activeTab === 'camera' ? (
            <CameraCapture
              onCapture={handleImageCaptureOrSelect}
              onCancel={() => setActiveTab('upload')}
            />
          ) : (
            <div className="space-y-6">
              <ImageUploader
                selectedFile={selectedFile}
                onImageSelected={handleImageCaptureOrSelect}
                onClear={() => {
                  setSelectedFile(null);
                  setImageQuality(null);
                }}
              />

              {selectedFile && imageQuality?.warning && (
                <div className="p-3.5 bg-amber-50 border border-amber-300 text-amber-900 rounded-2xl text-xs font-medium flex items-start gap-2 max-w-xl mx-auto">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>{imageQuality.warning}</span>
                </div>
              )}

              {selectedFile && (
                <div className="bg-white border border-agri-100 rounded-2xl p-4 max-w-xl mx-auto space-y-3 shadow-xs">
                  <div className="text-xs font-bold text-agri-900">
                    Optional: Help improve accuracy (tap if known)
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-gray-500">Affected Plant Part</div>
                    <div className="flex flex-wrap gap-1.5">
                      {['Leaf', 'Stem / Stalk', 'Fruit / Boll / Cob', 'Whole Plant'].map((part) => (
                        <button
                          key={part}
                          type="button"
                          onClick={() => setPlantPart(plantPart === part ? '' : part)}
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                            plantPart === part
                              ? 'bg-agri-600 text-white border-agri-600'
                              : 'bg-cream-50 text-agri-900 border-agri-200 hover:bg-agri-50'
                          }`}
                        >
                          {part}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-gray-500">Crop Growth Stage</div>
                    <div className="flex flex-wrap gap-1.5">
                      {['Seedling', 'Vegetative', 'Flowering', 'Fruiting / Maturity'].map((stage) => (
                        <button
                          key={stage}
                          type="button"
                          onClick={() => setGrowthStage(growthStage === stage ? '' : stage)}
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                            growthStage === stage
                              ? 'bg-agri-600 text-white border-agri-600'
                              : 'bg-cream-50 text-agri-900 border-agri-200 hover:bg-agri-50'
                          }`}
                        >
                          {stage}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Action Analyze Button */}
              {selectedFile && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                    className="w-full sm:w-auto px-8 py-3.5 bg-agri-600 hover:bg-agri-700 disabled:opacity-50 text-white font-bold rounded-2xl shadow-soft hover:shadow-soft-lg transition-all active:scale-95 flex items-center justify-center gap-2.5 mx-auto text-sm"
                  >
                    {isAnalyzing ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>{t('scan.analyzing')}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5 text-accent-gold" />
                        <span>{t('scan.analyzeBtn')}</span>
                      </>
                    )}
                  </button>

                  {isAnalyzing && (
                    <p className="text-xs text-gray-500 mt-3 animate-pulse">
                      {t('scan.analyzingDesc')}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-3 max-w-lg mx-auto">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
              {selectedFile && !isAnalyzing && (
                <button
                  type="button"
                  onClick={handleAnalyze}
                  className="self-end sm:self-center px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[11px] font-bold flex-shrink-0 transition-colors"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {/* Demo Sample Leaves Selector for Presentations & Testing */}
          <div className="bg-cream-100/70 border border-cream-200/90 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-agri-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-agri-600" />
                No live crops nearby? Test with sample leaf specimens:
              </span>
              <span className="text-[10px] text-gray-500 font-medium">Click to test</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectSample('/samples/cotton_leaf_curl.jpg', 'cotton_leaf_curl.jpg')}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white hover:bg-agri-50 border border-cream-200 text-left transition-all group"
              >
                <img src="/samples/cotton_leaf_curl.jpg" alt="Cotton Leaf Curl" className="w-11 h-11 rounded-lg object-cover border flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-agri-900 truncate">Cotton — Leaf Curl</div>
                  <div className="text-[10px] text-orange-700 font-medium truncate">Vein Swelling &amp; Curl</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectSample('/samples/paddy_rice_blast.jpg', 'paddy_rice_blast.jpg')}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white hover:bg-agri-50 border border-cream-200 text-left transition-all group"
              >
                <img src="/samples/paddy_rice_blast.jpg" alt="Paddy Rice Blast" className="w-11 h-11 rounded-lg object-cover border flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-agri-900 truncate">Paddy — Rice Blast</div>
                  <div className="text-[10px] text-amber-700 font-medium truncate">Diamond Fungal Lesions</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectSample('/samples/tomato_early_blight.jpg', 'tomato_early_blight.jpg')}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white hover:bg-agri-50 border border-cream-200 text-left transition-all group"
              >
                <img src="/samples/tomato_early_blight.jpg" alt="Tomato Early Blight" className="w-11 h-11 rounded-lg object-cover border flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-agri-900 truncate">Tomato — Early Blight</div>
                  <div className="text-[10px] text-amber-700 font-medium truncate">Target Ring Lesions</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectSample('/samples/chilli_leaf_curl.jpg', 'chilli_leaf_curl.jpg')}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white hover:bg-agri-50 border border-cream-200 text-left transition-all group"
              >
                <img src="/samples/chilli_leaf_curl.jpg" alt="Chilli Leaf Curl" className="w-11 h-11 rounded-lg object-cover border flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-agri-900 truncate">Chilli — Leaf Curl</div>
                  <div className="text-[10px] text-red-700 font-medium truncate">Upward Curl (Murda)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectSample('/samples/corn_fall_armyworm.jpg', 'corn_fall_armyworm.jpg')}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white hover:bg-agri-50 border border-cream-200 text-left transition-all group"
              >
                <img src="/samples/corn_fall_armyworm.jpg" alt="Maize Fall Armyworm" className="w-11 h-11 rounded-lg object-cover border flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-agri-900 truncate">Maize — Fall Armyworm</div>
                  <div className="text-[10px] text-red-700 font-medium truncate">Chewed Leaf Whorls</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectSample('/samples/sugarcane_red_rot.jpg', 'sugarcane_red_rot.jpg')}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white hover:bg-agri-50 border border-cream-200 text-left transition-all group"
              >
                <img src="/samples/sugarcane_red_rot.jpg" alt="Sugarcane Red Rot" className="w-11 h-11 rounded-lg object-cover border flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-agri-900 truncate">Sugarcane — Red Rot</div>
                  <div className="text-[10px] text-rose-700 font-medium truncate">Red Pith &amp; White Bands</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectSample('/samples/healthy_tomato_leaf.jpg', 'healthy_tomato_leaf.jpg')}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white hover:bg-agri-50 border border-cream-200 text-left transition-all group sm:col-span-2 lg:col-span-3 justify-center"
              >
                <img src="/samples/healthy_tomato_leaf.jpg" alt="Healthy Tomato Leaf" className="w-10 h-10 rounded-lg object-cover border flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-agri-900 truncate">Healthy Tomato Leaf (Control Benchmark)</div>
                  <div className="text-[10px] text-emerald-700 font-medium truncate">Vibrant &amp; Disease-Free</div>
                </div>
              </button>
            </div>
          </div>

          {/* Guidelines Checklist */}
          <ScanGuidance />
        </div>
      )}

      {/* Camera Permission Modal */}
      <PermissionModal
        isOpen={cameraModalOpen}
        type="camera"
        onAllow={handleAllowCamera}
        onDeny={handleDenyCamera}
        onClose={() => setCameraModalOpen(false)}
      />
    </div>
  );
};
