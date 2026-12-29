import { isAdmin } from "@/lib/admin";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { User } from "@/models/User";

export async function GET(req: Request) {
  try {
    await dbConnect();
    if (new URL(req.url).searchParams.get("ranking") === "1") {
      const ranking = await User.aggregate([
        { $match: { role: "student" } },
        { $project: { name: 1, xp: { $multiply: [10, { $sum: {
          $map: {
            input: { $objectToArray: { $ifNull: ["$courseProgress", {}] } },
            as: "entry",
            in: "$$entry.v",
          },
        } }] } } },
      ]);
      return NextResponse.json(ranking);
    }
    const admin =
      await isAdmin();
    if (admin && new URL(req.url).searchParams.get("view") === "directory") {
      const rows = await User.aggregate([
        { $project: { name: 1, email: 1, role: 1, createdAt: 1,
          enrollmentCount: { $size: { $ifNull: ["$enrolledCourses", []] } } } },
      ]);
      return NextResponse.json(rows, { headers: { "Cache-Control": "private, no-store" } });
    }
    const users = await User.find(admin ? {} : { role: "student" })
      .select(
        admin
          ? "name email role enrolledCourses courseProgress createdAt"
          : "name courseProgress",
      )
      .lean();

    // Calculate XP based on course progress
    const usersWithXP = users.map((user: any) => {
      let totalXP = 0;
      if (user.courseProgress) {
        // Iterate over Map or Object
        const progressValues =
          user.courseProgress instanceof Map
            ? Array.from(user.courseProgress.values())
            : Object.values(user.courseProgress);

        progressValues.forEach((val: any) => {
          totalXP += (val as number) * 10; // 1% = 10 XP
        });
      }

      return {
        ...(admin ? user : { _id: user._id, name: user.name }),
        xp: totalXP,
      };
    });

    return NextResponse.json(usersWithXP);
  } catch (error) {
    console.error("Failed to fetch users:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdmin()))
    return NextResponse.json(
      { error: "Administrator access required" },
      { status: 403 },
    );
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id)
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    if (!/^[a-f\d]{24}$/i.test(id))
      return Response.json({ error: "Invalid ID" }, { status: 400 });
    if (!(await User.findOneAndDelete({ _id: id, role: { $ne: "admin" } })))
      return Response.json(
        { error: "Account unavailable or protected" },
        { status: 409 },
      );
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  if (!(await isAdmin()))
    return NextResponse.json(
      { error: "Administrator access required" },
      { status: 403 },
    );
  try {
    await dbConnect();
    const body = await req.json();
    const { _id, name, role } = body;
    if (
      typeof _id !== "string" ||
      !/^[a-f\d]{24}$/i.test(_id) ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 100 ||
      !["student", "mentor"].includes(role)
    )
      return Response.json({ error: "Invalid user details" }, { status: 400 });
    const updateData = { name: name.trim(), role };
    if (!_id)
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    const user = await User.findOneAndUpdate(
      { _id, role: { $ne: "admin" } },
      updateData,
      { new: true, runValidators: true },
    ).select("name email role enrolledCourses createdAt");
    if (!user)
      return Response.json(
        { error: "Account unavailable or protected" },
        { status: 409 },
      );
    return NextResponse.json(user);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 },
    );
  }
}
