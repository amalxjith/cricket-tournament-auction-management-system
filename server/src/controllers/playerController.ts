import { Request, Response } from 'express';
import { PLAYER_ROLES, PLAYER_STATUSES, PlayerRole, PlayerStatus } from '../models/Player';
import * as playerService from '../services/playerService';
import { buildAuctionSnapshot } from '../services/auctionService';
import { emitAuctionEvent } from '../config/socket';
import { AppError } from '../utils/AppError';
import { successResponse } from '../utils/response';

export async function getPlayers(req: Request, res: Response): Promise<void> {
  const { search, playerRole, status } = req.query;

  const filters: playerService.PlayerFilterParams = {};
  if (typeof search === 'string' && search.trim()) {
    filters.search = search.trim();
  }
  if (typeof playerRole === 'string' && (PLAYER_ROLES as readonly string[]).includes(playerRole)) {
    filters.playerRole = playerRole as PlayerRole;
  }
  if (typeof status === 'string' && (PLAYER_STATUSES as readonly string[]).includes(status)) {
    filters.status = status as PlayerStatus;
  }

  const players = await playerService.listPlayers(filters);
  res.json(successResponse(players, 'Players retrieved', { count: players.length }));
}

export async function getPlayer(req: Request, res: Response): Promise<void> {
  const player = await playerService.getPlayerById(req.params.id);
  res.json(successResponse(player, 'Player retrieved'));
}

export async function createPlayer(req: Request, res: Response): Promise<void> {
  const player = await playerService.createPlayer(req.body);
  res.status(201).json(successResponse(player, 'Player created'));
}

export async function updatePlayer(req: Request, res: Response): Promise<void> {
  const player = await playerService.updatePlayer(req.params.id, req.body);
  res.json(successResponse(player, 'Player updated'));
}

export async function deletePlayer(req: Request, res: Response): Promise<void> {
  await playerService.deletePlayer(req.params.id);
  res.json(successResponse(null, 'Player deleted'));
}

export async function uploadPlayerImage(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new AppError('No image file uploaded', 400);
  }
  const imageUrl = `/storage/players/${req.file.filename}`;
  const player = await playerService.updatePlayerImage(req.params.id, imageUrl);
  res.json(successResponse(player, 'Player photo uploaded'));
}

export async function assignIconPlayer(req: Request, res: Response): Promise<void> {
  const player = await playerService.assignIconPlayer(req.params.id, req.body);
  try {
    const snapshot = await buildAuctionSnapshot();
    emitAuctionEvent('auction:team-updated', { teams: snapshot.teams, stats: snapshot.stats });
    emitAuctionEvent('auction:state', snapshot);
  } catch {
    // Socket server may not be initialized in unit tests
  }
  res.json(successResponse(player, 'Icon player assigned'));
}

export async function unassignIconPlayer(req: Request, res: Response): Promise<void> {
  const player = await playerService.unassignIconPlayer(req.params.id);
  try {
    const snapshot = await buildAuctionSnapshot();
    emitAuctionEvent('auction:team-updated', { teams: snapshot.teams, stats: snapshot.stats });
    emitAuctionEvent('auction:state', snapshot);
  } catch {
    // Socket server may not be initialized in unit tests
  }
  res.json(successResponse(player, 'Icon player assignment removed'));
}
