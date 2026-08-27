import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";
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

    // -----------------------------
    // 1. VALIDATE ACTION
    // -----------------------------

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

    // -----------------------------
    // 2. FIND BOOKING
    // -----------------------------

    const booking = await Booking.findById(id);

    if (!booking) {
      return NextResponse.json(
        {
          success: false,
          error: "Booking not found.",
        },
        { status: 404 }
      );
    }

    // -----------------------------
    // 3. BOOKING MUST BE APPROVED
    // -----------------------------

    if (booking.bookingStatus !== "confirmed") {
      return NextResponse.json(
        {
          success: false,
          error:
            "Only approved bookings can be marked as held or missed.",
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 4. CLASS ALREADY PROCESSED
    // -----------------------------

    if (
      booking.classStatus === "held" ||
      booking.classStatus === "missed"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "This class has already been recorded.",
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 5. CLASS MISSED
    // -----------------------------

    if (action === "missed") {
      booking.classStatus = "missed";
      booking.countedAsLesson = false;

      await booking.save();

      return NextResponse.json({
        success: true,
        message:
          "Class marked as missed. No lesson was deducted.",
        booking,
      });
    }

    // -----------------------------
    // 6. CLASS HELD
    // -----------------------------

    const student = await Student.findById(
      booking.student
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

    // -----------------------------
    // 7. PROTECT AGAINST
    //    DOUBLE COUNTING
    // -----------------------------

    if (booking.countedAsLesson) {
      return NextResponse.json({
        success: true,
        message:
          "This class has already been counted.",
        booking,
      });
    }

    // -----------------------------
    // 8. CHECK LESSONS
    // -----------------------------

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

    // -----------------------------
    // 9. MARK CLASS AS HELD
    // -----------------------------

    booking.classStatus = "held";
    booking.countedAsLesson = true;

    // -----------------------------
    // 10. DEDUCT ONE LESSON
    // -----------------------------

    student.lessonsRemaining -= 1;

    await Promise.all([
      booking.save(),
      student.save(),
    ]);

    // -----------------------------
    // 11. RESPONSE
    // -----------------------------

    return NextResponse.json({
      success: true,
      message:
        "Class marked as held and one lesson deducted.",
      booking,
      lessonsRemaining:
        student.lessonsRemaining,
    });
  } catch (error: any) {
    console.error(
      "Class status update error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error.message ||
          "Failed to update class status.",
      },
      { status: 500 }
    );
  }
}