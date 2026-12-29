import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import connect from "@/lib/mongodb";
import { User } from "@/models/User";
import { Course } from "@/models/Course";

const Library =
  mongoose.models.Library ||
  mongoose.model(
    "Library",
    new mongoose.Schema({ _id: String, items: [String], note: String }),
  );
async function entry(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  const key = new URL(req.url).searchParams.get("key");
  if (
    !key ||
    !/^edu-(saved|week-[A-Za-z]{3} [A-Za-z]{3} \d{2} \d{4}|notes-[0-9]{1,2})$/.test(
      key,
    )
  )
    return null;
  await connect();
  const user = await User.findOne({ email: session.user.email }).select("_id");
  if (!user || String(user._id) !== (session.user as { id?: string }).id)
    return null;
  return { key, _id: user.id + ":" + key };
}
export async function GET(req: Request) {
  const e = await entry(req);
  if (!e) return Response.json({}, { status: 403 });
  const doc = await Library.findById(e._id);
  return Response.json(
    { items: doc?.items || [], note: doc?.note || "" },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function PUT(req: Request) {
  const e = await entry(req);
  if (!e) return Response.json({}, { status: 403 });
  const { note, value, add } = await req.json();
  const invalid = () =>
    Response.json({ error: "Invalid library entry" }, { status: 400 });
  if (e.key.startsWith("edu-notes-")) {
    if (typeof note !== "string" || note.length > 30000) return invalid();
    await Library.updateOne(
      { _id: e._id },
      { $set: { note } },
      { upsert: true },
    );
    return Response.json({ saved: true });
  }
  if (typeof value !== "string" || typeof add !== "boolean") return invalid();
  if (e.key === "edu-saved") {
    if (
      !/^[a-f0-9]{24}$/.test(value) ||
      (add && !(await Course.exists({ _id: value })))
    )
      return invalid();
  } else if (!/^(done|plan)[0-6]$/.test(value)) return invalid();
  const done = value.startsWith("done");
  const filter =
    done && add
      ? { _id: e._id, items: "plan" + value.slice(-1) }
      : { _id: e._id };
  const remove = value.startsWith("plan")
    ? [value, "done" + value.slice(-1)]
    : [value];
  const doc = await Library.findOneAndUpdate(
    filter,
    add
      ? { $addToSet: { items: value } }
      : { $pull: { items: { $in: remove } } },
    { new: true, upsert: add && !done },
  );
  if (!doc && done && add) return Response.json({}, { status: 409 });
  return Response.json({ items: doc?.items || [] });
}
