import { isAdmin } from "@/lib/admin";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { Announcement } from "@/models/Announcement";

export async function POST(req: Request) {
  if (!(await isAdmin()))
    return NextResponse.json(
      { error: "Administrator access required" },
      { status: 403 },
    );
  try {
    await dbConnect();
    const body = await req.json();
    if (
      [body.title, body.message].some((v) => typeof v !== "string" || !v.trim())
    )
      return Response.json(
        { error: "Title and message required" },
        { status: 400 },
      );
    const announcement = await Announcement.create({
      title: body.title.trim(),
      message: body.message.trim(),
    });
    return NextResponse.json(announcement, { status: 201 });
  } catch (error) {
    console.error("Failed to create announcement:", error);
    return NextResponse.json(
      { error: "Failed to create announcement" },
      { status: 500 },
    );
  }
}
