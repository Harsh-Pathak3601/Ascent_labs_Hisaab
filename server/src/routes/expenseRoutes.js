import { Router } from 'express';
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  getExpenses,
  updateExpense,
} from '../controllers/expenseController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createExpenseSchema,
  updateExpenseSchema,
} from '../validators/expenseValidator.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createExpenseSchema), createExpense);
router.get('/', getExpenses);
router.get('/:id', getExpenseById);
router.patch('/:id', validate(updateExpenseSchema), updateExpense);
router.delete('/:id', deleteExpense);

export default router;
