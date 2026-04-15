import type { Request, Response } from "express";
import { Hospital } from "../models/hospital.model";

export const getApprovedHospitals = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const hospitals = await Hospital.find({
      approvalStatus: "approved",
      isActive: true,
    })
      .select("hospitalName address location phoneNumber services")
      .sort({ hospitalName: 1 });

    res.status(200).json({
      hospitals: hospitals.map((hospital) => ({
        id: hospital._id,
        hospitalName: hospital.hospitalName,
        phoneNumber: hospital.phoneNumber,
        address: hospital.address,
        location: hospital.location,
        services: hospital.services,
      })),
      count: hospitals.length,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch hospitals" });
  }
};
