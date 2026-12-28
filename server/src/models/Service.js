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
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Service = mongoose.model('Service', serviceSchema);
