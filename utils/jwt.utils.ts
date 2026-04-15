import jwt from 'jsonwebtoken';

export interface UserTokenPayload {
  userId: string;
  email: string;
  role: 'user' | 'donor' | 'recipient';
}

export interface HospitalTokenPayload {
  hospitalId: string;
  email: string;
  role: 'hospital';
}

export type TokenPayload = UserTokenPayload | HospitalTokenPayload;

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';

/**
 * Generate token for regular users/donors
 */
export const generateUserToken = (payload: UserTokenPayload): string => {
  console.log('🔐 Generating USER token:', {
    userId: payload.userId,
    email: payload.email,
    role: payload.role
  });
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRE as any });
};

/**
 * Generate token for hospitals
 */
export const generateHospitalToken = (payload: HospitalTokenPayload): string => {
  console.log('🏥 Generating HOSPITAL token:', {
    hospitalId: payload.hospitalId,
    email: payload.email,
    role: payload.role
  });
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRE as any });
};

/**
 * Generic token generation (backward compatibility)
 */
export const generateToken = (payload: any): string => {
  if (payload.role === 'hospital') {
    return generateHospitalToken(payload as HospitalTokenPayload);
  } else {
    return generateUserToken(payload as UserTokenPayload);
  }
};

/**
 * Verify token and return decoded payload
 */
export const verifyToken = <T = TokenPayload>(token: string): T => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as T;
    
    if ((decoded as any).role === 'hospital') {
      console.log('✅ Hospital token verified');
    } else {
      console.log('✅ User token verified');
    }
    
    return decoded;
  } catch (error: any) {
    console.error('❌ Token verification failed:', error.message);
    throw error;
  }
};

/**
 * Decode token without verification
 */
export const decodeToken = <T = TokenPayload>(token: string): T | null => {
  try {
    return jwt.decode(token) as T;
  } catch (error) {
    return null;
  }
};

/**
 * Check if token is a hospital token
 */
export const isHospitalToken = (token: string): boolean => {
  try {
    const decoded = decodeToken(token);
    return decoded?.role === 'hospital';
  } catch {
    return false;
  }
};

/**
 * Check if token is expired
 */
export const isTokenExpired = (token: string): boolean => {
  try {
    const decoded = decodeToken(token);
    if (!decoded || !(decoded as any).exp) return true;
    
    const expiryTime = (decoded as any).exp * 1000;
    return Date.now() >= expiryTime;
  } catch {
    return true;
  }
};

/**
 * Get token expiry time
 */
export const getTokenExpiry = (token: string): Date | null => {
  try {
    const decoded = decodeToken(token);
    if (!decoded || !(decoded as any).exp) return null;
    
    return new Date((decoded as any).exp * 1000);
  } catch {
    return null;
  }
};

/**
 * Extract token from Authorization header
 */
export const extractTokenFromHeader = (authHeader: string | undefined): string | null => {
  if (!authHeader) return null;
  
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.replace('Bearer ', '');
  }
  
  return authHeader;
};