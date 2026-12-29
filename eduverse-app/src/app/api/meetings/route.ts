import { isAdmin } from "@/lib/admin";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import { User } from "@/models/User";
import { Meeting } from "@/models/Meeting";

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
      typeof body.title !== "string" ||
      !body.title.trim() ||
      !(Date.parse(body.date) > Date.now()) ||
      !URL.canParse(body.link) ||
      typeof body.link !== "string" ||
      !body.link.startsWith("https://")
    )
      return NextResponse.json(
        { error: "Use an HTTPS meeting link" },
        { status: 400 },
      );
    const meeting = await Meeting.create({
      title: body.title.trim(),
      date: body.date,
      link: body.link,
      category: [
        "Sessions",
        "Workshops",
        "Seminars",
        "Conferences",
        "Webinars",
        "Programs",
      ].includes(body.category)
        ? body.category
        : "Sessions",
    });
    return NextResponse.json(meeting, { status: 201 });
  } catch (error) {
    console.error("Failed to create meeting:", error);
    return NextResponse.json(
      { error: "Failed to create meeting" },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    await dbConnect();
    const session = await getServerSession(authOptions);
    const viewer = session?.user?.email
      ? await User.findOne({ email: session.user.email }).select("_id")
      : null;
    const meetings = await Meeting.find({ date: { $gte: new Date() } })
      .sort({ date: 1 })
      .select("title date link category registrations")
      .lean();
    return NextResponse.json(
      meetings.map(({ registrations = [], ...m }) => ({
        ...m,
        attendees: registrations.length,
        registered: registrations.some(
          (id: unknown) => String(id) === String(viewer?._id),
        ),
      })),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json([], {
      headers: { "X-Meetings-Status": "offline" },
    });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return Response.json({}, { status: 401 });
  const { id, register } = await req.json();
  if (
    typeof id !== "string" ||
    !/^[a-f0-9]{24}$/.test(id) ||
    typeof register !== "boolean"
  )
    return Response.json({}, { status: 400 });
  await dbConnect();
  const user = await User.findOne({ email: session.user.email }).select("_id");
  if (!user) return Response.json({}, { status: 401 });
  const meeting = await Meeting.findOneAndUpdate(
    { _id: id, date: { $gte: new Date() } },
    register
      ? { $addToSet: { registrations: user._id } }
      : { $pull: { registrations: user._id } },
    { new: true },
  );
  return meeting
    ? Response.json({
        registered: register,
        attendees: meeting.registrations.length,
      })
    : Response.json({}, { status: 404 });
}
