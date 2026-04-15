import type { Request, Response } from 'express';
import { AppError } from '../middleware/error.middleware';
import { BloodRequest } from '../models/request.model';

export const sendBloodRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    // Accept hospital name directly instead of hospitalId since authentication is removed
    const { hospitalName } = req.body;

    if (!hospitalName) {
      throw new AppError('Hospital name is required', 400);
    }

    const {
      patientName,
      bloodType,
      unitsNeeded,
      reason,
      doctor,
      room,
      priority,
      neededBy,
    } = req.body;

    // Validation
    if (!patientName || !bloodType || !unitsNeeded || !neededBy) {
      throw new AppError('Missing required fields', 400);
    }

    // Convert priority to urgency for consistency
    const urgencyMap: Record<string, string> = {
      critical: 'critical',
      high: 'high',
      medium: 'medium',
      low: 'low',
    };

    // Create blood request with hospital name directly
    const bloodRequest = await BloodRequest.create({
      requester: null, // No specific requester since auth is removed
      patientName,
      bloodType,
      unitsNeeded: parseInt(unitsNeeded),
      urgency: urgencyMap[priority] || 'medium',
      hospital: {
        name: hospitalName,
        address: 'Hospital Address', // Default values
        city: 'City',
        state: 'State',
        phoneNumber: 'Phone',
      },
      location: {
        type: 'Point',
        coordinates: [0, 0], // Default coordinates
      },
      neededBy: new Date(neededBy),
      reason,
      status: 'open',
      responses: [],
    } as any);

    // Add custom metadata (not in base schema, stored as extra fields)
    (bloodRequest as any).doctor = doctor;
    (bloodRequest as any).room = room;

    await bloodRequest.save();

    res.status(201).json({
      message: 'Blood request sent successfully',
      request: {
        id: bloodRequest._id,
        patientName: bloodRequest.patientName,
        bloodType: bloodRequest.bloodType,
        unitsNeeded: bloodRequest.unitsNeeded,
        urgency: bloodRequest.urgency,
        hospital: bloodRequest.hospital,
        neededBy: bloodRequest.neededBy,
        reason: bloodRequest.reason,
        status: bloodRequest.status,
        doctor: (bloodRequest as any).doctor,
        room: (bloodRequest as any).room,
        createdAt: bloodRequest.createdAt,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Failed to send blood request' });
    }
  }
};

export const getHospitalRequests = async (req: Request, res: Response): Promise<void> => {
  try {
    const hospitalId = (req as any).user?.hospitalId;
    const { status = 'all', limit = 10, skip = 0 } = req.query;

    if (!hospitalId) {
      throw new AppError('Hospital ID not found in token', 401);
    }

    // Build filter
    const filter: any = { requester: hospitalId };

    if (status !== 'all') {
      filter.status = status;
    }

    // Get requests
    const requests = await BloodRequest.find(filter)
      .populate('requester', 'hospitalName email phoneNumber')
      .populate('responses.donor', 'firstName lastName phoneNumber email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit as string))
      .skip(parseInt(skip as string));

    const totalCount = await BloodRequest.countDocuments(filter);

    res.status(200).json({
      message: 'Hospital requests retrieved successfully',
      requests: requests.map((request) => ({
        id: request._id,
        patientName: request.patientName,
        bloodType: request.bloodType,
        unitsNeeded: request.unitsNeeded,
        urgency: request.urgency,
        hospital: request.hospital,
        neededBy: request.neededBy,
        reason: request.reason,
        status: request.status,
        doctor: (request as any).doctor,
        room: (request as any).room,
        responseCount: request.responses.length,
        responses: request.responses,
        createdAt: request.createdAt,
        updatedAt: request.updatedAt,
      })),
      totalCount,
      hasMore: parseInt(skip as string) + parseInt(limit as string) < totalCount,
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Failed to retrieve requests' });
    }
  }
};

export const getRequestDetails = async (req: Request, res: Response): Promise<void> => {
  try {
    const { requestId } = req.params;
    const hospitalId = (req as any).user?.hospitalId;

    if (!hospitalId) {
      throw new AppError('Hospital ID not found in token', 401);
    }

    const request = await BloodRequest.findById(requestId)
      .populate('requester', 'hospitalName email phoneNumber')
      .populate('responses.donor', 'firstName lastName phoneNumber email bloodType');

    if (!request) {
      throw new AppError('Request not found', 404);
    }

    // Verify hospital owns this request
    if (request.requester.toString() !== hospitalId) {
      throw new AppError('Unauthorized to view this request', 403);
    }

    res.status(200).json({
      message: 'Request details retrieved successfully',
      request: {
        id: request._id,
        patientName: request.patientName,
        bloodType: request.bloodType,
        unitsNeeded: request.unitsNeeded,
        urgency: request.urgency,
        hospital: request.hospital,
        neededBy: request.neededBy,
        reason: request.reason,
        doctor: (request as any).doctor,
        room: (request as any).room,
        status: request.status,
        responses: request.responses,
        fulfilledBy: request.fulfilledBy,
        fulfilledAt: request.fulfilledAt,
        createdAt: request.createdAt,
        updatedAt: request.updatedAt,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Failed to retrieve request details' });
    }
  }
};

export const confirmDonorResponse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { requestId, donorId } = req.params;
    const hospitalId = (req as any).user?.hospitalId;

    if (!hospitalId) {
      throw new AppError('Hospital ID not found in token', 401);
    }

    const request = await BloodRequest.findById(requestId);

    if (!request) {
      throw new AppError('Request not found', 404);
    }

    // Verify hospital owns this request
    if (request.requester.toString() !== hospitalId) {
      throw new AppError('Unauthorized to confirm donation', 403);
    }

    // Find the donor response
    const donorResponse = request.responses.find((r) => r.donor.toString() === donorId);

    if (!donorResponse) {
      throw new AppError('Donor response not found', 404);
    }

    // Update response status
    donorResponse.status = 'accepted';

    // Update request status
    request.status = 'in-progress';
    request.fulfilledBy = donorId as any;
    request.fulfilledAt = new Date();

    await request.save();

    res.status(200).json({
      message: 'Donor confirmed successfully',
      request: {
        id: request._id,
        status: request.status,
        fulfilledBy: request.fulfilledBy,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Failed to confirm donation' });
    }
  }
};

export const cancelBloodRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const { requestId } = req.params;
    const hospitalId = (req as any).user?.hospitalId;

    if (!hospitalId) {
      throw new AppError('Hospital ID not found in token', 401);
    }

    const request = await BloodRequest.findById(requestId);

    if (!request) {
      throw new AppError('Request not found', 404);
    }

    // Verify hospital owns this request
    if (request.requester.toString() !== hospitalId) {
      throw new AppError('Unauthorized to cancel this request', 403);
    }

    // Can only cancel if not fulfilled
    if (request.status === 'fulfilled' || request.status === 'cancelled') {
      throw new AppError(`Cannot cancel a ${request.status} request`, 400);
    }

    request.status = 'cancelled';
    await request.save();

    res.status(200).json({
      message: 'Blood request cancelled successfully',
      request: {
        id: request._id,
        status: request.status,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Failed to cancel request' });
    }
  }
};

export const getReceivedResponses = async (req: Request, res: Response): Promise<void> => {
  try {
    const hospitalId = (req as any).user?.hospitalId;
    const { limit = 10, skip = 0 } = req.query;

    if (!hospitalId) {
      throw new AppError('Hospital ID not found in token', 401);
    }

    // Get all requests with responses for this hospital
    const requests = await BloodRequest.find({ requester: hospitalId })
      .populate('responses.donor', 'firstName lastName phoneNumber email bloodType location')
      .select('+responses.donor')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit as string))
      .skip(parseInt(skip as string));

    // Format responses for hospital
    const formattedResponses = requests.flatMap((request) =>
      request.responses
        .filter((r) => r.status === 'pending')
        .map((response) => {
          const donor = (response.donor as any) || {};
          return {
            requestId: request._id,
            responseId: (response as any)._id,
            patientName: request.patientName,
            bloodType: request.bloodType,
            unitsNeeded: request.unitsNeeded,
            urgency: request.urgency,
            reason: request.reason,
            doctor: (request as any).doctor,
            room: (request as any).room,
            neededBy: request.neededBy,
            donor: {
              id: donor._id || donor.id,
              name: `${donor.firstName || ''} ${donor.lastName || ''}`.trim(),
              phoneNumber: donor.phoneNumber,
              email: donor.email,
              bloodType: donor.bloodType,
              location: donor.location,
            },
            respondedAt: response.respondedAt,
            status: response.status,
          };
        })
    );

    res.status(200).json({
      message: 'Received responses retrieved successfully',
      responses: formattedResponses,
      totalCount: formattedResponses.length,
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Failed to retrieve responses' });
    }
  }
};
