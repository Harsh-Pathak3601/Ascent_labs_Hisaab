import { asyncHandler } from '../utils/asyncHandler.js';
import { storageService } from '../services/storageService.js';

export const uploadReceipt = asyncHandler(async (req, res) => {
  const stored = await storageService.saveReceipt(req.file);

  res.status(201).json({
    success: true,
    receipt: stored,
  });
});
