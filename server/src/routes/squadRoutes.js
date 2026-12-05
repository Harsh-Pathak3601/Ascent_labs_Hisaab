import { Router } from 'express';
import {
  addMemberManually,
  changeMemberRole,
  createSquad,
  deleteSquad,
  getSquadDetails,
  getUserSquads,
  joinSquadByCode,
  leaveSquad,
  removeMember,
  updateSquad,
} from '../controllers/squadController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  addMemberSchema,
  changeMemberRoleSchema,
  createSquadSchema,
  joinSquadSchema,
  updateSquadSchema,
} from '../validators/squadValidator.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createSquadSchema), createSquad);
router.get('/', getUserSquads);
router.post('/join', validate(joinSquadSchema), joinSquadByCode);

router.get('/:id', getSquadDetails);
router.patch('/:id', validate(updateSquadSchema), updateSquad);
router.delete('/:id', deleteSquad);
router.post('/:id/leave', leaveSquad);

router.post('/:id/members', validate(addMemberSchema), addMemberManually);
router.delete('/:id/members/:userId', removeMember);
router.patch('/:id/members/:userId/role', validate(changeMemberRoleSchema), changeMemberRole);

export default router;
