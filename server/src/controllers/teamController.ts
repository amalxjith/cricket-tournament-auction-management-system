import { Request, Response } from 'express';
import * as teamService from '../services/teamService';
import { AppError } from '../utils/AppError';
import { successResponse } from '../utils/response';

export async function getTeams(_req: Request, res: Response): Promise<void> {
  const teams = await teamService.listTeams();
  res.json(successResponse(teams, 'Teams retrieved', { count: teams.length }));
}

export async function getTeam(req: Request, res: Response): Promise<void> {
  const team = await teamService.getTeamById(req.params.id);
  res.json(successResponse(team, 'Team retrieved'));
}

export async function createTeam(req: Request, res: Response): Promise<void> {
  const team = await teamService.createTeam(req.body);
  res.status(201).json(successResponse(team, 'Team created'));
}

export async function updateTeam(req: Request, res: Response): Promise<void> {
  const team = await teamService.updateTeam(req.params.id, req.body);
  res.json(successResponse(team, 'Team updated'));
}

export async function uploadTeamLogo(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new AppError('No logo file uploaded', 400);
  }
  const team = await teamService.updateTeamLogo(req.params.id, req.file.buffer);
  res.json(successResponse(team, 'Team logo uploaded'));
}

export async function deleteTeam(req: Request, res: Response): Promise<void> {
  await teamService.deleteTeam(req.params.id);
  res.json(successResponse(null, 'Team deleted'));
}
