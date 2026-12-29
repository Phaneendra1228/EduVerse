import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import connect from "@/lib/mongodb";
import { User } from "@/models/User";
import { isAdmin } from "@/lib/admin";

const Ticket =
  mongoose.models.Ticket ||
  mongoose.model(
    "Ticket",
    new mongoose.Schema(
      {
        owner: { type: mongoose.Schema.Types.ObjectId, index: true },
        name: String,
        message: String,
        response: String,
      },
      { timestamps: true },
    ),
  );
async function viewer() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.email) return null;
  await connect();
  return User.findOne({ email: s.user.email }).select("name");
}
export async function GET(req: Request) {
  const u = await viewer();
  if (!u) return Response.json({}, { status: 401 });
  const admin = new URL(req.url).searchParams.has("admin");
  if (admin && !(await isAdmin())) return Response.json({}, { status: 403 });
  const rows = await Ticket.find(admin ? {} : { owner: u._id })
    .select("-owner")
    .sort({ updatedAt: -1 })
    .lean();
  return Response.json(rows, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(req: Request) {
  const u = await viewer();
  if (!u) return Response.json({}, { status: 401 });
  const { message } = await req.json();
  if (typeof message !== "string" || !message.trim() || message.length > 2000)
    return Response.json({}, { status: 400 });
  const ticket = await Ticket.create({
    owner: u._id,
    name: u.name,
    message: message.trim(),
  });
  return Response.json({ id: ticket.id }, { status: 201 });
}
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return Response.json({}, { status: 403 });
  const { id, message } = await req.json();
  if (
    typeof id !== "string" ||
    !/^[a-f0-9]{24}$/.test(id) ||
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 2000
  )
    return Response.json({}, { status: 400 });
  const r = await Ticket.updateOne(
    { _id: id },
    { $set: { response: message.trim() } },
  );
  return Response.json(
    { saved: !!r.matchedCount },
    { status: r.matchedCount ? 200 : 404 },
  );
}
