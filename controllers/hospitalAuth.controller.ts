import type { Request, Response } from "express";
import { AppError } from "../middleware/error.middleware";
import { Hospital } from "../models/hospital.model";
import { generateHospitalToken } from "../utils/jwt.utils";

export const hospitalRegister = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const {
      hospitalName,
      email,
      password,
      phoneNumber,
      address,
      location,
      licenseNumber,
    } = req.body;

    console.log("🏥 Hospital registration attempt:", email);
    console.log("📦 Received data:", {
      hospitalName,
      email,
      phoneNumber,
      hasPassword: !!password,
    });

    // Validation
    if (!hospitalName) {
      throw new AppError("Hospital name is required", 400);
    }
    if (!email) {
      throw new AppError("Email is required", 400);
    }
    if (!password) {
      throw new AppError("Password is required", 400);
    }

    // Check if hospital exists
    const existingHospital = await Hospital.findOne({ email });
    if (existingHospital) {
      throw new AppError("Email already registered", 400);
    }

    // Create hospital
    const hospital = await Hospital.create({
      hospitalName,
      email: email.toLowerCase().trim(),
      password,
      phoneNumber: phoneNumber || "",
      address: {
        street: address?.street || "",
        city: address?.city || "Yaounde",
        state: address?.state || "Centre",
        zipCode: address?.zipCode || "",
        country: address?.country || "Cameroon",
      },
      location: location || { type: "Point", coordinates: [0, 0] },
      licenseNumber: licenseNumber || "PENDING",
      approvalStatus: "approved",
    });

    // Generate token
    const token = generateHospitalToken({
      hospitalId: hospital._id.toString(),
      email: hospital.email,
      role: "hospital",
    });

    console.log("✅ Hospital registered:", {
      hospitalId: hospital._id,
      email: hospital.email,
      name: hospital.hospitalName,
    });

    res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      hospital: {
        id: hospital._id,
        hospitalId: hospital._id,
        hospitalName: hospital.hospitalName,
        name: hospital.hospitalName,
        email: hospital.email,
        phoneNumber: hospital.phoneNumber,
        address: hospital.address,
        location: hospital.location,
        approvalStatus: hospital.approvalStatus,
        status: hospital.approvalStatus,
        isVerified: hospital.isVerified,
        role: "hospital",
      },
    });
  } catch (error) {
    console.error("❌ Hospital registration error:", error);
    if (error instanceof AppError) {
      res
        .status(error.statusCode)
        .json({ success: false, error: error.message });
    } else if (error === "ValidationError") {
      res.status(400).json({ success: false, error: error });
    } else {
      res.status(500).json({ success: false, error: "Registration failed" });
    }
  }
};

export const hospitalLogin = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email, password } = req.body;

    console.log("🏥 Hospital login attempt:", email);

    if (!email || !password) {
      throw new AppError("Email and password are required", 400);
    }

    const hospital = await Hospital.findOne({ email }).select("+password");

    if (!hospital) {
      console.log("❌ Hospital not found:", email);
      throw new AppError("Invalid credentials", 401);
    }

    console.log("✅ Hospital found:", {
      id: hospital._id,
      email: hospital.email,
      hasPassword: !!hospital.password,
      approvalStatus: hospital.approvalStatus,
    });

    if (!hospital.password) {
      console.error("❌ Hospital has no password set");
      throw new AppError(
        "Account setup incomplete. Please contact support.",
        500,
      );
    }

    const isPasswordValid = await hospital.comparePassword(password);
    if (!isPasswordValid) {
      console.log("❌ Invalid password for hospital:", email);
      throw new AppError("Invalid credentials", 401);
    }

    if (hospital.approvalStatus !== "approved") {
      console.log("❌ Hospital not approved:", hospital.approvalStatus);
      throw new AppError(
        `Your hospital account is ${hospital.approvalStatus}. Please wait for approval.`,
        403,
      );
    }

    const token = generateHospitalToken({
      hospitalId: hospital._id.toString(),
      email: hospital.email,
      role: "hospital",
    });

    console.log("✅ Hospital login successful:", {
      hospitalId: hospital._id,
      email: hospital.email,
      name: hospital.hospitalName,
    });

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      hospital: {
        id: hospital._id,
        hospitalId: hospital._id,
        hospitalName: hospital.hospitalName,
        name: hospital.hospitalName,
        email: hospital.email,
        phoneNumber: hospital.phoneNumber,
        address: hospital.address,
        location: hospital.location,
        approvalStatus: hospital.approvalStatus,
        status: hospital.approvalStatus,
        isVerified: hospital.isVerified,
        role: "hospital",
      },
    });
  } catch (error) {
    console.error("❌ Hospital login error:", error);
    if (error instanceof AppError) {
      res
        .status(error.statusCode)
        .json({ success: false, error: error.message });
    } else {
      res.status(500).json({ success: false, error: "Login failed" });
    }
  }
};

export const getHospitalProfile = async (
  req: any,
  res: Response,
): Promise<void> => {
  try {
    const hospital = await Hospital.findById(req.user._id);
    if (!hospital) {
      res.status(404).json({ success: false, error: "Hospital not found" });
      return;
    }
    res.status(200).json({ success: true, hospital });
  } catch (error) {
    console.error("Get hospital profile error:", error);
    res.status(500).json({ success: false, error: "Failed to fetch profile" });
  }
};

export const updateHospitalProfile = async (
  req: any,
  res: Response,
): Promise<void> => {
  try {
    const updates = req.body;
    delete updates.password;
    delete updates.email;
    delete updates.approvalStatus;
    delete updates.role;

    const hospital = await Hospital.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!hospital) {
      res.status(404).json({ success: false, error: "Hospital not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      hospital,
    });
  } catch (error) {
    console.error("Update hospital profile error:", error);
    res.status(500).json({ success: false, error: "Failed to update profile" });
  }
};

export const changeHospitalPassword = async (
  req: any,
  res: Response,
): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    const hospital = await Hospital.findById(req.user._id).select("+password");
    if (!hospital) {
      res.status(404).json({ success: false, error: "Hospital not found" });
      return;
    }

    const isPasswordValid = await hospital.comparePassword(currentPassword);
    if (!isPasswordValid) {
      res
        .status(401)
        .json({ success: false, error: "Current password is incorrect" });
      return;
    }

    hospital.password = newPassword;
    await hospital.save();

    res
      .status(200)
      .json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    console.error("Change hospital password error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to change password" });
  }
};

export const hospitalLogout = async (
  req: any,
  res: Response,
): Promise<void> => {
  try {
    console.log("Hospital logged out:", req.user?.email);
    res.status(200).json({ success: true, message: "Logged out successfully" });
  } catch (error) {
    console.error("Hospital logout error:", error);
    res.status(500).json({ success: false, error: "Failed to logout" });
  }
};
