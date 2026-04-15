import { Router } from 'express';
import {
    getAllUsers,
    getNearbyDonors,
    getUsersStats,
    getUserStats,
    updateAvailability,
    updateProfile,
} from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.put('/profile', updateProfile);
router.get('/nearby-donors', getNearbyDonors);
router.patch('/availability', updateAvailability);
router.get('/stats', getUserStats);

// Admin endpoints to view all users and database stats
router.get('/all-users/list', getAllUsers);
router.get('/all-users/stats', getUsersStats);

export default router;
