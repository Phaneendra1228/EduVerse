import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  sessionVersion?: number;
  resetHash?: string;
  resetExpires?: Date;
  password?: string;
  passwordHash?: string;
  image?: string;
  bio?: string;
  phone?: string;
  role: "student" | "mentor" | "admin";
  enrolledCourses: mongoose.Types.ObjectId[];
  courseProgress: Map<string, number>;
  resume?: Record<string, string>;
  alerts: boolean;
  emailUpdates: boolean;
  readNotices: string[];
  studioTasks: string[];
  attempts: { courseId: string; score: number; date: Date }[];
  createdAt: Date;
}

const UserSchema: Schema<IUser> = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  sessionVersion: { type: Number, default: 0 },
  resetHash: { type: String, select: false },
  resetExpires: { type: Date, select: false },
  password: { type: String, select: false },
  passwordHash: { type: String, select: false },
  image: { type: String },
  bio: { type: String, default: "" },
  phone: { type: String, default: "" },
  role: {
    type: String,
    enum: ["student", "mentor", "admin"],
    default: "student",
  },
  enrolledCourses: [{ type: Schema.Types.ObjectId, ref: "Course" }],
  courseProgress: { type: Map, of: Number, default: {} },
  resume: { type: Object, select: false },
  alerts: { type: Boolean, default: true },
  emailUpdates: { type: Boolean, default: false },
  readNotices: [String],
  studioTasks: [String],
  attempts: [{ courseId: String, score: Number, date: Date }],
  createdAt: { type: Date, default: Date.now },
});

// Prevent model recompilation error in Next.js
export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
