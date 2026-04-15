import mongoose, { Document, Schema } from 'mongoose';

export interface IDonation extends Document {
  donor: mongoose.Types.ObjectId;
  recipient?: mongoose.Types.ObjectId;
  hospitalId?: mongoose.Types.ObjectId;
  bloodType: string;
  donationDate: Date;
  location: {
    name: string;
    address: string;
    city: string;
    state: string;
  };
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  units: number;
  notes?: string;
  certificateIssued: boolean;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const donationSchema = new Schema<IDonation>(
  {
    donor: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    hospitalId: {
      type: Schema.Types.ObjectId,
      ref: 'Hospital',
    },
    bloodType: {
      type: String,
      required: true,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    },
    donationDate: {
      type: Date,
      required: true,
    },
    location: {
      name: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
    },
    status: {
      type: String,
      enum: ['scheduled', 'confirmed', 'completed', 'cancelled'],
      default: 'scheduled',
    },
    units: {
      type: Number,
      required: true,
      default: 1,
    },
    notes: String,
    certificateIssued: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

donationSchema.index({ donor: 1, donationDate: -1 });
donationSchema.index({ hospitalId: 1, donationDate: -1 });
donationSchema.index({ status: 1, donationDate: 1 });

export const Donation = mongoose.model<IDonation>('Donation', donationSchema);
