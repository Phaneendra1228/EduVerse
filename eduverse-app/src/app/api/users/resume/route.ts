import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import connect from "@/lib/mongodb";
import { User } from "@/models/User";

async function owner() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.email) return null;
  await connect();
  return User.findOne({ email: s.user.email }).select("_id +resume");
}
export async function GET() {
  const user = await owner();
  return user
    ? Response.json(
        { resume: user.resume || null },
        { headers: { "Cache-Control": "private, no-store" } },
      )
    : Response.json({}, { status: 401 });
}
export async function PUT(req: Request) {
  const user = await owner();
  if (!user) return Response.json({}, { status: 401 });
  const data = await req.json();
  const resume: Record<string, string> = {};
  for (const k of [
    "name",
    "phone",
    "email",
    "linkedin",
    "degree",
    "college",
    "year",
    "skills",
    "exp",
    "objective",
  ]) {
    if (typeof data?.[k] !== "string" || data[k].length > 12000)
      return Response.json({}, { status: 400 });
    resume[k] = data[k];
  }
  await User.updateOne({ _id: user._id }, { $set: { resume } });
  return Response.json({ saved: true });
}
