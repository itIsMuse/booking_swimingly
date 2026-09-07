import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";

export async function GET() {
  try {
    await connectToDB();

    const students = await Student.find({})
      .select(
        "fullName email phone package lessonsRemaining scheduleType preferredLocation"
      )
      .sort({
        createdAt: -1,
      });

    return NextResponse.json({
      success: true,
      students,
    });
  } catch (error: any) {
    console.error(
      "Failed to fetch students:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load students.",
      },
      { status: 500 }
    );
  }
}