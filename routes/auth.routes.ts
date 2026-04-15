import { Router } from 'express';
import {
  changePassword,
  getProfile,
  login,
  logout,
  register,
  updateProfile,
} from '../controllers/auth.controller';
import { requireUser } from '../middleware/auth.middleware';

const router = Router();

// ============================================
// PUBLIC ROUTES (No authentication required)
// ============================================

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', register);

/**
 * POST /api/auth/login
 * Login a user
 */
router.post('/login', login);

// ============================================
// PROTECTED ROUTES (Require user authentication)
// ============================================

/**
 * GET /api/auth/profile
 * Get current user profile
 */
router.get('/profile', requireUser, getProfile);

/**
 * PUT /api/auth/profile
 * Update user profile
 */
router.put('/profile', requireUser, updateProfile);

/**
 * POST /api/auth/change-password
 * Change user password
 */
router.post('/change-password', requireUser, changePassword);

/**
 * POST /api/auth/logout
 * Logout user
 */
router.post('/logout', requireUser, logout);

export default router;