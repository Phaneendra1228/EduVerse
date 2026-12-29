import mongoose from "mongoose";
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, required: true },
  amountPaise: { type: Number, required: true, min: 0 },
  paymentId: { type: String, unique: true, sparse: true },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ userId: 1, courseId: 1 }, { unique: true });
export const Enrollment =
  mongoose.models.Enrollment || mongoose.model("Enrollment", schema);
