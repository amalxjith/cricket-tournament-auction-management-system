import { Router } from 'express';
import * as teamController from '../controllers/teamController';
import { uploadTeamLogoMiddleware } from '../middlewares/upload';
import { validate } from '../middlewares/validate';
import { createTeamSchema, updateTeamSchema } from '../validators/teamValidator';

const router = Router();

router.get('/', teamController.getTeams);
router.get('/:id', teamController.getTeam);
router.post('/', validate(createTeamSchema), teamController.createTeam);
router.put('/:id', validate(updateTeamSchema), teamController.updateTeam);
router.delete('/:id', teamController.deleteTeam);
router.post('/:id/logo', uploadTeamLogoMiddleware, teamController.uploadTeamLogo);

export default router;
