import { Router } from 'express';
import {
    cancelRequest,
    createRequest,
    getEmergencies,
    getHospitalRequests,
    getNearbyEmergencies,
    getRequestById,
    respondToRequest,
} from '../controllers/request.controller';
import { authenticate, requireHospital } from '../middleware/auth.middleware';

const router = Router();

// Public routes
router.get('/emergencies', getEmergencies);
router.get('/emergencies/nearby', getNearbyEmergencies);

// Protected routes
router.use(authenticate);

router.post('/', requireHospital, createRequest);
router.get('/hospital', requireHospital, getHospitalRequests);
router.get('/:id', getRequestById);
router.post('/:id/respond', respondToRequest);
router.patch('/:id/cancel', requireHospital, cancelRequest);

export default router;