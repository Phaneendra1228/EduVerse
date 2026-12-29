import mongoose from "mongoose";
import { createHash } from "node:crypto";
import connect from "./mongodb";
const Counter =
  mongoose.models.RequestCounter ||
  mongoose.model(
    "RequestCounter",
    new mongoose.Schema({
      _id: String,
      count: Number,
      expires: { type: Date, expires: 0 },
    }),
  );
export function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export async function allowed(key: string, limit: number, seconds: number) {
  await connect();
  const bucket = Math.floor(Date.now() / (seconds * 1000));
  const row = await Counter.findOneAndUpdate(
    { _id: digest(key + ":" + bucket) },
    {
      $inc: { count: 1 },
      $setOnInsert: { expires: new Date((bucket + 2) * seconds * 1000) },
    },
    { upsert: true, new: true },
  );
  return row.count <= limit;
}
