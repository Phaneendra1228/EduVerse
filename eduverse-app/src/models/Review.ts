import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    userId: mongoose.Schema.Types.ObjectId,
    courseId: mongoose.Schema.Types.ObjectId,
    rating: { type: Number, min: 1, max: 5 },
    message: String,
    name: String,
  },
  { timestamps: true },
);
schema.index({ courseId: 1, userId: 1 }, { unique: true });
export const Review =
  mongoose.models.Review || mongoose.model("Review", schema);
