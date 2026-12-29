import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import connect from "@/lib/mongodb";
import { Discussion } from "@/models/Discussion";
import { User } from "@/models/User";
const error = (status: number) =>
  Response.json(
    { error: status === 401 ? "Sign in required" : "Discussion unavailable" },
    { status },
  );
async function viewer() {
  const s = await getServerSession(authOptions);
  await connect();
  return s?.user?.email
    ? User.findOne({ email: s.user.email }).select("name")
    : null;
}
export async function GET() {
  try {
    const user = await viewer();
    const rows = await Discussion.find().sort({ createdAt: -1 }).lean();
    return Response.json(
      rows.map(({ voters = [], ...d }) => ({
        ...d,
        voted: !!user && voters.includes(String(user._id)),
      })),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return error(503);
  }
}
export async function POST(req: Request) {
  try {
    const user = await viewer();
    if (!user) return error(401);
    const { title, preview, tags = [] } = await req.json();
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 200 ||
      typeof preview !== "string" ||
      !preview.trim() ||
      preview.length > 5000 ||
      !Array.isArray(tags) ||
      tags.length > 12 ||
      tags.some((t) => typeof t !== "string" || t.length > 60)
    )
      return error(400);
    const post = await Discussion.create({
      title: title.trim(),
      preview: preview.trim(),
      tags: [...new Set(tags)],
      author: user.name,
      avatar: user.name.charAt(0).toUpperCase(),
    });
    return Response.json({ _id: post.id }, { status: 201 });
  } catch {
    return error(503);
  }
}
export async function PUT(req: Request) {
  try {
    const user = await viewer();
    if (!user) return error(401);
    const { _id, action, content } = await req.json();
    if (typeof _id !== "string" || !/^[a-f0-9]{24}$/.test(_id))
      return error(400);
    if (action === "reply") {
      if (
        typeof content !== "string" ||
        !content.trim() ||
        content.length > 2000
      )
        return error(400);
      const r = await Discussion.updateOne(
        { _id },
        {
          $push: {
            replies: {
              author: user.name,
              content: content.trim(),
              date: new Date(),
            },
          },
          $inc: { comments: 1 },
        },
      );
      return r.matchedCount ? Response.json({ saved: true }) : error(404);
    }
    if (action !== "upvote" && action !== "unvote") return error(400);
    const add = action === "upvote";
    await Discussion.updateOne(
      { _id, voters: add ? { $ne: String(user._id) } : String(user._id) },
      add
        ? { $addToSet: { voters: String(user._id) }, $inc: { likes: 1 } }
        : { $pull: { voters: String(user._id) }, $inc: { likes: -1 } },
    );
    const row = await Discussion.findById(_id).select("likes voters");
    return row
      ? Response.json({ likes: row.likes, voted: row.voters.includes(String(user._id)) })
      : error(404);
  } catch {
    return error(503);
  }
}
