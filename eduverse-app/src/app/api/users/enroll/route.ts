import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import connectDB from "@/lib/mongodb";
import { User } from "@/models/User";
import { Course } from "@/models/Course";
import { grantCourse } from "@/lib/enrollment";
import { checkout } from "@/lib/razorpay";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { courseId, action, payment } = await req.json();
    if (typeof courseId !== "string" || !/^[a-f0-9]{24}$/i.test(courseId)) {
      return NextResponse.json(
        { error: "Course ID is required" },
        { status: 400 },
      );
    }

    await connectDB();

    const course = await Course.findById(courseId).select("_id price");
    if (!course)
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    if (course.price !== 0 || action) {
      const buyer = await User.findOne({ email: session.user.email }).select(
        "enrolledCourses",
      );
      if (!buyer)
        return NextResponse.json(
          { error: "Account unavailable" },
          { status: 404 },
        );
      if (
        buyer.enrolledCourses?.some(
          (id: unknown) => String(id) === String(course._id),
        )
      )
        return NextResponse.json({ enrolled: true });
      const result = await checkout(
        String(course._id),
        String(buyer._id),
        course.price,
        action,
        payment,
      );
      if (result) return result;
    }
    const owner = await User.findOne({ email: session.user.email }).select(
      "_id",
    );
    if (!owner)
      return NextResponse.json(
        { error: "Account unavailable" },
        { status: 404 },
      );
    const base = Math.round(course.price * 100);
    const user = await grantCourse(
      owner._id,
      course._id,
      base + Math.round(base * 0.18),
      base ? payment.razorpay_payment_id : undefined,
    );
    if (!user)
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    return NextResponse.json(
      {
        message: "Successfully enrolled",
        enrolledCourses: user.enrolledCourses,
        courseProgress: user.courseProgress,
      },
      { status: 200 },
    );
  } catch (error: any) {
    console.error("Enrollment error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

      const certificates = new URL(req.url).searchParams.get("view") === "certificates";
      const user = await User.findOne({ email: session.user.email })
        .select("enrolledCourses courseProgress")
        .populate({ path: "enrolledCourses", select: certificates ? "title instructorName" : undefined });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        enrolledCourses: user.enrolledCourses,
        courseProgress: user.courseProgress || {},
      },
      { status: 200 },
    );
  } catch (error: any) {
    console.error("Fetch enrollment error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
