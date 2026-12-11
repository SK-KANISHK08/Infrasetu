import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { handleLogin, getCurrentUser, getDemoAccountsList } from '../controllers/auth.controller';
import { validateBody } from '../middleware/validate.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  message: { success: false, message: 'Too many login attempts. Please try again after 15 minutes.' },
});

const loginSchema = z.object({
  email: z.string().email('Valid official or demo email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

router.post('/login', loginLimiter, validateBody(loginSchema), handleLogin);
router.get('/me', authenticate, getCurrentUser);
router.get('/demo-accounts', getDemoAccountsList);

export default router;
