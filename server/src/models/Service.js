import mongoose from 'mongoose';
import { IMPORTANCE_LEVELS } from '../constants.js';

const { ObjectId } = mongoose.Schema.Types;

const serviceSchema = new mongoose.Schema(
  {
    account: { type: ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    importance: { type: String, enum: IMPORTANCE_LEVELS, default: 'Medium' },
    // The people who can run this service on their own.
    owners: [{ type: ObjectId, ref: 'Person' }],
    // The services this one needs to work.
    dependsOn: [{ type: ObjectId, ref: 'Service' }],
    // How many days it can run with nobody looking after it. Used for holidays.
    safeDays: { type: Number, min: 0, max: 365, default: 0 },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Service = mongoose.model('Service', serviceSchema);
