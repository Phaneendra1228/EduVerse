import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "./mongodb";
import { User } from "@/models/User";

export async function isAdmin() {
  const session = await getServerSession(authOptions);
  if (
    !session?.user?.email ||
    !("role" in session.user) ||
    session.user.role !== "admin"
  )
    return false;
  await dbConnect();
  return !!(await User.exists({ email: session.user.email, role: "admin" }));
}
