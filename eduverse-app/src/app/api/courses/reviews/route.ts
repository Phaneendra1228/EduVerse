import connect from "@/lib/mongodb";
import { Review } from "@/models/Review";
import { User } from "@/models/User";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
const valid = (v: unknown) => typeof v === "string" && /^[a-f0-9]{24}$/.test(v);
export async function GET(req: Request) {
  const courseId = new URL(req.url).searchParams.get("id");
  if (!valid(courseId)) return Response.json({}, { status: 400 });
  await connect();
  return Response.json(
    await Review.find({ courseId })
      .select("name rating message updatedAt")
      .sort({ updatedAt: -1 })
      .lean(),
  );
}
export async function PUT(req: Request) {
  const s = await getServerSession(authOptions);
  if (!s?.user?.email) return Response.json({}, { status: 401 });
  const { courseId, rating, message } = await req.json();
  if (
    !valid(courseId) ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 2000
  )
    return Response.json({}, { status: 400 });
  await connect();
  const user = await User.findOne({
    email: s.user.email,
    enrolledCourses: courseId,
  }).select("name");
  if (!user) return Response.json({}, { status: 403 });
  await Review.updateOne(
    { userId: user._id, courseId },
    { $set: { rating, message: message.trim(), name: user.name } },
    { upsert: true },
  );
  return Response.json({ saved: true });
}
