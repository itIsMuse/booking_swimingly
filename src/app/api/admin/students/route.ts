import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";
import StudentPackage from "@/lib/models/StudentPackage";

export async function GET() {
  try {
    await connectToDB();

    const students = await Student.find({})
      .select(
        "fullName email phone scheduleType preferredLocation"
      )
      .sort({ createdAt: -1 });

    const studentsWithProgress = await Promise.all(
      students.map(async (student) => {
        let studentPackage =
          await StudentPackage.findOne({
            studentId: student._id,
            status: "active",
          });

        if (!studentPackage) {
          studentPackage =
            await StudentPackage.findOne({
              studentId: student._id,
              status: "queued",
            }).sort({ createdAt: 1 });
        }

        return {
          _id: student._id.toString(),
          fullName: student.fullName,
          email: student.email,
          phone: student.phone,

          package: studentPackage
            ? studentPackage.totalLessons
            : 0,

          lessonsRemaining: studentPackage
            ? studentPackage.lessonsRemaining
            : 0,

          scheduleType: student.scheduleType,
          preferredLocation:
            student.preferredLocation,
        };
      })
    );

    return NextResponse.json({
      success: true,
      students: studentsWithProgress,
    });
  } catch (error: any) {
    console.error("Failed to fetch students:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load students.",
      },
      { status: 500 }
    );
  }
}