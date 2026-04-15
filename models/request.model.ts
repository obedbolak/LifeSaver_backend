import mongoose, { Document, Schema } from 'mongoose';

export interface IRequest extends Document {
  hospitalId: mongoose.Types.ObjectId;
  hospital: {
    name: string;
    address: string;
    city: string;
    state: string;
    phoneNumber: string;
  };
  patientName: string;
  bloodType: string;
  unitsNeeded: number;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  neededBy: Date;
  reason: string;
  doctor?: string;
  room?: string;
  location: {
    type: string;
    coordinates: [number, number];
  };
  status: 'active' | 'fulfilled' | 'expired' | 'cancelled';
  fulfilledBy?: mongoose.Types.ObjectId;
  fulfilledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const RequestSchema = new Schema<IRequest>(
  {
    hospitalId: {
      type: Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
    },
    hospital: {
      name: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      phoneNumber: { type: String, required: true },
    },
    patientName: {
      type: String,
      required: true,
      trim: true,
    },
    bloodType: {
      type: String,
      required: true,
      enum: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'],
    },
    unitsNeeded: {
      type: Number,
      required: true,
      min: 1,
    },
    urgency: {
      type: String,
      required: true,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    neededBy: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    doctor: {
      type: String,
      trim: true,
    },
    room: {
      type: String,
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
    },
    status: {
      type: String,
      enum: ['active', 'fulfilled', 'expired', 'cancelled'],
      default: 'active',
    },
    fulfilledBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    fulfilledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

RequestSchema.index({ location: '2dsphere' });
RequestSchema.index({ status: 1, urgency: 1, createdAt: -1 });
RequestSchema.index({ hospitalId: 1, createdAt: -1 });

export const Request = mongoose.model<IRequest>('Request', RequestSchema);