import { Request, Response } from 'express';
import * as auctionService from '../services/auctionService';
import { successResponse } from '../utils/response';
import type { AdminRequest } from '../middlewares/requireAdmin';
import type { SetPresentationInput } from '../validators/auctionValidator';

const PRESENTATION_MESSAGES: Record<SetPresentationInput['mode'], string> = {
  LOADING: 'Projector is now showing the loading screen',
  TEAM_SQUADS: 'Projector is now showing all team squads',
  THANK_YOU: 'Projector is now showing the thank-you page',
  LIVE_AUCTION: 'Projector is now showing the live auction',
};

export async function setPresentation(req: AdminRequest, res: Response): Promise<void> {
  const { mode } = req.body as SetPresentationInput;
  const state = await auctionService.setProjectorPresentation(mode, req.admin?.sub ?? 'admin');
  res.json(successResponse(state, PRESENTATION_MESSAGES[mode]));
}

export async function getStatus(_req: Request, res: Response): Promise<void> {
  const state = await auctionService.getAuctionState();
  res.json(successResponse({ status: state.status, phase: state.phase }, 'Auction status retrieved'));
}

export async function getState(_req: Request, res: Response): Promise<void> {
  const state = await auctionService.getAuctionState();
  res.json(successResponse(state, 'Auction state retrieved'));
}

export async function getHistory(_req: Request, res: Response): Promise<void> {
  const history = await auctionService.getAuctionHistory();
  res.json(successResponse(history, 'Auction history retrieved', { count: history.length }));
}

export async function startAuction(_req: Request, res: Response): Promise<void> {
  const state = await auctionService.startAuction();
  res.json(successResponse(state, 'Auction started'));
}

export async function searchPlayerBySerial(req: Request, res: Response): Promise<void> {
  const result = await auctionService.searchEligiblePlayerBySerial(req.params.serialNumber);
  res.json(successResponse(result, 'Eligible player found'));
}

export async function selectNextPlayer(req: Request, res: Response): Promise<void> {
  const state = await auctionService.selectNextPlayer(req.body);
  res.json(successResponse(state, 'Player selected for auction'));
}

export async function startBidding(_req: Request, res: Response): Promise<void> {
  const state = await auctionService.startBidding();
  res.json(successResponse(state, 'Bidding started'));
}

export async function placeBid(req: Request, res: Response): Promise<void> {
  const state = await auctionService.placeBid(req.body);
  res.json(successResponse(state, 'Bid placed'));
}

export async function confirmSold(req: Request, res: Response): Promise<void> {
  const state = await auctionService.confirmSold(req.body);
  res.json(successResponse(state, 'Player marked SOLD'));
}

export async function markUnsold(_req: Request, res: Response): Promise<void> {
  const state = await auctionService.markUnsold();
  res.json(successResponse(state, 'Player marked UNSOLD'));
}

export async function undoLastSale(_req: Request, res: Response): Promise<void> {
  const state = await auctionService.undoLastSale();
  res.json(successResponse(state, 'Last sale undone'));
}

export async function pauseAuction(_req: Request, res: Response): Promise<void> {
  const state = await auctionService.pauseAuction();
  res.json(successResponse(state, 'Auction paused'));
}

export async function resumeAuction(_req: Request, res: Response): Promise<void> {
  const state = await auctionService.resumeAuction();
  res.json(successResponse(state, 'Auction resumed'));
}

export async function endAuction(_req: Request, res: Response): Promise<void> {
  const state = await auctionService.endAuction();
  res.json(successResponse(state, 'Auction completed'));
}

export async function resetAuction(req: AdminRequest, res: Response): Promise<void> {
  const state = await auctionService.resetAuction(req.admin?.sub ?? 'admin');
  res.json(successResponse(state, 'Auction successfully reset. Ready to start again!'));
}
