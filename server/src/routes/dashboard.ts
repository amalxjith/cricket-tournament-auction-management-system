import { Router } from 'express';
import { getDashboardStats } from '../services/dashboardService';
import { successResponse } from '../utils/response';

const router = Router();

router.get('/stats', async (_req, res) => {
  const stats = await getDashboardStats();
  res.json(successResponse(stats, 'Dashboard statistics retrieved'));
});

export default router;
