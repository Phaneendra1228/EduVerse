import { User } from "@/models/User";
import { Enrollment } from "@/models/Enrollment";
import { Types } from "mongoose";
export async function grantCourse(
  userId: Types.ObjectId,
  courseId: Types.ObjectId,
  amountPaise: number,
  paymentId?: string,
) {
  return User.db.transaction(async (tx) => {
    const updated = await User.findOneAndUpdate(
      { _id: userId, enrolledCourses: { $ne: courseId } },
      {
        $addToSet: { enrolledCourses: courseId },
        $max: { ["courseProgress." + courseId]: 0 },
      },
      { new: true, session: tx },
    );
    if (!updated) return User.findById(userId).session(tx);
    await Enrollment.create([{ userId, courseId, amountPaise, paymentId }], {
      session: tx,
    });
    return updated;
  });
}
