import { Router } from 'express';
import * as playerController from '../controllers/playerController';
import { uploadSinglePlayerImage } from '../middlewares/upload';
import { validate } from '../middlewares/validate';
import {
  assignIconPlayerSchema,
  createPlayerSchema,
  updatePlayerSchema,
} from '../validators/playerValidator';

const router = Router();

router.get('/', playerController.getPlayers);
router.get('/:id', playerController.getPlayer);
router.post('/', validate(createPlayerSchema), playerController.createPlayer);
router.put('/:id', validate(updatePlayerSchema), playerController.updatePlayer);
router.delete('/:id', playerController.deletePlayer);
router.post('/:id/image', uploadSinglePlayerImage, playerController.uploadPlayerImage);
router.post('/:id/assign-icon', validate(assignIconPlayerSchema), playerController.assignIconPlayer);
router.delete('/:id/assign-icon', playerController.unassignIconPlayer);

export default router;
