import mongoose from 'mongoose';

// Connect to MongoDB
async function connectDB() {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/lifesaver');
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('Connection error:', error);
    process.exit(1);
  }
}

// Hospital schema (simplified)
const hospitalSchema = new mongoose.Schema({
  email: String,
  password: String,
  hospitalName: String,
  phoneNumber: String,
  registrationNumber: String,
  hospitalType: String,
  establishedYear: Number,
  bedCount: Number,
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
  },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: [Number],
  },
  services: {
    hasBloodBank: Boolean,
    hasEmergency: Boolean,
    hasDonationCenter: Boolean,
    acceptsWalkIns: Boolean,
  },
  approvalStatus: { type: String, default: 'approved' },
  isActive: { type: Boolean, default: true },
  role: { type: String, default: 'hospital' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const Hospital = mongoose.model('Hospital', hospitalSchema);

async function addTestHospital() {
  try {
    const testHospital = {
      email: 'test' + Date.now() + '@hospital.com',
      password: 'password123',
      hospitalName: 'Test Hospital ' + Date.now(),
      phoneNumber: '123-456-7890',
      registrationNumber: 'TEST' + Date.now(),
      hospitalType: 'General Hospital',
      establishedYear: 2020,
      bedCount: 100,
      address: {
        street: '123 Test St',
        city: 'Test City',
        state: 'Test State',
        zipCode: '12345',
      },
      location: {
        type: 'Point',
        coordinates: [-74.006, 40.7128], // New York coordinates
      },
      services: {
        hasBloodBank: true,
        hasEmergency: true,
        hasDonationCenter: true,
        acceptsWalkIns: true,
      },
      approvalStatus: 'approved',
      isActive: true,
      role: 'hospital',
    };

    const hospital = new Hospital(testHospital);
    await hospital.save();
    console.log('Test hospital added:', hospital.hospitalName);

    // Count total hospitals
    const count = await Hospital.countDocuments({ approvalStatus: 'approved', isActive: true });
    console.log('Total approved hospitals:', count);

  } catch (error) {
    console.error('Error adding hospital:', error);
  } finally {
    await mongoose.connection.close();
  }
}

connectDB().then(() => addTestHospital());