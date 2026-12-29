import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectDB from "@/lib/mongodb";
import { Course } from "@/models/Course";
import { Question } from "@/models/Question";

// Fetch all questions for a specific course
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get("courseId");

    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required" },
        { status: 400 },
      );
    }

    await connectDB();

    // Fetch questions, sort by newest first
    const questions = await Question.find({ courseId })
      .select("-user.email -replies.user.email")
      .sort({ createdAt: -1 });

    return NextResponse.json({ questions }, { status: 200 });
  } catch (error) {
    console.error("Fetch QA error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

// Post a new question
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { courseId, title, content } = await req.json();

    if (
      typeof courseId !== "string" ||
      !/^[a-f0-9]{24}$/.test(courseId) ||
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 200 ||
      typeof content !== "string" ||
      !content.trim() ||
      content.length > 5000
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    await connectDB();

    if (!(await Course.exists({ _id: courseId })))
      return Response.json({}, { status: 404 });
    const newQuestion = await Question.create({
      courseId,
      user: {
        name: session.user.name || "Anonymous Student",
        email: session.user.email,
      },
      title,
      content,
      replies: [],
    });

    return NextResponse.json(
      { message: "Question posted successfully", question: newQuestion },
      { status: 201 },
    );
  } catch (error) {
    console.error("Post QA error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return Response.json({}, { status: 401 });
  const { _id, content } = await req.json();
  if (
    typeof _id !== "string" ||
    !/^[a-f0-9]{24}$/.test(_id) ||
    typeof content !== "string" ||
    !content.trim() ||
    content.length > 2000
  )
    return Response.json({}, { status: 400 });
  await connectDB();
  const r = await Question.updateOne(
    { _id },
    {
      $push: {
        replies: {
          user: {
            name: session.user.name || "Student",
            email: session.user.email,
          },
          content: content.trim(),
          createdAt: new Date(),
        },
      },
    },
  );
  return Response.json(
    { saved: !!r.matchedCount },
    { status: r.matchedCount ? 200 : 404 },
  );
}
