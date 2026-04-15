const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
async function connectDB() {
  try {
    await mongoose.connect('mongodb://localhost:27017/lifesaver', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}

// Hospital schema (simplified for this script)
const hospitalSchema = new mongoose.Schema({
  email: String,
  password: String,
  hospitalName: String,
  // ... other fields
});

// Remove the pre-save hook for this script
hospitalSchema.pre('save', function() { return; });

const Hospital = mongoose.model('Hospital', hospitalSchema);

async function hashExistingPasswords() {
  try {
    console.log('Finding hospitals with plain text passwords...');

    // Find all hospitals
    const hospitals = await Hospital.find({}).select('+password');

    console.log(`Found ${hospitals.length} hospitals`);

    let updatedCount = 0;

    for (const hospital of hospitals) {
      // Check if password is already hashed (bcrypt hashes start with $2a$, $2b$, or $2y$)
      if (hospital.password && !hospital.password.startsWith('$2')) {
        console.log(`Hashing password for ${hospital.email}`);

        // Hash the password
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(hospital.password, salt);

        // Update the hospital
        await Hospital.updateOne(
          { _id: hospital._id },
          { $set: { password: hashedPassword } }
        );

        updatedCount++;
      }
    }

    console.log(`Updated ${updatedCount} hospital passwords`);

  } catch (error) {
    console.error('Error hashing passwords:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run the script
connectDB().then(() => {
  hashExistingPasswords();
});