import { Router } from 'express';
import { getTournamentSettings, updateTournamentSettings } from '../services/settingsService';
import { getAuctionState } from '../services/auctionService';
import { emitAuctionEvent } from '../config/socket';
import { logger } from '../config/logger';
import { validate } from '../middlewares/validate';
import { updateSettingsSchema } from '../validators/auctionValidator';
import { successResponse } from '../utils/response';

const router = Router();

router.get('/', async (_req, res) => {
  const settings = await getTournamentSettings();
  res.json(successResponse(settings, 'Settings retrieved'));
});

router.put('/', validate(updateSettingsSchema), async (req, res) => {
  const settings = await updateTournamentSettings(req.body);

  // Push branding changes (e.g. projector background) to connected projectors immediately.
  try {
    emitAuctionEvent('auction:state', await getAuctionState());
  } catch (err) {
    logger.warn('Settings saved but failed to broadcast updated auction state', err);
  }

  res.json(successResponse(settings, 'Settings updated'));
});

export default router;
