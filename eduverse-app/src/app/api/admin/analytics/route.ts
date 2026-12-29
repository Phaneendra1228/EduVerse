import { isAdmin } from "@/lib/admin";
import { User } from "@/models/User";
import { Course } from "@/models/Course";
import { Enrollment } from "@/models/Enrollment";
import { Meeting } from "@/models/Meeting";
import { Announcement } from "@/models/Announcement";

export async function GET(req: Request) {
  try {
    if (!(await isAdmin()))
      return Response.json(
        { error: "Administrator access required" },
        { status: 403 },
      );
    const view = new URL(req.url).searchParams.get("view");
    const overview = view === "overview";
    const charts = view === "charts";
    const now = new Date();
    const months = Array.from(
      { length: 12 },
      (_, i) =>
        new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1)),
    );
    const [
      totalStudents,
      courseCount,
      courses,
      counts,
      receipts,
      history,
      recent,
      meetings,
      news,
    ] = await Promise.all([
      User.countDocuments({ role: "student" }),
      overview ? Course.countDocuments() : null,
      overview ? [] : Course.find().select("title tag").lean(),
      overview ? [] : User.aggregate([
        { $unwind: "$enrolledCourses" },
        { $group: { _id: "$enrolledCourses", students: { $sum: 1 } } },
      ]),
      overview ? [] : Enrollment.aggregate([
        { $group: { _id: "$courseId", amount: { $sum: "$amountPaise" } } },
      ]),
      Enrollment.aggregate([
        { $match: { createdAt: { $gte: months[overview ? 11 : 0], $lte: now } } },
        {
          $group: {
            _id: { $dateToString: { date: "$createdAt", format: "%Y-%m" } },
            amount: { $sum: "$amountPaise" },
            enrollments: { $sum: 1 },
          },
        },
      ]),
      charts ? [] : Enrollment.aggregate([
        { $sort: { createdAt: -1 } },
        { $limit: 6 },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        {
          $lookup: {
            from: "courses",
            localField: "courseId",
            foreignField: "_id",
            as: "course",
          },
        },
        {
          $project: {
            createdAt: 1,
            name: { $arrayElemAt: ["$user.name", 0] },
            title: { $arrayElemAt: ["$course.title", 0] },
            amountPaise: 1,
          },
        },
      ]),
      charts ? [] : Meeting.find({ date: { $gte: now } })
        .sort({ date: 1 })
        .select("title date link")
        .lean(),
      charts ? [] : Announcement.find()
        .sort({ date: -1 })
        .select("title date message")
        .limit(5)
        .lean(),
    ]);
    const monthlyRevenue = (overview ? months.slice(-1) : months).map((date) => {
      const row = history.find((v) => v._id === date.toISOString().slice(0, 7));
      return {
        month: date.toLocaleDateString("en-US", {
          month: "short",
          year: "2-digit",
          timeZone: "UTC",
        }),
        revenue: (row?.amount ?? 0) / 100,
        enrollments: row?.enrollments ?? 0,
      };
    });
    if (overview) return Response.json({
      kpis: { totalStudents, totalCourses: courseCount, upcoming: meetings.length },
      monthlyRevenue, recent, meetings, news,
    }, { headers: { "Cache-Control": "private, no-store" } });
    const studentsByCourse = new Map(counts.map(r => [String(r._id), r.students]));
    const revenueByCourse = new Map(receipts.map(r => [String(r._id), r.amount]));
    const tags = new Map<string, number>();
    const ranked = courses
      .map((c) => {
        tags.set(c.tag, (tags.get(c.tag) || 0) + 1);
        return {
          name: c.title,
          students: studentsByCourse.get(String(c._id)) ?? 0,
          revenue: (revenueByCourse.get(String(c._id)) ?? 0) / 100,
          category: c.tag,
        };
      })
      .sort(
        (a, b) =>
          b.students - a.students ||
          b.revenue - a.revenue ||
          a.name.localeCompare(b.name),
      );
    const kpis = {
      totalRevenue: receipts.reduce((n, r) => n + r.amount, 0) / 100,
      totalStudents,
      totalCourses: courses.length,
      totalEnrollments: ranked.reduce((n, r) => n + r.students, 0),
      ...(charts ? {} : { upcoming: meetings.length }),
    };
    return Response.json(
      {
        monthlyRevenue,
        kpis,
        topCourses: ranked.slice(0, 5),
        categoryBreakdown: Array.from(tags, ([name, value]) => ({
          name,
          value,
        })),
        ...(charts ? {} : { recent, meetings, news }),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json({ error: "Analytics unavailable" }, { status: 503 });
  }
}
