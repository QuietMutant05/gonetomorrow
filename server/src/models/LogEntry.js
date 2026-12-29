import mongoose from 'mongoose';
import { HISTORY_KINDS } from '../constants.js';

// The history that proves what was done. Entries are only ever added, never changed.
// It keeps names as text, so it still makes sense after a person or a service is deleted.
const logEntrySchema = new mongoose.Schema(
  {
    account: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: HISTORY_KINDS, required: true },
    text: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const LogEntry = mongoose.model('LogEntry', logEntrySchema);
