import { isAdmin } from "@/lib/admin";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { Course } from "@/models/Course";

import { Review } from "@/models/Review";
import { User } from "@/models/User";
function fields(body: Record<string, unknown>) {
  const values: Record<string, unknown> = {};
  for (const key of [
    "title",
    "tag",
    "description",
    "instructorName",
    "instructorRole",
    "instructorInitials",
    "image",
  ]) {
    const v = body[key];
    if (typeof v !== "string" || !v.trim()) return null;
    values[key] = v.trim();
  }
  if (!/^(https:\/\/|\/(?!\/))/i.test(String(values.image))) return null;
  if (
    typeof body.price !== "number" ||
    !Number.isFinite(body.price) ||
    body.price < 0 ||
    Math.abs(body.price * 100 - Math.round(body.price * 100)) > 1e-6 ||
    typeof body.hours !== "number" ||
    !Number.isFinite(body.hours) ||
    body.hours <= 0
  )
    return null;
  return { ...values, price: body.price, hours: body.hours };
}
export async function GET() {
  try {
    await dbConnect();
    const [courses, counts, ratings] = await Promise.all([
      Course.find().sort({ createdAt: -1 }).lean(),
      User.aggregate([
        { $unwind: "$enrolledCourses" },
        { $group: { _id: "$enrolledCourses", students: { $sum: 1 } } },
      ]),
      Review.aggregate([
        {
          $group: {
            _id: "$courseId",
            rating: { $avg: "$rating" },
            reviews: { $sum: 1 },
          },
        },
      ]),
    ]);
    const stats = new Map(ratings.map((r) => [String(r._id), r]));
    const students = new Map(counts.map((c) => [String(c._id), c.students]));
    return NextResponse.json(
      courses.map((c) => {
        const r = stats.get(String(c._id));
        return {
          ...c,
          students: students.get(String(c._id)) || 0,
          rating: r ? Number(r.rating.toFixed(1)) : 0,
          reviews: r?.reviews || 0,
        };
      }),
    );
  } catch (error) {
    return NextResponse.json([], {
      headers: { "X-Catalog-Status": "offline", "Cache-Control": "no-store" },
    });
  }
}

export async function POST(req: Request) {
  if (!(await isAdmin()))
    return NextResponse.json(
      { error: "Administrator access required" },
      { status: 403 },
    );
  try {
    await dbConnect();
    const body = await req.json();
    const input = fields(body);
    if (!input)
      return Response.json(
        { error: "Check course fields, price, hours and image path." },
        { status: 400 },
      );
    const course = await Course.create(input);
    return NextResponse.json(course, { status: 201 });
  } catch (error) {
    console.error("Failed to create course:", error);
    return NextResponse.json(
      { error: "Failed to create course" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdmin()))
    return NextResponse.json(
      { error: "Administrator access required" },
      { status: 403 },
    );
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id || !/^[a-f\d]{24}$/i.test(id))
      return NextResponse.json(
        { error: "Course ID required" },
        { status: 400 },
      );
    if (await User.exists({ enrolledCourses: id }))
      return Response.json(
        { error: "This course has enrollments and cannot be deleted." },
        { status: 409 },
      );
    if (!(await Course.findByIdAndDelete(id)))
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete course" },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  if (!(await isAdmin()))
    return NextResponse.json(
      { error: "Administrator access required" },
      { status: 403 },
    );
  try {
    await dbConnect();
    const body = await req.json();
    const { _id } = body;
    const updateData = fields(body);
    if (!updateData || typeof _id !== "string" || !/^[a-f\d]{24}$/i.test(_id))
      return NextResponse.json(
        { error: "Course ID required" },
        { status: 400 },
      );
    const course = await Course.findByIdAndUpdate(_id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!course)
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    return NextResponse.json(course);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update course" },
      { status: 500 },
    );
  }
}
