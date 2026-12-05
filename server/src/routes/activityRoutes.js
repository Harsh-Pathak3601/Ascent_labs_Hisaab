import { Router } from 'express';
import { getActivities } from '../controllers/activityController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', getActivities);

export default router;
