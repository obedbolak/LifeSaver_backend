export type BloodType = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type Gender = 'male' | 'female' | 'other';

export type UrgencyLevel = 'low' | 'medium' | 'high' | 'critical';

export type DonationStatus = 'scheduled' | 'completed' | 'cancelled';

export type RequestStatus = 'open' | 'in-progress' | 'fulfilled' | 'cancelled' | 'expired';

export type NotificationType = 'request' | 'donation' | 'reminder' | 'system' | 'response';

export type UserRole = 'user' | 'admin';

export interface Location {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

export interface Address {
  street?: string;
  city: string;
  state: string;
  zipCode?: string;
  country: string;
}

export interface MedicalHistory {
  conditions?: string[];
  medications?: string[];
  allergies?: string[];
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phoneNumber: string;
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  sms: boolean;
}
