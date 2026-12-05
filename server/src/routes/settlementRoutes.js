import { Router } from 'express';
import {
  createSettlement,
  getSettlements,
  getSettlementSuggestions,
  updateSettlement,
} from '../controllers/settlementController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createSettlementSchema,
  updateSettlementSchema,
} from '../validators/settlementValidator.js';

const router = Router();

router.use(requireAuth);

router.get('/suggestions/:squadId', getSettlementSuggestions);
router.post('/', validate(createSettlementSchema), createSettlement);
router.get('/', getSettlements);
router.patch('/:id', validate(updateSettlementSchema), updateSettlement);

export default router;
