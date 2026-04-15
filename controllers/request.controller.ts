import type { Response } from 'express';
import mongoose from 'mongoose';
import type { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { Hospital } from '../models/hospital.model';
import { Request } from '../models/request.model';
import { User } from '../models/user.model';

export const createRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      hospitalId,
      hospital,
      patientName,
      bloodType,
      unitsNeeded,
      urgency,
      neededBy,
      reason,
      doctor,
      room,
      location,
    } = req.body;

    console.log('📤 Creating emergency request:', {
      hospitalId,
      patientName,
      bloodType,
      unitsNeeded,
      urgency,
    });

    console.log('🔐 Authenticated user:', {
      userId: req.user?._id,
      userRole: (req as any).user?.role,
      userHospitalId: (req as any).user?.hospitalId,
      userEmail: req.user?.email,
    });

    const hospitalExists = await Hospital.findById(hospitalId);
    if (!hospitalExists) {
      console.log('❌ Hospital not found:', hospitalId);
      throw new AppError('Hospital not found', 404);
    }

    console.log('🏥 Hospital found:', {
      id: hospitalExists._id,
      name: hospitalExists.hospitalName,
      approvalStatus: hospitalExists.approvalStatus,
      email: hospitalExists.email,
    });

    if (hospitalExists.approvalStatus !== 'approved') {
      console.log('❌ Hospital not approved:', {
        hospitalId,
        approvalStatus: hospitalExists.approvalStatus,
        name: hospitalExists.hospitalName
      });
      
      res.status(403).json({
        success: false,
        error: `Hospital account is ${hospitalExists.approvalStatus}. Please wait for approval.`,
        status: hospitalExists.approvalStatus
      });
      return;
    }

    const userHospitalId = (req as any).user?.hospitalId;
    if (userHospitalId && userHospitalId.toString() !== hospitalId.toString()) {
      console.log('❌ Hospital ID mismatch:', {
        userHospitalId: userHospitalId.toString(),
        requestHospitalId: hospitalId,
      });
      throw new AppError('Unauthorized to create request for this hospital', 403);
    }

    const newRequest = await Request.create({
      hospitalId: new mongoose.Types.ObjectId(hospitalId),
      hospital: {
        name: hospital?.name || hospitalExists.hospitalName,
        address: hospital?.address || 
          (typeof hospitalExists.address === 'string' 
            ? hospitalExists.address 
            : hospitalExists.address?.street || ''),
        city: hospital?.city || 
          (typeof hospitalExists.address === 'object' 
            ? hospitalExists.address?.city || '' 
            : ''),
        state: hospital?.state || 
          (typeof hospitalExists.address === 'object' 
            ? hospitalExists.address?.state || '' 
            : ''),
        phoneNumber: hospital?.phoneNumber || hospitalExists.phoneNumber,
      },
      patientName,
      bloodType,
      unitsNeeded,
      urgency,
      neededBy: new Date(neededBy),
      reason,
      doctor,
      room,
      location: location || {
        type: 'Point',
        coordinates: hospitalExists.location?.coordinates || [0, 0],
      },
      status: 'active',
    });

    console.log('✅ Emergency request created:', newRequest._id);

    res.status(201).json({
      success: true,
      message: 'Emergency blood request sent successfully!',
      request: newRequest,
    });
  } catch (error) {
    console.error('❌ Error creating request:', error);
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ 
        success: false,
        error: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false,
        error: 'Failed to create request' 
      });
    }
  }
};

export const getEmergencies = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('📥 Fetching active emergencies');

    const emergencies = await Request.find({
      status: 'active',
      neededBy: { $gt: new Date() },
    })
      .populate('hospitalId', 'hospitalName email phoneNumber address')
      .sort({ urgency: -1, createdAt: -1 })
      .limit(50);

    console.log(`✅ Found ${emergencies.length} active emergencies`);

    res.status(200).json({
      success: true,
      count: emergencies.length,
      emergencies,
    });
  } catch (error) {
    console.error('❌ Error fetching emergencies:', error);
    res.status(500).json({ error: 'Failed to fetch emergencies' });
  }
};

export const getNearbyEmergencies = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { lat, lng, maxDistance = 50000 } = req.query;

    if (!lat || !lng) {
      res.status(400).json({ error: 'Latitude and longitude are required' });
      return;
    }

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lng as string);

    if (isNaN(latitude) || isNaN(longitude)) {
      res.status(400).json({ error: 'Invalid latitude or longitude' });
      return;
    }

    console.log('📍 Fetching nearby emergencies:', { lat: latitude, lng: longitude, maxDistance });

    const emergencies = await Request.find({
      status: 'active',
      neededBy: { $gt: new Date() },
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          $maxDistance: parseInt(maxDistance as string),
        },
      },
    })
      .populate('hospitalId', 'hospitalName email phoneNumber address')
      .sort({ urgency: -1, createdAt: -1 })
      .limit(30);

    console.log(`✅ Found ${emergencies.length} nearby emergencies`);

    res.status(200).json({
      success: true,
      count: emergencies.length,
      emergencies,
    });
  } catch (error) {
    console.error('❌ Error fetching nearby emergencies:', error);
    res.status(500).json({ error: 'Failed to fetch nearby emergencies' });
  }
};

export const getRequestById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const idParam = req.params.id;
    const id = typeof idParam === 'string' ? idParam : Array.isArray(idParam) ? idParam[0] || '' : '';

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid request ID' });
      return;
    }

    const request = await Request.findById(id)
      .populate('hospitalId', 'hospitalName email phoneNumber address')
      .populate('fulfilledBy', 'firstName lastName bloodType phoneNumber');

    if (!request) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }

    res.status(200).json({
      success: true,
      request,
    });
  } catch (error) {
    console.error('❌ Error fetching request:', error);
    res.status(500).json({ error: 'Failed to fetch request' });
  }
};

export const respondToRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const idParam = req.params.id;
    const id = typeof idParam === 'string' ? idParam : Array.isArray(idParam) ? idParam[0] || '' : '';
    const userId = req.user._id;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid request ID' });
      return;
    }

    const request = await Request.findById(id);
    if (!request) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }

    if (request.status !== 'active') {
      res.status(400).json({ error: 'This request is no longer active' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (user.bloodType !== request.bloodType) {
      res.status(400).json({ error: 'Blood type does not match the request' });
      return;
    }

    request.status = 'fulfilled';
    request.fulfilledBy = userId;
    request.fulfilledAt = new Date();
    await request.save();

    console.log('✅ Request fulfilled:', { requestId: id, fulfilledBy: userId });

    res.status(200).json({
      success: true,
      message: 'Thank you for responding to this emergency! Please contact the hospital to coordinate your donation.',
      request,
    });
  } catch (error) {
    console.error('❌ Error responding to request:', error);
    res.status(500).json({ error: 'Failed to respond to request' });
  }
};

export const getHospitalRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hospitalId = (req as any).user?.hospitalId || req.user._id;

    console.log('📥 Fetching requests for hospital:', hospitalId);

    const requests = await Request.find({ hospitalId })
      .sort({ createdAt: -1 })
      .limit(50);

    console.log(`✅ Found ${requests.length} hospital requests`);

    res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error('❌ Error fetching hospital requests:', error);
    res.status(500).json({ error: 'Failed to fetch hospital requests' });
  }
};

export const cancelRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const idParam = req.params.id;
    const id = typeof idParam === 'string' ? idParam : Array.isArray(idParam) ? idParam[0] || '' : '';
    const hospitalId = (req as any).user?.hospitalId;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid request ID' });
      return;
    }

    const request = await Request.findById(id);
    if (!request) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }

    if (request.hospitalId.toString() !== hospitalId?.toString()) {
      res.status(403).json({ error: 'Unauthorized to cancel this request' });
      return;
    }

    if (request.status === 'fulfilled') {
      res.status(400).json({ error: 'Cannot cancel a fulfilled request' });
      return;
    }

    request.status = 'cancelled';
    await request.save();

    console.log('✅ Request cancelled:', id);

    res.status(200).json({
      success: true,
      message: 'Request cancelled successfully',
      request,
    });
  } catch (error) {
    console.error('❌ Error cancelling request:', error);
    res.status(500).json({ error: 'Failed to cancel request' });
  }
};