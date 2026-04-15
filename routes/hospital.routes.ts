import { Router } from 'express';
import {
    changeHospitalPassword,
    getHospitalProfile,
    hospitalLogin,
    hospitalLogout,
    hospitalRegister,
    updateHospitalProfile
} from '../controllers/hospitalAuth.controller';
import { requireHospital } from '../middleware/auth.middleware';
import { Donation } from '../models/donation.model';
import { Hospital } from '../models/hospital.model';

const router = Router();

// ============================================
// PUBLIC ROUTES (No authentication required)
// ============================================

/**
 * GET /api/hospitals/public
 * Get all approved hospitals (public endpoint)
 */
router.get('/public', async (req, res) => {
  try {
    console.log('🏥 Fetching public hospitals list');
    
    const hospitals = await Hospital.find({ approvalStatus: 'approved' })
      .select('hospitalName email phoneNumber address location approvalStatus isVerified createdAt')
      .sort({ hospitalName: 1 });
    
    console.log(`✅ Found ${hospitals.length} approved hospitals`);
    
    res.status(200).json({
      success: true,
      count: hospitals.length,
      hospitals,
    });
  } catch (error) {
    console.error('❌ Error fetching public hospitals:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch hospitals',
    });
  }
});

/**
 * GET /api/hospitals/public/:id
 * Get a single hospital by ID (public endpoint)
 */
router.get('/public/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const hospital = await Hospital.findOne({ 
      _id: id, 
      approvalStatus: 'approved' 
    }).select('hospitalName email phoneNumber address location approvalStatus isVerified createdAt');
    
    if (!hospital) {
      return res.status(404).json({
        success: false,
        error: 'Hospital not found or not approved',
      });
    }
    
    res.status(200).json({
      success: true,
      hospital,
    });
  } catch (error) {
    console.error('❌ Error fetching hospital:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch hospital',
    });
  }
});

// ============================================
// AUTH ROUTES (Public - login/register)
// ============================================

/**
 * POST /api/hospitals/auth/register
 * Register a new hospital
 */
router.post('/auth/register', hospitalRegister);

/**
 * POST /api/hospitals/auth/login
 * Login a hospital
 */
router.post('/auth/login', hospitalLogin);

// ============================================
// PROTECTED ROUTES (Require hospital authentication)
// ============================================

/**
 * GET /api/hospitals/appointments
 * Get all appointments/donations for the logged-in hospital
 */
router.get('/appointments', requireHospital, async (req: any, res) => {
  try {
    const hospitalId = req.user?.hospitalId || req.user?._id;
    const { limit = 50, skip = 0 } = req.query;

    console.log('📅 Fetching hospital appointments:', {
      hospitalId: hospitalId.toString(),
      limit,
      skip
    });

    const donations = await Donation.find({ hospitalId })
      .populate('donor', 'firstName lastName phoneNumber email bloodType')
      .sort({ donationDate: -1 })
      .skip(Number(skip))
      .limit(Number(limit));

    const total = await Donation.countDocuments({ hospitalId });

    console.log(`✅ Found ${donations.length} hospital appointments`);

    res.status(200).json({
      success: true,
      count: donations.length,
      total,
      donations,
    });
  } catch (error) {
    console.error('❌ Error fetching hospital appointments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch hospital appointments',
    });
  }
});

/**
 * PATCH /api/hospitals/appointments/:donationId/status
 * Update donation status
 */
router.patch('/appointments/:donationId/status', requireHospital, async (req: any, res) => {
  try {
    const { donationId } = req.params;
    const { status } = req.body;
    const hospitalId = req.user?.hospitalId || req.user?._id;

    if (!['scheduled', 'confirmed', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status',
      });
    }

    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.status(404).json({
        success: false,
        error: 'Donation not found',
      });
    }

    if (donation.hospitalId?.toString() !== hospitalId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: Donation does not belong to this hospital',
      });
    }

    donation.status = status;
    
    if (status === 'completed') {
      donation.completedAt = new Date();
      
      const User = require('../models/user.model').User;
      await User.findByIdAndUpdate(donation.donor, {
        $inc: { totalDonations: 1 },
        lastDonationDate: new Date(),
      });
    }
    
    await donation.save();

    console.log('✅ Donation status updated:', {
      donationId,
      status,
      hospitalId: hospitalId.toString()
    });

    res.status(200).json({
      success: true,
      message: 'Donation status updated successfully',
      donation,
    });
  } catch (error) {
    console.error('❌ Error updating donation status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update donation status',
    });
  }
});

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