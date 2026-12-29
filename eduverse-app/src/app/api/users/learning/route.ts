import { Course } from "@/models/Course";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import connect from "@/lib/mongodb";
import { User } from "@/models/User";
import { Meeting } from "@/models/Meeting";
import { Enrollment } from "@/models/Enrollment";
import { tracks } from "@/app/studio/tracks";

const schema = new mongoose.Schema({
  _id: String,
  userId: mongoose.Schema.Types.ObjectId,
  day: String,
  slots: [Number],
  last: Date,
  label: String,
});
schema.index({ userId: 1, day: -1 });
const StudyDay = mongoose.models.StudyDay || mongoose.model("StudyDay", schema);
async function account(view?: string | null) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  await connect();
  return User.findOne({ email: session.user.email }).select(
    view === "courses" ? "enrolledCourses courseProgress" :
    view === "studio" ? "attempts.date studioTasks" :
    view === "profile" ? "enrolledCourses courseProgress attempts.date studioTasks" :
    "enrolledCourses courseProgress attempts studioTasks",
  );
}
function calendar(req: Request) {
  const zone = new URL(req.url).searchParams.get("tz") || "UTC";
  const format = (timeZone: string) => new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  let formatter;
  try {
    formatter = format(zone);
  } catch {
    formatter = format("UTC");
  }
  return (date: Date) => formatter.format(date);
}
export async function GET(req: Request) {
  try {
    const view = new URL(req.url).searchParams.get("view");
    const u = await account(view);
    if (!u)
      return Response.json({ error: "Sign in required" }, { status: 401 });
    const dateKey = calendar(req);
    const full = !["courses", "studio", "profile"].includes(view || "");
    const [days, meetings, enrollments, courses] = await Promise.all([
      view === "courses" ? [] : StudyDay.aggregate([
        { $match: { userId: u._id } },
        { $sort: { day: -1 } },
        { $project: full ? { _id: 0, day: 1, last: 1, label: 1, seconds: {
          $multiply: [30, { $size: { $ifNull: ["$slots", []] } }]
        } } : { _id: 0, day: 1 } },
      ]),
      !full ? [] : Meeting.find({ date: { $gte: new Date() } })
        .select("title date link")
        .sort({ date: 1 })
        .lean(),
      !full ? [] : Enrollment.find({ userId: u._id })
        .select("courseId createdAt")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      view === "studio" ? [] : Course.find({_id:{$in:u.enrolledCourses}}).select("title tag hours").lean(),
    ]);

    const titles = new Map(courses.map((c) => [String(c._id), c.title]));
    const events = !full ? [] : [
      ...enrollments.map((e) => ({
        date: e.createdAt,
        label:
          "Enrolled · " + (titles.get(String(e.courseId)) || "Removed course"),
      })),
      ...u.attempts.map((a) => ({
        date: a.date,
        label:
          "Assessment · " +
          (titles.get(a.courseId) || "Removed course") +
          " · " +
          a.score +
          "%",
      })),
      ...days
        .filter((d) => d.last)
        .slice(0, 7)
        .map((d) => ({ date: d.last, label: d.label })),
    ].sort((a, b) => +b.date - +a.date);
    const active = new Set([
      ...days.map((d) => d.day),
      ...(u.attempts || []).map((a) => dateKey(a.date)),
    ]);
    const today = Date.parse(dateKey(new Date()) + "T00:00:00Z");
    const key = (offset: number) =>
      new Date(today - offset * 86400000).toISOString().slice(0, 10);
    let streak = 0;
    const start = active.has(key(0)) ? 0 : 1;
    while (active.has(key(start + streak))) streak++;
    const week = !full ? [] : Array.from({ length: 7 }, (_, i) => ({
      day: key(6 - i),
      seconds:
        days.find((d) => d.day === key(6 - i))?.seconds ?? 0,
    }));
    return Response.json(
      {
        courses,
        progress: u.courseProgress || {},
        meetings,
        events: events.slice(0, 8),
        week,
        streak,
        tasks: u.studioTasks || [],
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Learning records unavailable" },
      { status: 503 },
    );
  }
}
const tasks = new Set([
  "code",
  "quiz",
  ...tracks.flatMap((t, i) => [...t.slice(1, 5), "interview" + i]),
]);
export async function POST(req: Request) {
  try {
    const u = await account();
    if (!u)
      return Response.json({ error: "Sign in required" }, { status: 401 });
    const { task, remove, courseId, studio } = await req.json();
    const now = new Date(),
      day = calendar(req)(now);
    const base = { _id: String(u._id) + ":" + day, userId: u._id, day };
    if (task !== undefined) {
      if (!tasks.has(task))
        return Response.json({ error: "Unknown task" }, { status: 400 });
      await User.updateOne(
        { _id: u._id },
        remove
          ? { $pull: { studioTasks: task } }
          : { $addToSet: { studioTasks: task } },
      );
      if (!remove)
        await StudyDay.updateOne(
          base,
          {
            $set: {
              last: now,
              label:
                "Studio · " +
                (task.startsWith("interview") ? "Interview practice" : task),
            },
          },
          { upsert: true },
        );
    } else {
      if (
        studio !== true &&
        !u.enrolledCourses.some((id) => String(id) === courseId)
      )
        return Response.json({ error: "Enrollment required" }, { status: 403 });
      await StudyDay.updateOne(
        base,
        {
          $addToSet: { slots: Math.floor(now.getTime() / 30000) },
          $set: {
            last: now,
            label: studio
              ? "Studied in Study Studio"
              : "Studied course material",
          },
        },
        { upsert: true },
      );
    }
    return Response.json({ saved: true });
  } catch {
    return Response.json({ error: "Could not save activity" }, { status: 503 });
  }
}
