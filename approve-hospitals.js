import mongoose from 'mongoose';

async function approveHospitals() {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/lifesaver');
    console.log('Connected to MongoDB');

    const result = await mongoose.connection.db.collection('hospitals').updateMany(
      { approvalStatus: 'pending' },
      { $set: { approvalStatus: 'approved' } }
    );

    console.log(`Approved ${result.modifiedCount} hospitals`);

    const hospitals = await mongoose.connection.db.collection('hospitals').find({}).limit(3).toArray();
    console.log('Sample hospitals:', hospitals.map(h => ({ name: h.hospitalName, status: h.approvalStatus })));

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

approveHospitals();