import { Course } from "@/models/Course";
import connect from "@/lib/mongodb";
import { generateQuestionsForCourse } from "@/lib/questions";
import { coursesData } from "@/lib/data";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("courseId") || "";
  let course: {title:string;tag:string} | null | undefined;
  if (/^preview-\d+$/.test(id)) {
    course = coursesData.find(row => "preview-" + row.id === id);
  } else if (/^[a-f0-9]{24}$/i.test(id)) {
    await connect();
    course = await Course.findById(id).select("title tag").lean();
  }
  if (!course) return Response.json({error:"Course not found"},{status:404});
  const questions = generateQuestionsForCourse(course.tag,course.title)
    .slice(0,3).map((q,i)=>({...q,id:i+1}));
  return Response.json({ title: course.title + " · Practice only", questions });
}
