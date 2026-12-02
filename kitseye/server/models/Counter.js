const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

/**
 * Generates an atomic sequential complaint identifier like KIT-2026-0001 or KIT-FAC-2026-0001.
 */
async function nextComplaintId(collegeCode, isFaculty = false) {
  const year = new Date().getFullYear();
  const prefix = isFaculty ? `${collegeCode.slice(0, 3).toUpperCase()}-FAC-${year}` : `${collegeCode.slice(0, 3).toUpperCase()}-${year}`;
  const counter = await Counter.findByIdAndUpdate(
    prefix,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  const padded = String(counter.seq).padStart(4, '0');
  return `${prefix}-${padded}`;
}

module.exports = { Counter, nextComplaintId };
