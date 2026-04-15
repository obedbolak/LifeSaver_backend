import { Router } from 'express';
import { Hospital } from '../models/hospital.model';

const router = Router();

/**
 * GET /api/hospitals/public
 * Get all approved hospitals (public endpoint - no authentication required)
 */
router.get('/public', async (req, res) => {
  try {
    console.log('🏥 Fetching public hospitals list');
    
    // Only return approved hospitals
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
    
    console.log('🏥 Fetching hospital by ID:', id);
    
    const hospital = await Hospital.findOne({ 
      _id: id, 
      status: 'approved' 
    }).select('hospitalName email phoneNumber address location status isVerified createdAt');
    
    if (!hospital) {
      return res.status(404).json({
        success: false,
        error: 'Hospital not found or not approved',
      });
    }
    
    console.log('✅ Hospital found:', hospital.hospitalName);
    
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

/**
 * GET /api/hospitals/public/nearby
 * Get hospitals near a location (public endpoint)
 */
router.get('/public/nearby', async (req, res) => {
  try {
    const { lat, lng, maxDistance = 50000 } = req.query; // maxDistance in meters, default 50km
    
    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        error: 'Latitude and longitude are required',
      });
    }
    
    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lng as string);
    
    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid latitude or longitude',
      });
    }
    
    console.log('🏥 Fetching nearby hospitals:', { lat: latitude, lng: longitude, maxDistance });
    
    const hospitals = await Hospital.find({
      status: 'approved',
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          $maxDistance: parseInt(maxDistance as string),
        },
      },
    }).select('hospitalName email phoneNumber address location status isVerified createdAt');
    
    console.log(`✅ Found ${hospitals.length} nearby hospitals`);
    
    res.status(200).json({
      success: true,
      count: hospitals.length,
      hospitals,
    });
  } catch (error) {
    console.error('❌ Error fetching nearby hospitals:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch nearby hospitals',
    });
  }
});

export default router;