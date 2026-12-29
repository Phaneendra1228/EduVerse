import { generateQuestionsForCourse } from "@/lib/questions";
import { Course } from "@/models/Course";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import connectDB from "@/lib/mongodb";
import { User } from "@/models/User";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { courseId, answers } = await req.json();
    if (
      typeof courseId !== "string" ||
      !/^[a-f0-9]{24}$/i.test(courseId) ||
      !Array.isArray(answers)
    )
      return NextResponse.json({ error: "Invalid attempt" }, { status: 400 });
    await connectDB();
    const course = await Course.findById(courseId);
    if (!course)
      return NextResponse.json({ error: "Missing course" }, { status: 404 });
    const questions = generateQuestionsForCourse(course.tag, course.title);
    if (
      answers.length > questions.length ||
      answers.some((a) => !Number.isInteger(a) || a < 0 || a > 3)
    )
      return NextResponse.json({ error: "Invalid answers" }, { status: 400 });
    const score = questions.filter(
      (q, i) => q.correctAnswer === answers[i],
    ).length;
    const result =
      score / questions.length >= 0.6
        ? 100
        : answers.length === questions.length
          ? 50
          : 0;
    const user = await User.findOneAndUpdate(
      { email: session.user.email, enrolledCourses: courseId },
      {
        $push: {
          attempts: {
            $each: [
              {
                courseId,
                score: Math.round((100 * score) / questions.length),
                date: new Date(),
              },
            ],
            $slice: -50,
          },
        },
        $max: { ["courseProgress." + courseId]: result },
      },
      { new: true },
    );
    if (!user)
      return NextResponse.json(
        { error: "Enrollment required" },
        { status: 403 },
      );
    const newProgress = user.courseProgress.get(courseId);
    return NextResponse.json(
      {
        message: "Progress updated successfully",
        courseId,
        newProgress,
      },
      { status: 200 },
    );
  } catch (error: any) {
    console.error("Progress update error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
