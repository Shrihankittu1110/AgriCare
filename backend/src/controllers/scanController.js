import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { CropScan } from '../models/CropScan.js';
import { isCloudinaryConfigured } from '../config/env.js';
import { detectCropDisease } from '../services/cropDetection/index.js';
import { extractScanSnapshot, translateScanData } from '../services/cropDetection/scanTranslator.js';
import {
  CROP_DISEASE_DATASET,
  getSupportedCropByKey,
} from '../data/cropDiseaseDataset.js';
import { getLocalizedDatasetRecord } from '../data/cropDiseaseDatasetI18n.js';
import { generateClimateActionPlan } from '../services/recommendations/weatherAgronomyEngine.js';
import {
  uploadImageToCloudinary,
  deleteImageFromCloudinary,
} from '../services/storage/cloudinaryService.js';

export const analyzeScan = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a clear crop leaf image for analysis.',
      });
    }

    const { language = 'en', latitude, longitude, locationName, plantPart = '', growthStage = '' } = req.body;
    const targetLanguage = ['en', 'te', 'hi'].includes(language) ? language : req.user.preferredLanguage || 'en';
    const scanContext = {
      plantPart: typeof plantPart === 'string' ? plantPart.trim().slice(0, 40) : '',
      growthStage: typeof growthStage === 'string' ? growthStage.trim().slice(0, 40) : '',
    };

    const imagePath = req.file.path;
    const mimeType = req.file.mimetype;
    const filename = req.file.filename;
    const scanId = new mongoose.Types.ObjectId();
    let storedImagePath = imagePath;
    let storedImageUrl = `/uploads/${filename}`;
    let imagePublicId = '';
    let imageData = undefined;
    let imageMimeType = mimeType || 'image/jpeg';

    // Perform AI analysis
    const diagnostic = await detectCropDisease({
      imagePath,
      mimeType,
      targetLanguage,
      latitude: latitude ? parseFloat(latitude) : req.user.location?.latitude,
      longitude: longitude ? parseFloat(longitude) : req.user.location?.longitude,
      locationName: locationName || req.user.location?.name,
      scanContext,
    });

    // 1. Persist image in Cloudinary when configured
    let storedInCloud = false;
    if (isCloudinaryConfigured()) {
      try {
        const uploaded = await uploadImageToCloudinary(imagePath, mimeType);
        if (uploaded?.secureUrl) {
          storedImageUrl = uploaded.secureUrl;
          storedImagePath = uploaded.secureUrl;
          imagePublicId = uploaded.publicId || '';
          storedInCloud = true;
          if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
          }
        }
      } catch (cloudErr) {
        console.warn('[ScanController] Cloudinary upload failed, falling back to MongoDB:', cloudErr.message);
      }
    }

    // 2. Otherwise store compressed image bytes permanently in MongoDB Atlas
    // (survives Render free-tier restarts/redeploys with zero extra services)
    if (!storedInCloud && fs.existsSync(imagePath)) {
      const MAX_DB_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB safety cap (compressed photos are ~120–250 KB)
      try {
        const stat = fs.statSync(imagePath);
        if (stat.size > 0 && stat.size <= MAX_DB_IMAGE_BYTES) {
          imageData = fs.readFileSync(imagePath);
          storedImagePath = 'mongodb';
          storedImageUrl = `/api/scans/${scanId}/image`;
          fs.unlinkSync(imagePath);
        }
      } catch (dbImgErr) {
        console.warn('[ScanController] Could not buffer image for MongoDB storage:', dbImgErr.message);
      }
    }

    const initialSnapshot = extractScanSnapshot({
      crop: diagnostic.crop,
      cropKey: diagnostic.cropKey || '',
      datasetMatch: diagnostic.datasetMatch || { matched: false },
      waterProfile: diagnostic.waterProfile || {},
      disease: diagnostic.disease,
      healthStatus: diagnostic.healthStatus,
      severityEstimate: diagnostic.severityEstimate,
      visibleSymptoms: diagnostic.visibleSymptoms,
      likelyCauses: diagnostic.likelyCauses,
      recommendations: diagnostic.recommendations,
      climateActionPlan: diagnostic.climateActionPlan || {},
      expertConsultationNote: diagnostic.expertConsultationNote,
      disclaimer: diagnostic.disclaimer,
    });

    // Create database record with cached initial language snapshot
    const scan = await CropScan.create({
      _id: scanId,
      userId: req.user._id,
      imagePath: storedImagePath,
      imageUrl: storedImageUrl,
      imagePublicId,
      imageMimeType,
      ...(imageData ? { imageData } : {}),
      originalFilename: req.file.originalname,
      fileSize: req.file.size,
      crop: diagnostic.crop,
      cropKey: diagnostic.cropKey || '',
      datasetMatch: diagnostic.datasetMatch || { matched: false },
      waterProfile: diagnostic.waterProfile || {},
      disease: diagnostic.disease,
      alternativeDiagnosis: diagnostic.alternativeDiagnosis || { name: '', confidence: 0, reason: '' },
      scanContext,
      healthStatus: diagnostic.healthStatus,
      confidenceScore: diagnostic.confidenceScore,
      severityEstimate: diagnostic.severityEstimate,
      visibleSymptoms: diagnostic.visibleSymptoms,
      likelyCauses: diagnostic.likelyCauses,
      recommendations: diagnostic.recommendations,
      weatherContext: diagnostic.weatherContext || {},
      climateActionPlan: diagnostic.climateActionPlan || {},
      expertConsultationNote: diagnostic.expertConsultationNote,
      disclaimer: diagnostic.disclaimer,
      providerMetadata: diagnostic.providerMetadata,
      language: targetLanguage,
      translations: {
        [targetLanguage]: initialSnapshot,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Crop leaf analyzed successfully.',
      scan,
    });
  } catch (err) {
    // If error occurs, clean up uploaded file to prevent orphan files
    if (req.file && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkErr) {
        console.error('[ScanController] Failed to unlink temp file:', unlinkErr.message);
      }
    }
    next(err);
  }
};

export const getScans = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 15;
    const skip = (page - 1) * limit;

    const query = { userId: req.user._id };

    if (req.query.status) {
      query.healthStatus = req.query.status;
    }

    const scans = await CropScan.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await CropScan.countDocuments(query);

    res.json({
      success: true,
      count: scans.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      scans,
    });
  } catch (err) {
    next(err);
  }
};

export const getScanById = async (req, res, next) => {
  try {
    const scan = await CropScan.findById(req.params.id);

    if (!scan) {
      return res.status(404).json({
        success: false,
        message: 'Scan record not found.',
      });
    }

    // Ensure authorization (user can only view their own scans)
    if (scan.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to view this scan.',
      });
    }

    res.json({
      success: true,
      scan,
    });
  } catch (err) {
    next(err);
  }
};

export const getScanImage = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Image not found.' });
    }

    const scan = await CropScan.findById(req.params.id).select('+imageData imageMimeType imageUrl imagePath');
    if (!scan) {
      return res.status(404).json({ success: false, message: 'Scan image not found.' });
    }

    if (scan.imageData && scan.imageData.length > 0) {
      res.set('Content-Type', scan.imageMimeType || 'image/jpeg');
      res.set('Cache-Control', 'public, max-age=31536000, immutable');
      return res.send(scan.imageData);
    }

    if (scan.imageUrl && /^https?:\/\//i.test(scan.imageUrl)) {
      return res.redirect(scan.imageUrl);
    }

    if (scan.imagePath && scan.imagePath !== 'mongodb' && fs.existsSync(scan.imagePath)) {
      return res.sendFile(path.resolve(scan.imagePath));
    }

    return res.status(404).json({ success: false, message: 'Image file is no longer available.' });
  } catch (err) {
    next(err);
  }
};

export const deleteScan = async (req, res, next) => {
  try {
    const scan = await CropScan.findById(req.params.id);

    if (!scan) {
      return res.status(404).json({
        success: false,
        message: 'Scan record not found.',
      });
    }

    if (scan.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to delete this scan.',
      });
    }

    // Delete image from Cloudinary if stored remotely, else delete local file (MongoDB buffers drop with the doc)
    if (scan.imagePublicId) {
      await deleteImageFromCloudinary(scan.imagePublicId);
    } else if (
      scan.imagePath &&
      scan.imagePath !== 'mongodb' &&
      !scan.imagePath.startsWith('http') &&
      fs.existsSync(scan.imagePath)
    ) {
      try {
        fs.unlinkSync(scan.imagePath);
      } catch (fileErr) {
        console.warn('[ScanController] Could not delete image file from disk:', fileErr.message);
      }
    }

    await scan.deleteOne();

    res.json({
      success: true,
      message: 'Scan record and associated image removed successfully.',
    });
  } catch (err) {
    next(err);
  }
};

export const translateScan = async (req, res, next) => {
  try {
    const scan = await CropScan.findById(req.params.id);

    if (!scan) {
      return res.status(404).json({
        success: false,
        message: 'Scan record not found.',
      });
    }

    if (scan.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to translate this scan.',
      });
    }

    const { language = 'en' } = req.body;
    const targetLanguage = ['en', 'te', 'hi'].includes(language) ? language : 'en';

    const currentLang = scan.language || 'en';
    const existingCache = scan.translations && typeof scan.translations === 'object' ? { ...scan.translations } : {};

    // Ensure current version is preserved in cache before switching (handles older scans)
    if (!existingCache[currentLang]) {
      existingCache[currentLang] = extractScanSnapshot(scan);
    }

    // 1. Instant zero-API-call cache hit!
    if (existingCache[targetLanguage]) {
      const cached = existingCache[targetLanguage];
      scan.crop = cached.crop;
      scan.disease = cached.disease;
      scan.healthStatus = cached.healthStatus;
      scan.severityEstimate = cached.severityEstimate;
      scan.visibleSymptoms = cached.visibleSymptoms;
      scan.likelyCauses = cached.likelyCauses;
      scan.recommendations = cached.recommendations;
      scan.climateActionPlan = cached.climateActionPlan || scan.climateActionPlan;
      scan.expertConsultationNote = cached.expertConsultationNote;
      scan.disclaimer = cached.disclaimer;
      scan.language = targetLanguage;
      scan.translations = existingCache;
      scan.markModified('translations');
      await scan.save();

      return res.json({
        success: true,
        translated: true,
        fromCache: true,
        message: `Switched to ${targetLanguage} (cached).`,
        scan,
      });
    }

    // 2. Zero-API-call native lookup from our 3-year ICAR/ANGRAU dataset when matched!
    if (scan.datasetMatch?.matched && scan.datasetMatch?.recordId) {
      const dsRecord = CROP_DISEASE_DATASET.find((r) => r.id === scan.datasetMatch.recordId);
      const cropMeta = getSupportedCropByKey(scan.cropKey || dsRecord?.cropKey);
      if (dsRecord) {
        const localized = getLocalizedDatasetRecord(dsRecord, targetLanguage);
        const climatePlan = generateClimateActionPlan({
          cropName: cropMeta?.name || scan.crop?.name || 'Crop',
          cropKey: cropMeta?.key || scan.cropKey,
          diseaseName: localized.diseaseName,
          currentWeather: scan.weatherContext || {},
          forecastDays: [{ precipitationProbability: scan.weatherContext?.rainfallProbability || 40 }],
          targetLanguage,
        });

        scan.crop = {
          name: cropMeta?.localizedNames?.[targetLanguage] || scan.crop?.name,
          scientificName: scan.crop?.scientificName || cropMeta?.scientificName || '',
          confidence: scan.crop?.confidence ?? 0,
        };
        scan.disease = {
          name: localized.diseaseName,
          scientificName: dsRecord.pathogen || scan.disease?.scientificName || '',
          confidence: scan.disease?.confidence ?? 0,
        };
        scan.visibleSymptoms = localized.symptoms;
        scan.likelyCauses = localized.causes;
        scan.recommendations = localized.recommendations;
        scan.climateActionPlan = climatePlan;
        scan.expertConsultationNote = localized.expertEscalation;
        scan.language = targetLanguage;

        existingCache[targetLanguage] = extractScanSnapshot(scan);
        scan.translations = existingCache;
        scan.markModified('translations');
        await scan.save();

        return res.json({
          success: true,
          translated: true,
          fromCache: true,
          fromDataset: true,
          message: `Switched to ${targetLanguage} from verified 3-year dataset.`,
          scan,
        });
      }
    }

    // 3. Translate from canonical source snapshot (prefer English if available)
    const sourceSnapshot = existingCache.en || existingCache[currentLang];
    const result = await translateScanData(sourceSnapshot, scan.weatherContext || {}, targetLanguage, scan.cropKey);

    if (result.translated) {
      existingCache[targetLanguage] = extractScanSnapshot(result);
      scan.crop = result.crop;
      scan.disease = result.disease;
      scan.healthStatus = result.healthStatus;
      scan.severityEstimate = result.severityEstimate;
      scan.visibleSymptoms = result.visibleSymptoms;
      scan.likelyCauses = result.likelyCauses;
      scan.recommendations = result.recommendations;
      scan.climateActionPlan = result.climateActionPlan;
      scan.expertConsultationNote = result.expertConsultationNote;
      scan.disclaimer = result.disclaimer;
      scan.language = targetLanguage;
      scan.translations = existingCache;
      scan.markModified('translations');
      await scan.save();

      return res.json({
        success: true,
        translated: true,
        fromCache: false,
        message: `Diagnostic report translated to ${targetLanguage}.`,
        scan,
      });
    }

    // 3. Translation failed — keep original diagnosis and DB state completely intact!
    scan.translations = existingCache;
    scan.markModified('translations');
    await scan.save();

    return res.json({
      success: true,
      translated: false,
      fromCache: false,
      message: result.warning || 'Live translation unavailable right now. Showing original diagnosis.',
      scan,
    });
  } catch (err) {
    next(err);
  }
};
