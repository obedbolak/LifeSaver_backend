import validator from 'validator';

export const validateEmail = (email: string): boolean => {
  return validator.isEmail(email);
};

export const validatePhoneNumber = (phone: string): boolean => {
  return validator.isMobilePhone(phone, 'any');
};

export const validateBloodType = (bloodType: string): boolean => {
  const validTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  return validTypes.includes(bloodType);
};

export const validateAge = (dateOfBirth: Date): boolean => {
  const age = new Date().getFullYear() - new Date(dateOfBirth).getFullYear();
  return age >= 18 && age <= 65;
};

export const canDonateBlood = (lastDonationDate?: Date): boolean => {
  if (!lastDonationDate) return true;

  const daysSinceLastDonation = Math.floor(
    (Date.now() - new Date(lastDonationDate).getTime()) / (1000 * 60 * 60 * 24)
  );

  // For development/testing: reduced wait time to 1 day instead of 56 days
  // TODO: Change back to 56 days for production
  return daysSinceLastDonation >= 1;
};

export const getCompatibleBloodTypes = (recipientBloodType: string): string[] => {
  const compatibility: Record<string, string[]> = {
    'A+': ['A+', 'A-', 'O+', 'O-'],
    'A-': ['A-', 'O-'],
    'B+': ['B+', 'B-', 'O+', 'O-'],
    'B-': ['B-', 'O-'],
    'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    'AB-': ['A-', 'B-', 'AB-', 'O-'],
    'O+': ['O+', 'O-'],
    'O-': ['O-'],
  };
  
  return compatibility[recipientBloodType] || [];
};
