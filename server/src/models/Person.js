import mongoose from 'mongoose';

const personSchema = new mongoose.Schema(
  {
    // The account that added this person, like a foreign key in SQL.
    account: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    role: { type: String, trim: true, maxlength: 60, default: '' },
    // True for the made-up team that "Load the sample team" adds.
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Person = mongoose.model('Person', personSchema);
