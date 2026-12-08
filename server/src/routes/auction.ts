import { Router } from 'express';
import * as auctionController from '../controllers/auctionController';
import { validate } from '../middlewares/validate';
import { requireAdmin } from '../middlewares/requireAdmin';
import {
  confirmSoldSchema,
  placeBidSchema,
  resetAuctionSchema,
  selectNextPlayerSchema,
  setPresentationSchema,
} from '../validators/auctionValidator';

const router = Router();

router.get('/status', auctionController.getStatus);
router.get('/state', auctionController.getState);
router.get('/history', auctionController.getHistory);
router.get(
  '/players/by-serial/:serialNumber',
  requireAdmin,
  auctionController.searchPlayerBySerial
);

router.post('/start', auctionController.startAuction);
router.post(
  '/select-player',
  requireAdmin,
  validate(selectNextPlayerSchema),
  auctionController.selectNextPlayer
);
router.post('/next-player', validate(selectNextPlayerSchema), auctionController.selectNextPlayer);
router.post('/start-bidding', auctionController.startBidding);
router.post('/bid', validate(placeBidSchema), auctionController.placeBid);
router.post('/sold', validate(confirmSoldSchema), auctionController.confirmSold);
router.post('/unsold', auctionController.markUnsold);
router.post('/undo-last-sale', auctionController.undoLastSale);
router.post('/pause', auctionController.pauseAuction);
router.post('/resume', auctionController.resumeAuction);
router.post('/end', auctionController.endAuction);

// Projector screen control (LOADING / LIVE_AUCTION / THANK_YOU) – authenticated admins only.
router.post(
  '/presentation',
  requireAdmin,
  validate(setPresentationSchema),
  auctionController.setPresentation
);

// Reset entire auction activity back to pre-auction state – authenticated admins only.
router.post(
  '/reset',
  requireAdmin,
  validate(resetAuctionSchema),
  auctionController.resetAuction
);

export default router;
