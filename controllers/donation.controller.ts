import type { Response } from "express";
import mongoose from "mongoose";
import type { AuthRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { Donation } from "../models/donation.model";
import { Hospital } from "../models/hospital.model";
import { User } from "../models/user.model";

export const scheduleDonation = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { donationDate, location, recipient, notes, hospitalId } = req.body;
    const donorId = req.user._id;

    console.log("📤 Scheduling donation:", {
      donorId,
      hospitalId,
      donationDate,
      location,
    });

    const donor = await User.findById(donorId);
    if (!donor) {
      throw new AppError("Donor not found", 404);
    }

    // Validate hospital if provided
    if (hospitalId && mongoose.Types.ObjectId.isValid(hospitalId)) {
      const hospitalExists = await Hospital.findById(hospitalId);
      if (!hospitalExists) {
        throw new AppError("Hospital not found", 404);
      }
    }

    // REMOVED: canDonateBlood validation - allow immediate donations

    const donation = await Donation.create({
      donor: donorId,
      recipient,
      hospitalId: hospitalId || null,
      bloodType: donor.bloodType,
      donationDate: new Date(donationDate),
      location,
      notes,
      status: "scheduled",
    });

    console.log("✅ Donation scheduled successfully:", donation._id);

    res.status(201).json({
      success: true,
      message: "Donation scheduled successfully",
      donation,
    });
  } catch (error) {
    console.error("Schedule donation error:", error);
    if (error instanceof AppError) {
      res
        .status(error.statusCode)
        .json({ success: false, error: error.message });
    } else {
      res
        .status(500)
        .json({ success: false, error: "Failed to schedule donation" });
    }
  }
};

export const completeDonation = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { donationId } = req.params;

    const donation = await Donation.findById(donationId);
    if (!donation) {
      throw new AppError("Donation not found", 404);
    }

    if (donation.donor.toString() !== req.user._id.toString()) {
      throw new AppError("Unauthorized", 403);
    }

    if (donation.status === "completed") {
      throw new AppError("Donation already completed", 400);
    }

    donation.status = "completed";
    donation.completedAt = new Date();
    await donation.save();

    // Update donor stats
    await User.findByIdAndUpdate(donation.donor, {
      $inc: { totalDonations: 1 },
      lastDonationDate: new Date(),
    });

    console.log("✅ Donation completed:", donationId);

    res.status(200).json({
      success: true,
      message: "Donation completed successfully",
      donation,
    });
  } catch (error) {
    console.error("Complete donation error:", error);
    if (error instanceof AppError) {
      res
        .status(error.statusCode)
        .json({ success: false, error: error.message });
    } else {
      res
        .status(500)
        .json({ success: false, error: "Failed to complete donation" });
    }
  }
};

export const getDonationHistory = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const donations = await Donation.find({ donor: req.user._id })
      .populate("recipient", "firstName lastName")
      .populate("hospitalId", "hospitalName email phoneNumber address")
      .sort({ donationDate: -1 });

    console.log("📊 Donation history fetched:", {
      userId: req.user._id,
      count: donations.length,
    });

    res.status(200).json({
      success: true,
      donations,
      count: donations.length,
    });
  } catch (error) {
    console.error("Get donation history error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch donation history" });
  }
};

export const getHospitalAppointments = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const hospitalId = (req as any).user?.hospitalId;
    if (!hospitalId) {
      throw new AppError("Hospital ID not found in token", 401);
    }

    const { limit = 50, skip = 0 } = req.query;

    const donations = await Donation.find({ hospitalId })
      .populate("donor", "firstName lastName phoneNumber email bloodType")
      .sort({ donationDate: -1 })
      .skip(Number(skip))
      .limit(Number(limit));

    const total = await Donation.countDocuments({ hospitalId });

    console.log("📊 Hospital appointments fetched:", {
      hospitalId,
      count: donations.length,
      total,
    });

    res.status(200).json({
      success: true,
      donations,
      count: donations.length,
      total,
    });
  } catch (error) {
    console.error("Get hospital appointments error:", error);
    if (error instanceof AppError) {
      res
        .status(error.statusCode)
        .json({ success: false, error: error.message });
    } else {
      res
        .status(500)
        .json({
          success: false,
          error: "Failed to fetch hospital appointments",
        });
    }
  }
};

export const cancelDonation = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { donationId } = req.params;

    const donation = await Donation.findById(donationId);
    if (!donation) {
      throw new AppError("Donation not found", 404);
    }

    if (donation.donor.toString() !== req.user._id.toString()) {
      throw new AppError("Unauthorized", 403);
    }

    if (donation.status === "completed") {
      throw new AppError("Cannot cancel completed donation", 400);
    }

    donation.status = "cancelled";
    await donation.save();

    console.log("✅ Donation cancelled:", donationId);

    res.status(200).json({
      success: true,
      message: "Donation cancelled successfully",
      donation,
    });
  } catch (error) {
    console.error("Cancel donation error:", error);
    if (error instanceof AppError) {
      res
        .status(error.statusCode)
        .json({ success: false, error: error.message });
    } else {
      res
        .status(500)
        .json({ success: false, error: "Failed to cancel donation" });
    }
  }
};

export const updateHospitalDonationStatus = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { donationId } = req.params;
    const { status } = req.body;
    const hospitalId = (req as any).user?.hospitalId;

    if (!hospitalId) {
      throw new AppError("Hospital ID not found in token", 401);
    }

    if (
      !["scheduled", "confirmed", "completed", "cancelled"].includes(status)
    ) {
      throw new AppError("Invalid status", 400);
    }

    const donation = await Donation.findById(donationId);
    if (!donation) {
      throw new AppError("Donation not found", 404);
    }

    if (donation.hospitalId?.toString() !== hospitalId.toString()) {
      throw new AppError(
        "Unauthorized: Donation does not belong to this hospital",
        403,
      );
    }

    donation.status = status;

    if (status === "completed") {
      donation.completedAt = new Date();
      await User.findByIdAndUpdate(donation.donor, {
        $inc: { totalDonations: 1 },
        lastDonationDate: new Date(),
      });
    }

    await donation.save();

    console.log("✅ Donation status updated:", {
      donationId,
      status,
      hospitalId,
    });

    res.status(200).json({
      success: true,
      message: "Donation status updated successfully",
      donation,
    });
  } catch (error) {
    console.error("Update donation status error:", error);
    if (error instanceof AppError) {
      res
        .status(error.statusCode)
        .json({ success: false, error: error.message });
    } else {
      res
        .status(500)
        .json({ success: false, error: "Failed to update donation status" });
    }
  }
};
