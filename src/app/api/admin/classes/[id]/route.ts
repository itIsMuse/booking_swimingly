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

export async function PATCH(
  req: Request,
  { params }: RouteParams
) {
  try {
    await connectToDB();

    const { id } = await params;
    const { action } = await req.json();

    // ---------------------------------
    // 1. VALIDATE ACTION
    // ---------------------------------

    if (!["held", "missed"].includes(action)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Invalid action. Use held or missed.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 2. FIND CLASS OCCURRENCE
    // ---------------------------------

    const occurrence =
      await ClassOccurrence.findById(id);

    if (!occurrence) {
      return NextResponse.json(
        {
          success: false,
          error: "Class occurrence not found.",
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // 3. ONLY SCHEDULED CLASSES
    // ---------------------------------

    if (occurrence.status !== "scheduled") {
      return NextResponse.json(
        {
          success: false,
          error:
            "This class has already been recorded.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 4. FIND BOOKING
    // ---------------------------------

    const booking =
      await Booking.findById(occurrence.booking);

    if (!booking) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The booking associated with this class could not be found.",
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // 5. MISSED
    // ---------------------------------

    if (action === "missed") {
      occurrence.status = "missed";
      occurrence.countedAsLesson = false;

      booking.classStatus = "missed";
      booking.countedAsLesson = false;

      await Promise.all([
        occurrence.save(),
        booking.save(),
      ]);

      return NextResponse.json({
        success: true,
        message:
          "Class marked as missed. No lesson was deducted.",
        occurrence,
        booking,
      });
    }

    // ---------------------------------
    // 6. FIND STUDENT
    // ---------------------------------

    const student =
      await Student.findById(
        occurrence.student
      );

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
    // 7. CHECK REMAINING LESSONS
    // ---------------------------------

    if (student.lessonsRemaining <= 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Student has no lessons remaining.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 8. MARK CLASS AS HELD
    // ---------------------------------

    occurrence.status = "held";
    occurrence.countedAsLesson = true;

    booking.classStatus = "held";
    booking.countedAsLesson = true;

    // ---------------------------------
    // 9. UPDATE STUDENT LESSON COUNT
    // ---------------------------------

    student.lessonsRemaining -= 1;
    student.lessonsCompleted += 1;

    // ---------------------------------
    // 10. SAVE EVERYTHING
    // ---------------------------------

    await Promise.all([
      occurrence.save(),
      booking.save(),
      student.save(),
    ]);

    // ---------------------------------
    // 11. RESPONSE
    // ---------------------------------

    return NextResponse.json({
      success: true,
      message:
        "Class marked as held and one lesson deducted.",
      occurrence,
      booking,
      lessonsCompleted:
        student.lessonsCompleted,
      lessonsRemaining:
        student.lessonsRemaining,
    });
  } catch (error: any) {
    console.error(
      "Class occurrence update error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error.message ||
          "Failed to update class occurrence.",
      },
      { status: 500 }
    );
  }
}