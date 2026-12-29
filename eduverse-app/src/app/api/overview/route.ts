import connect from "@/lib/mongodb";
import { Course } from "@/models/Course";
import { User } from "@/models/User";
export async function GET() {
  try {
    await connect();
    const [students, courses, names, graduates] = await Promise.all([
      User.countDocuments({ role: "student" }),
      Course.countDocuments(),
      Course.distinct("instructorName"),
      User.aggregate([
        { $match: { role: "student" } },
        {
          $project: {
            scores: { $objectToArray: { $ifNull: ["$courseProgress", {}] } },
          },
        },
        { $match: { "scores.v": 100 } },
        { $count: "total" },
      ]),
    ]);
    return Response.json({
      students,
      courses,
      instructors: names.length,
      graduates: graduates[0]?.total || 0,
    });
  } catch {
    return Response.json({ error: "Statistics unavailable" }, { status: 503 });
  }
}
