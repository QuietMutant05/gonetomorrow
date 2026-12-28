import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // unique creates an index, so MongoDB itself refuses a second account with the same email.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Never the password itself. select: false keeps the hash out of normal queries.
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);
