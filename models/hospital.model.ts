import bcrypt from "bcryptjs";
import mongoose, { Document, Schema } from "mongoose";

export interface IHospital extends Document {
  hospitalName: string;
  services?: string[];
  isActive?: boolean; // also missing, used in getApprovedHospitals query
  email: string;
  password: string;
  phoneNumber: string;
  address: {
    street?: string;
    city: string;
    state: string;
    zipCode?: string;
    country: string;
  };
  location: {
    type: string;
    coordinates: [number, number];
  };
  licenseNumber?: string;
  registrationNumber?: string;
  approvalStatus: "pending" | "approved" | "rejected";
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const HospitalSchema = new Schema<IHospital>(
  {
    services: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    hospitalName: {
      type: String,
      required: [true, "Hospital name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    phoneNumber: {
      type: String,
      required: [true, "Phone number is required"],
    },
    address: {
      street: { type: String, default: "" },
      city: { type: String, required: [true, "City is required"] },
      state: { type: String, required: [true, "State is required"] },
      zipCode: { type: String, default: "" },
      country: { type: String, default: "Cameroon" },
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
    },
    licenseNumber: {
      type: String,
      default: "APPROVED",
    },
    registrationNumber: {
      type: String,
      unique: true,
      sparse: true,
      default: undefined,
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

// Index for geospatial queries
HospitalSchema.index({ location: "2dsphere" });

// FIXED: Use function() instead of arrow function, and handle properly
HospitalSchema.pre("save", async function () {
  const hospital = this as any;

  // Only hash the password if it has been modified (or is new)
  if (!hospital.isModified("password")) {
    return;
  }

  const hash = await bcrypt.hash(hospital.password, 10);
  hospital.password = hash;
});

// Compare password method
HospitalSchema.methods.comparePassword = async function (
  candidatePassword: string,
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Remove password from JSON output
HospitalSchema.set("toJSON", {
  transform: (doc, ret?: any) => {
    if (ret) {
      delete ret.password;
      delete ret.__v;
    }
    return ret;
  },
});

export const Hospital = mongoose.model<IHospital>("Hospital", HospitalSchema);
