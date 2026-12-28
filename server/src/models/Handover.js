import mongoose from 'mongoose';
import { HANDOVER_STEPS } from '../constants.js';

const { ObjectId } = mongoose.Schema.Types;

// One person learning to run one service. They count as an owner only after the last step.
const handoverSchema = new mongoose.Schema(
  {
    account: { type: ObjectId, ref: 'User', required: true, index: true },
    service: { type: ObjectId, ref: 'Service', required: true },
    person: { type: ObjectId, ref: 'Person', required: true },
    // One date for each step in HANDOVER_STEPS, and null while it isn't done.
    stepsDoneAt: { type: [Date], default: () => HANDOVER_STEPS.map(() => null) },
  },
  { timestamps: true },
);

export const Handover = mongoose.model('Handover', handoverSchema);
