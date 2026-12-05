import { Router } from 'express';
import multer from 'multer';
import { uploadReceipt } from '../controllers/uploadController.js';
import { requireAuth } from '../middleware/auth.js';
import { MAX_RECEIPT_SIZE_BYTES } from '../services/storageService.js';
import { ApiError } from '../utils/ApiError.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RECEIPT_SIZE_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Unsupported file type. Allowed: JPEG, PNG, WEBP, PDF'));
    }
  },
});

const router = Router();
router.use(requireAuth);
router.post('/receipt', upload.single('receipt'), uploadReceipt);

export default router;
