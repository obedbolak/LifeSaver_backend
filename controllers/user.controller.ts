import type { Response } from "express";
import type { AuthRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { User } from "../models/user.model";
import { getCompatibleBloodTypes } from "../utils/validation.utils";

export const updateProfile = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user._id;
    const updates = req.body;

    // Prevent updating sensitive fields
    delete updates.email;
    delete updates.password;
    delete updates.role;

    const user = await User.findByIdAndUpdate(userId, updates, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    res.status(200).json({ message: "Profile updated successfully", user });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Failed to update profile" });
    }
  }
};

export const getNearbyDonors = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { bloodType, latitude, longitude, maxDistance = 50000 } = req.query;

    if (!bloodType || !latitude || !longitude) {
      throw new AppError("Blood type and location are required", 400);
    }

    const compatibleTypes = getCompatibleBloodTypes(bloodType as string);

    const donors = await User.find({
      bloodType: { $in: compatibleTypes },
      isDonor: true,
      isAvailable: true,
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [
              parseFloat(longitude as string),
              parseFloat(latitude as string),
            ],
          },
          $maxDistance: parseInt(maxDistance as string),
        },
      },
    })
      .select(
        "firstName lastName bloodType location phoneNumber totalDonations",
      )
      .limit(50);

    res.status(200).json({ donors, count: donors.length });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Failed to fetch donors" });
    }
  }
};

export const updateAvailability = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { isAvailable } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { isAvailable },
      { new: true },
    );

    res
      .status(200)
      .json({
        message: "Availability updated",
        isAvailable: user?.isAvailable,
      });
  } catch (error) {
    res.status(500).json({ error: "Failed to update availability" });
  }
};

export const getUserStats = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      throw new AppError("User not found", 404);
    }

    const stats = {
      totalDonations: user.totalDonations,
      lastDonationDate: user.lastDonationDate,
      bloodType: user.bloodType,
      isAvailable: user.isAvailable,
      memberSince: user.createdAt,
    };

    res.status(200).json({ stats });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  }
};

// Admin endpoints to view all users (for development/testing)
export const getAllUsers = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    // Optional: Check if user is admin
    // if (req.user.role !== 'admin') {
    //   throw new AppError('Unauthorized', 403);
    // }

    const users = await User.find().select("-password");

    res.status(200).json({
      message: "All users retrieved successfully",
      totalUsers: users.length,
      users,
    });
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  }
};

export const getUsersStats = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const totalUsers = await User.countDocuments();
    const activeDonors = await User.countDocuments({
      isDonor: true,
      isAvailable: true,
    });
    const availableDonors = await User.countDocuments({ isAvailable: true });
    const totalDonationsCount = await User.aggregate([
      { $group: { _id: null, totalDonations: { $sum: "$totalDonations" } } },
    ]);

    res.status(200).json({
      message: "Database statistics",
      statistics: {
        totalUsers,
        activeDonors,
        availableDonors,
        totalDonationsInSystem: totalDonationsCount[0]?.totalDonations || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch database statistics" });
  }
};
