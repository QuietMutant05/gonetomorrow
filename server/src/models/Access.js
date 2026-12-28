import mongoose from 'mongoose';
import { ACCESS_LEVELS } from '../constants.js';

const { ObjectId } = mongoose.Schema.Types;

// One row for each system that a person can get into, such as "AWS production, Admin".
const accessSchema = new mongoose.Schema(
  {
    account: { type: ObjectId, ref: 'User', required: true, index: true },
    person: { type: ObjectId, ref: 'Person', required: true },
    system: { type: String, required: true, trim: true, maxlength: 60 },
    level: { type: String, enum: ACCESS_LEVELS, default: 'Read' },
  },
  { timestamps: true },
);

export const Access = mongoose.model('Access', accessSchema);
