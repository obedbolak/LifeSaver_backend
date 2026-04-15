import { Router } from 'express';
import {
  cancelDonation,
  completeDonation,
  getDonationHistory,
  getHospitalAppointments,
  scheduleDonation,
  updateHospitalDonationStatus,
} from '../controllers/donation.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

// All donation routes require authentication
router.use(authenticate);

// Donor routes
router.post('/', scheduleDonation);
router.get('/history', getDonationHistory);
router.patch('/:donationId/complete', completeDonation);
router.patch('/:donationId/cancel', cancelDonation);

// Hospital routes
router.get(
  '/hospital/appointments',
  authorize('hospital'),
  getHospitalAppointments
);
router.patch(
  '/hospital/:donationId/status',
  authorize('hospital'),
  updateHospitalDonationStatus
);

export default router;