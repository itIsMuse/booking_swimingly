import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";
import ClassOccurrence from "@/lib/models/ClassOccurrence";
import Booking from "@/lib/models/Booking";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(
  req: Request,
  { params }: RouteParams
) {
  try {
    await connectToDB();

    const { id } = await params;

    // ---------------------------------
    // 1. FIND STUDENT
    // ---------------------------------

    const student = await Student.findById(id).lean();

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          error: "Student not found.",
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // 2. GET BOOKING HISTORY
    // ---------------------------------

    const bookings = await Booking.find({
      student: id,
    })
      .populate(
        "timeslot",
        "dayOfWeek startTime endTime location"
      )
      .sort({
        createdAt: -1,
      })
      .lean();

    // ---------------------------------
    // 3. GET CLASS HISTORY
    // ---------------------------------

    const classOccurrences =
      await ClassOccurrence.find({
        student: id,
      })
        .sort({
          date: -1,
          startTime: -1,
        })
        .lean();

    // ---------------------------------
    // 4. CALCULATE PROGRESS
    // ---------------------------------

    const packageSize =
      student.package || 8;

    const lessonsRemaining =
      student.lessonsRemaining || 0;

    const lessonsCompleted =
      Math.max(
        0,
        packageSize - lessonsRemaining
      );

    const progressPercentage =
      packageSize > 0
        ? Math.min(
            100,
            Math.round(
              (lessonsCompleted /
                packageSize) *
                100
            )
          )
        : 0;

    // ---------------------------------
    // 5. FIND CURRENT / NEXT CLASS
    // ---------------------------------

    const upcomingClasses =
      classOccurrences
        .filter(
          (occurrence: any) =>
            occurrence.status ===
            "scheduled"
        )
        .sort((a: any, b: any) => {
          const first = new Date(
            `${a.date}T${a.startTime}`
          ).getTime();

          const second = new Date(
            `${b.date}T${b.startTime}`
          ).getTime();

          return first - second;
        });

    const nextClass =
      upcomingClasses[0] || null;

    // ---------------------------------
    // 6. FIND LATEST HELD CLASS
    // ---------------------------------

    const completedClasses =
      classOccurrences.filter(
        (occurrence: any) =>
          occurrence.status === "held"
      );

    const latestCompletedClass =
      completedClasses[0] || null;

    // ---------------------------------
    // 7. RESPONSE
    // ---------------------------------

    return NextResponse.json({
      success: true,

      student: {
        ...student,

        progress: {
          packageSize,
          lessonsCompleted,
          lessonsRemaining,
          percentage:
            progressPercentage,
        },
      },

      bookings,

      classOccurrences,

      nextClass,

      latestCompletedClass,
    });
  } catch (error: any) {
    console.error(
      "Failed to load student detail:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error.message ||
          "Failed to load student details.",
      },
      { status: 500 }
    );
  }
}