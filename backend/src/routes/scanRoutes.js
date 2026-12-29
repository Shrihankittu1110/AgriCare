import express from 'express';
import {
  analyzeScan,
  getScans,
  getScanById,
  getScanImage,
  deleteScan,
  translateScan,
} from '../controllers/scanController.js';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// Public image stream route (ObjectId-addressed, cached) so <img> tags render directly
router.get('/:id/image', getScanImage);

router.use(authenticate);

router.post('/analyze', upload.single('image'), analyzeScan);
router.get('/', getScans);
router.get('/:id', getScanById);
router.delete('/:id', deleteScan);
router.post('/:id/translate', translateScan);

export default router;
