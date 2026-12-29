import mongoose from "mongoose";
const Award=mongoose.models.Award||mongoose.model("Award",new mongoose.Schema({_id:String,issuedAt:Date}));
import { issue } from "@/lib/credential";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import connect from "@/lib/mongodb";
import { User } from "@/models/User";
import { Course } from "@/models/Course";
export async function POST(req: Request) {
  const { id, answers, name } = await req.json();
  if (Array.isArray(answers)) {
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 60 ||
      JSON.stringify(answers) !== "[1,2,0]"
    )
      return Response.json(
        { error: "Check your answers and try again." },
        { status: 400 },
      );
    return Response.json({
      token: issue(
        name.trim(),
        "JavaScript basics · Three-question practice check (self-reported name)",
      ),
    });
  }
  const session = await getServerSession(authOptions);
  if (
    !session?.user?.email ||
    typeof id !== "string" ||
    !/^[a-f\d]{24}$/i.test(id)
  )
    return new Response(null, { status: 403 });
  await connect();
  const user = await User.findOne({
    email: session.user.email,
    enrolledCourses: id,
  });
  const course = await Course.findById(id);
  if (!course || user?.courseProgress?.get(id) !== 100)
    return new Response(null, { status: 403 });
  const award=await Award.findOneAndUpdate({_id:user.id+":"+course.id},{$setOnInsert:{issuedAt:new Date()}},{upsert:true,new:true});
  return Response.json({
    name:user.name, issuedAt:award.issuedAt,
    title: course.title,
    token: issue(user.name, course.title + " · Recorded course completion",award.issuedAt),
  });
}
