import mongoose from 'mongoose';

export async function connectDb(uri) {
  // Give up after 5 seconds instead of the default 30, so a wrong address is obvious quickly.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
