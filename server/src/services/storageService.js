import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { ApiError } from '../utils/ApiError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');
const RECEIPTS_DIR = path.join(UPLOADS_ROOT, 'receipts');

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['application/pdf', '.pdf'],
]);

export const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Modular storage provider interface.
 * Currently stores files on local disk under /uploads/receipts;
 * swap saveReceipt() implementation for S3/R2 without changing controllers.
 */
export const storageService = {
  ensureDirectories() {
    fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
  },

  validateFile(file) {
    if (!file) {
      throw new ApiError(400, 'Receipt file is required');
    }
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new ApiError(
        400,
        'Unsupported file type. Allowed: JPEG, PNG, WEBP, PDF'
      );
    }
    if (file.size > MAX_RECEIPT_SIZE_BYTES) {
      throw new ApiError(400, 'Receipt file size must not exceed 5 MB');
    }
  },

  async saveReceipt(file) {
    this.validateFile(file);
    this.ensureDirectories();

    const ext = ALLOWED_MIME_TYPES.get(file.mimetype);
    const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    const destPath = path.join(RECEIPTS_DIR, filename);

    await fs.promises.writeFile(destPath, file.buffer);

    return {
      filename,
      mimeType: file.mimetype,
      size: file.size,
      url: `/uploads/receipts/${filename}`,
    };
  },
};
