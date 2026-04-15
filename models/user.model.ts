import bcrypt from "bcryptjs";
import mongoose, { Document, Schema } from "mongoose";

export interface IUser extends Document {
  // Authentication
  donorEmail: string;
  donorPassword: string;
  donorPhone: string;

  // Personal Information
  firstName: string;
  lastName: string;
  dateOfBirth?: Date;
  gender?: "male" | "female" | "other";
  weight?: number;

  // Blood & Health Information
  bloodType: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  isDonor: boolean;
  isRecipient: boolean;
  isAvailable: boolean; // ✅ Added

  // Location & Address
  donorAddress: {
    street?: string;
    city: string;
    state: string;
    zipCode?: string;
    country: string;
  };
  donorLocation: {
    type: "Point";
    coordinates: [number, number];
  };

  // Donation History
  lastDonationDate?: Date;
  totalDonations: number;

  // Medical Information
  medicalHistory?: {
    conditions?: string[];
    medications?: string[];
    allergies?: string[];
  };
  emergencyContact?: {
    name: string;
    relationship: string;
    phoneNumber: string;
  };

  // Notifications & Preferences
  notificationPreferences: {
    email: boolean;
    push: boolean;
    sms: boolean;
  };
  expoPushToken?: string;

  // Account Status
  donorVerificationStatus: boolean;
  donorAccountStatus: "active" | "inactive" | "suspended";

  // Role for authorization
  role: string;

  // Timestamps
  createdAt: Date;
  updatedAt: Date;

  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    // Authentication & Account
    donorEmail: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    donorPassword: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters long"],
      select: false,
    },
    donorPhone: {
      type: String,
      required: [true, "Phone number is required"],
    },

    // Personal Information
    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
    },
    dateOfBirth: {
      type: Date,
      required: false,
    },
    gender: {
      type: String,
      required: false,
      enum: ["male", "female", "other"],
    },
    weight: {
      type: Number,
      min: [50, "Weight must be at least 50 kg"],
    },

    // Blood & Health Information
    bloodType: {
      type: String,
      required: [true, "Blood type is required"],
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },
    isDonor: {
      // ✅ Only defined once
      type: Boolean,
      default: true,
    },
    isRecipient: {
      type: Boolean,
      default: false,
    },
    isAvailable: {
      // ✅ Only defined once
      type: Boolean,
      default: true,
    },

    // Location & Address
    donorAddress: {
      street: String,
      city: { type: String, required: false, default: "" },
      state: { type: String, required: false, default: "" },
      zipCode: String,
      country: { type: String, required: false, default: "Cameroon" },
    },
    donorLocation: {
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

    // Donation History
    lastDonationDate: Date,
    totalDonations: {
      type: Number,
      default: 0,
    },

    // Medical Information
    medicalHistory: {
      conditions: [String],
      medications: [String],
      allergies: [String],
    },
    emergencyContact: {
      name: String,
      relationship: String,
      phoneNumber: String,
    },

    // Notifications & Preferences
    notificationPreferences: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
    },
    expoPushToken: String,

    // Account Status
    donorVerificationStatus: {
      type: Boolean,
      default: false,
    },
    donorAccountStatus: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "active",
    },

    // Role for authorization
    role: {
      type: String,
      enum: ["user", "donor", "recipient", "admin"],
      default: "user",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret: Partial<IUser>) => {
        delete ret.donorPassword;
        delete ret._id;
        return ret;
      },
    },
  },
);

// Add indexes for efficient queries
userSchema.index({ donorLocation: "2dsphere" });
userSchema.index({ bloodType: 1, donorAccountStatus: 1 });
userSchema.index({ totalDonations: -1 });

// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("donorPassword")) return;

  try {
    const salt = await bcrypt.genSalt(12);
    this.donorPassword = await bcrypt.hash(this.donorPassword, salt);
  } catch (error: any) {
    throw error;
  }
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (
  candidatePassword: string,
): Promise<boolean> {
  try {
    return await bcrypt.compare(candidatePassword, this.donorPassword);
  } catch (error) {
    throw new Error("Password comparison failed");
  }
};

export const User = mongoose.model<IUser>("User", userSchema);
