import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middlewares/validate';
import { requireAdmin, type AdminRequest } from '../middlewares/requireAdmin';
import { loginAdmin } from '../services/authService';
import { successResponse } from '../utils/response';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required').max(100),
  password: z.string().min(1, 'Password is required').max(200),
});

const router = Router();

router.post('/login', validate(loginSchema), (req, res) => {
  const result = loginAdmin(req.body.username, req.body.password, req.ip ?? 'unknown');
  res.json(successResponse(result, 'Signed in'));
});

router.get('/me', requireAdmin, (req: AdminRequest, res) => {
  res.json(
    successResponse(
      { username: req.admin!.sub, role: req.admin!.role, expiresAt: new Date(req.admin!.exp * 1000).toISOString() },
      'Admin session valid'
    )
  );
});

export default router;
