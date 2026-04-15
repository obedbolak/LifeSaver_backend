import { Router } from 'express';
import {
    changeHospitalPassword,
    getHospitalProfile,
    hospitalLogin,
    hospitalLogout,
    hospitalRegister,
    updateHospitalProfile,
} from '../controllers/hospitalAuth.controller';
import { requireHospital } from '../middleware/auth.middleware';

const router = Router();

// ============================================
// PUBLIC ROUTES (No authentication required)
// ============================================

/**
 * POST /api/hospitals/auth/login
 * Login a hospital
 */
router.post('/auth/login', hospitalLogin);

/**
 * POST /api/hospitals/auth/register
 * Register a new hospital
 */
router.post('/auth/register', hospitalRegister);

// ============================================
// PROTECTED ROUTES (Require hospital authentication)
// ============================================

/**
 * GET /api/hospitals/auth/profile
 * Get current hospital profile
 */
router.get('/auth/profile', requireHospital, getHospitalProfile);

/**
 * PUT /api/hospitals/auth/profile
 * Update hospital profile
 */
router.put('/auth/profile', requireHospital, updateHospitalProfile);

/**
 * POST /api/hospitals/auth/change-password
 * Change hospital password
 */
router.post('/auth/change-password', requireHospital, changeHospitalPassword);

/**
 * POST /api/hospitals/auth/logout
 * Logout hospital
 */
router.post('/auth/logout', requireHospital, hospitalLogout);

export default router;