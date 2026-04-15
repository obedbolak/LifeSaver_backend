import type { Request, Response } from 'express';
import { AppError } from '../middleware/error.middleware';
import { User } from '../models/user.model';
import { generateUserToken } from '../utils/jwt.utils';
import { validateAge, validateEmail, validatePhoneNumber } from '../utils/validation.utils';

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      firstName,
      lastName,
      donorEmail,
      donorPassword,
      donorPhone,
      bloodType,
      dateOfBirth,
      gender,
      weight,
      donorAddress,
      donorLocation,
      isDonor,
      isRecipient,
    } = req.body;

    console.log('📝 Registration request:', { donorEmail, firstName, lastName });

    if (!validateEmail(donorEmail)) {
      throw new AppError('Invalid email address', 400);
    }

    if (!validatePhoneNumber(donorPhone)) {
      throw new AppError('Invalid phone number', 400);
    }

    if (dateOfBirth && !validateAge(new Date(dateOfBirth))) {
      throw new AppError('You must be between 18 and 65 years old', 400);
    }

    const existingUser = await User.findOne({ donorEmail });
    if (existingUser) {
      throw new AppError('Email already registered', 400);
    }

    const user = await User.create({
      donorEmail,
      donorPassword,
      firstName,
      lastName,
      donorPhone,
      bloodType,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      gender,
      weight,
      donorAddress: donorAddress || { city: '', state: '', country: 'Cameroon' },
      donorLocation: donorLocation || { type: 'Point', coordinates: [0, 0] },
      isDonor: isDonor ?? true,
      isRecipient: isRecipient ?? false,
    });

    const token = generateUserToken({
      userId: user._id.toString(),
      email: user.donorEmail,
      role: 'user',
    });

    console.log('✅ User registered:', { userId: user._id, email: user.donorEmail });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        name: `${user.firstName} ${user.lastName}`,
        email: user.donorEmail,
        phoneNumber: user.donorPhone,
        bloodType: user.bloodType,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        address: user.donorAddress,
        location: user.donorLocation,
        isDonor: user.isDonor,
        isRecipient: user.isRecipient,
        totalDonations: user.totalDonations || 0,
        lastDonationDate: user.lastDonationDate,
        isVerified: user.donorVerificationStatus || false,
        isAvailable: user.donorAccountStatus === 'active',
        role: 'user',
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ success: false, error: error.message });
    } else {
      res.status(500).json({ success: false, error: 'Registration failed' });
    }
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { donorEmail, donorPassword } = req.body;

    console.log('🔐 Login attempt:', donorEmail);

    if (!donorEmail || !donorPassword) {
      throw new AppError('Email and password are required', 400);
    }

    const user = await User.findOne({ donorEmail }).select('+donorPassword');
    
    if (!user) {
      console.log('❌ User not found:', donorEmail);
      throw new AppError('Invalid credentials', 401);
    }

    const isPasswordValid = await user.comparePassword(donorPassword);
    if (!isPasswordValid) {
      console.log('❌ Invalid password for:', donorEmail);
      throw new AppError('Invalid credentials', 401);
    }

    const token = generateUserToken({
      userId: user._id.toString(),
      email: user.donorEmail,
      role: 'user',
    });

    console.log('✅ Login successful:', { userId: user._id, email: user.donorEmail });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        name: `${user.firstName} ${user.lastName}`,
        email: user.donorEmail,
        phoneNumber: user.donorPhone,
        bloodType: user.bloodType,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        address: user.donorAddress,
        location: user.donorLocation,
        isDonor: user.isDonor,
        isRecipient: user.isRecipient,
        totalDonations: user.totalDonations || 0,
        lastDonationDate: user.lastDonationDate,
        isVerified: user.donorVerificationStatus || false,
        isAvailable: user.donorAccountStatus === 'active',
        role: 'user',
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ success: false, error: error.message });
    } else {
      res.status(500).json({ success: false, error: 'Login failed' });
    }
  }
};

export const getProfile = async (req: any, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }
    res.status(200).json({ 
      success: true, 
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.donorEmail,
        phoneNumber: user.donorPhone,
        bloodType: user.bloodType,
        role: 'user',
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch profile' });
  }
};

export const updateProfile = async (req: any, res: Response): Promise<void> => {
  try {
    const updates = req.body;
    delete updates.donorPassword;
    delete updates.donorEmail;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.donorEmail,
        phoneNumber: user.donorPhone,
        bloodType: user.bloodType,
        role: 'user',
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, error: 'Failed to update profile' });
  }
};

export const changePassword = async (req: any, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+donorPassword');
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      res.status(401).json({ success: false, error: 'Current password is incorrect' });
      return;
    }

    user.donorPassword = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ success: false, error: 'Failed to change password' });
  }
};

export const logout = async (req: any, res: Response): Promise<void> => {
  try {
    console.log('User logged out:', req.user?.email);
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ success: false, error: 'Failed to logout' });
  }
};