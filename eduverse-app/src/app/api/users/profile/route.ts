import { verifyPassword, hashPassword, isDemoPassword } from "@/lib/password";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import connectDB from "@/lib/mongodb";
import { User } from "@/models/User";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const user = await User.findOne({ email: session.user.email }).select(
      "-password",
    );
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const user = await User.findOne({ email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { name, bio, phone, image } = await req.json();

    // Update fields if provided
    if(name!==undefined){if(typeof name!=="string"||!name.trim()||name.length>100)return NextResponse.json({error:"Invalid name"},{status:400});user.name=name.trim()}
    if (bio !== undefined) user.bio = bio;
    if (phone !== undefined) user.phone = phone;
    if (image) user.image = image;

    await user.save();

    // Return the updated user (excluding password)
    const updatedUser = await User.findOne({
      email: session.user.email,
    }).select("-password");

    return NextResponse.json(
      { message: "Profile updated successfully", user: updatedUser },
      { status: 200 },
    );
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email)
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { current, password } = await req.json();
  if (
    typeof current !== "string" ||
    typeof password !== "string" ||
    password.length < 8 ||
    isDemoPassword(password)
  )
    return NextResponse.json(
      { error: "Choose a stronger password of at least eight characters." },
      { status: 400 },
    );
  await connectDB();
  const user = await User.findOne({ email: session.user.email }).select(
    "+passwordHash",
  );
  if (
    !user?.passwordHash ||
    !(await verifyPassword(current, user.passwordHash))
  )
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 403 },
    );
  const updated = await User.updateOne(
    { _id: user._id, passwordHash: user.passwordHash },
    {
      $set: { passwordHash: await hashPassword(password) },
      $unset: { password: 1,resetHash:1,resetExpires:1 }, $inc:{sessionVersion:1},
    },
  );
  return updated.modifiedCount
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Please retry." }, { status: 409 });
}
