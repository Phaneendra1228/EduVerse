import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import dbConnect from "@/lib/mongodb";
import { Announcement } from "@/models/Announcement";

import { User } from "@/models/User";
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return Response.json({ notifications: [] }, { status: 401 });
  try {
    await dbConnect();
    const settings = new URL(req.url).searchParams.get("view") === "settings";
    const user = await User.findOne({ email: session.user.email }).select(
      settings ? "alerts emailUpdates" : "readNotices alerts emailUpdates",
    );
    if (!user) return Response.json({ notifications: [] }, { status: 401 });
    if (settings) return Response.json(
      { alerts: user.alerts, emailUpdates: user.emailUpdates },
      { headers: { "Cache-Control": "private, no-store" } },
    );
    const news = await Announcement.find().sort({ date: -1 }).limit(20);
    return Response.json({
      alerts: user.alerts,
      emailUpdates: user.emailUpdates,
      notifications: news.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        timestamp: n.date,
        link: "/dashboard#notifications",
        type: "system",
        isRead: user.readNotices.includes(n.id),
      })),
    });
  } catch {
    return Response.json({ notifications: [] }, { status: 503 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const ids = (await req.json().catch(() => null))?.ids;
  if (
    !Array.isArray(ids) ||
    ids.length > 20 ||
    ids.some((id) => typeof id !== "string" || !/^[a-f0-9]{24}$/.test(id))
  )
    return Response.json({ error: "Invalid notices" }, { status: 400 });
  await dbConnect();
  const result = await User.updateOne(
    { email: session.user.email },
    { $addToSet: { readNotices: { $each: ids } } },
  );
  return Response.json(
    { saved: !!result.matchedCount },
    { status: result.matchedCount ? 200 : 404 },
  );
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return Response.json({}, { status: 401 });
  const { alerts, emailUpdates } = await req.json();
  if (typeof alerts !== "boolean" || typeof emailUpdates !== "boolean")
    return Response.json({}, { status: 400 });
  await dbConnect();
  const result = await User.updateOne(
    { email: session.user.email },
    { $set: { alerts, emailUpdates } },
  );
  return Response.json(
    { saved: !!result.matchedCount },
    { status: result.matchedCount ? 200 : 404 },
  );
}
