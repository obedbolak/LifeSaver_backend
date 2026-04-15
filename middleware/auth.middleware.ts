import type { NextFunction, Request, Response } from 'express';
import { Hospital } from '../models/hospital.model';
import { User } from '../models/user.model';
import { extractTokenFromHeader, isHospitalToken, verifyToken } from '../utils/jwt.utils';

export interface AuthRequest extends Request {
  user?: any;
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);
    
    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const decoded = verifyToken(token);
    
    console.log('🔍 Token verified:', {
      type: isHospitalToken(token) ? 'HOSPITAL' : 'USER',
      role: decoded.role,
    });

    if (isHospitalToken(token)) {
      const hospitalId = (decoded as any).hospitalId;
      
      if (!hospitalId) {
        console.error('❌ Hospital token missing hospitalId');
        res.status(401).json({ error: 'Invalid hospital token structure' });
        return;
      }
      
      const hospital = await Hospital.findById(hospitalId);
      
      if (!hospital) {
        res.status(401).json({ error: 'Hospital not found' });
        return;
      }

      req.user = hospital;
      (req as any).user.hospitalId = hospital._id;
      (req as any).user.role = 'hospital';
      
      console.log('✅ Hospital authenticated:', {
        id: hospital._id,
        name: hospital.hospitalName,
        email: hospital.email,
        approvalStatus: hospital.approvalStatus,
      });
      
      next();
      return;
    }

    const userId = (decoded as any).userId;
    
    if (!userId) {
      console.error('❌ User token missing userId');
      res.status(401).json({ error: 'Invalid user token structure' });
      return;
    }

    const user = await User.findById(userId).select('-donorPassword');
    
    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    req.user = user;
    (req as any).user.role = user.role || 'user';
    
    // FIXED: Use donorEmail instead of email
    console.log('✅ User authenticated:', {
      id: user._id,
      email: user.donorEmail,
      role: user.role
    });
    
    next();
    
  } catch (error: any) {
    console.error('❌ Authentication error:', error.message);
    
    if (error.name === 'JsonWebTokenError') {
      res.status(401).json({ error: 'Invalid token' });
    } else if (error.name === 'TokenExpiredError') {
      res.status(401).json({ error: 'Token expired' });
    } else {
      res.status(401).json({ error: 'Authentication failed' });
    }
  }
};

export const requireHospital = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await authenticate(req, res, async () => {
      const userRole = (req as any).user?.role;
      
      console.log('🏥 requireHospital check:', {
        role: userRole,
        hospitalId: (req as any).user?.hospitalId,
        userId: req.user?._id,
      });
      
      if (userRole !== 'hospital') {
        console.log('❌ Not a hospital user:', userRole);
        res.status(403).json({ error: 'Hospital authentication required' });
        return;
      }
      
      const hospital = req.user as any;
      if (hospital.approvalStatus !== 'approved') {
        console.log('❌ Hospital not approved:', hospital.approvalStatus);
        res.status(403).json({ 
          error: `Hospital account is ${hospital.approvalStatus}. Please wait for approval.`,
          status: hospital.approvalStatus 
        });
        return;
      }
      
      console.log('✅ Hospital authorized:', hospital.hospitalName);
      next();
    });
  } catch (error: any) {
    console.error('❌ Hospital auth error:', error.message);
    res.status(401).json({ error: 'Authentication failed' });
  }
};

export const requireUser = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await authenticate(req, res, () => {
      const userRole = (req as any).user?.role;
      
      if (userRole === 'hospital') {
        res.status(403).json({ error: 'User authentication required' });
        return;
      }
      
      next();
    });
  } catch (error: any) {
    res.status(401).json({ error: 'Authentication failed' });
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const userRole = (req as any).user.role || req.user.role || 'user';
    
    if (!roles.includes(userRole)) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    next();
  };
};