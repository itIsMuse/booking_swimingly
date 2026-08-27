import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";
import Timeslot from "@/lib/models/Timeslot";
import Booking from "@/lib/models/Booking";

export async function POST(req: Request) {
  try {
    const {
      studentId,
      scheduleType,
      location,
      timeslotIds,
    } = await req.json();

    // -----------------------------
    // 1. BASIC VALIDATION
    // -----------------------------

    if (
      !studentId ||
      !scheduleType ||
      !location ||
      !Array.isArray(timeslotIds)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required schedule information",
        },
        { status: 400 }
      );
    }

    if (scheduleType !== "fixed") {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid schedule type",
        },
        { status: 400 }
      );
    }

    // Minimum 1 lesson
    // Maximum 4 lessons per week
    if (timeslotIds.length < 1 || timeslotIds.length > 4) {
      return NextResponse.json(
        {
          success: false,
          error:
            "A fixed schedule must contain between 1 and 4 timeslots.",
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 2. VALID LOCATIONS
    // -----------------------------

    const validLocations = [
      "Godaif Village",
      "Eko Club",
    ];

    if (!validLocations.includes(location)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid location",
        },
        { status: 400 }
      );
    }

    await connectToDB();

    // -----------------------------
    // 3. FIND STUDENT
    // -----------------------------

    const student = await Student.findById(studentId);

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          error: "Student not found",
        },
        { status: 404 }
      );
    }

    // -----------------------------
    // 4. CHECK LESSONS REMAINING
    // -----------------------------

    if (student.lessonsRemaining <= 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "You have no lessons remaining. Please purchase another package.",
        },
        { status: 400 }
      );
    }

    // A student cannot choose more weekly
    // sessions than their remaining lessons.
    if (timeslotIds.length > student.lessonsRemaining) {
      return NextResponse.json(
        {
          success: false,
          error: `You only have ${student.lessonsRemaining} lesson${
            student.lessonsRemaining === 1 ? "" : "s"
          } remaining.`,
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 5. CHECK DUPLICATE SLOTS
    // -----------------------------

    const uniqueSlotIds = new Set(
      timeslotIds.map((id: string) => id.toString())
    );

    if (uniqueSlotIds.size !== timeslotIds.length) {
      return NextResponse.json(
        {
          success: false,
          error: "Duplicate timeslots selected.",
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 6. GET TIMESLOTS
    // -----------------------------

    const slots = await Timeslot.find({
      _id: { $in: timeslotIds },
      location,
      isAvailable: true,
    });

    if (slots.length !== timeslotIds.length) {
      return NextResponse.json(
        {
          success: false,
          error:
            "One or more selected timeslots are currently unavailable.",
        },
        { status: 409 }
      );
    }

    // -----------------------------
    // 7. ONLY ONE LESSON PER DAY
    // -----------------------------

    const selectedDays = slots.map(
      (slot) => slot.dayOfWeek
    );

    const uniqueDays = new Set(selectedDays);

    if (uniqueDays.size !== selectedDays.length) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please choose only one lesson per day for your fixed schedule.",
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 8. SAVE STUDENT SCHEDULE
    // -----------------------------

    student.scheduleType = "fixed";
    student.preferredLocation = location;

    await student.save();

    // -----------------------------
    // 9. CREATE PENDING BOOKINGS
    // -----------------------------
    //
    // IMPORTANT:
    //
    // These are NOT approved yet.
    //
    // The admin must approve the fixed
    // schedule from the admin dashboard.
    //
    // Approval does NOT deduct lessons.
    //
    // Each booking represents a recurring
    // weekly schedule slot.
    // -----------------------------

    const bookings = [];

    for (const slot of slots) {
      const booking = await Booking.create({
        student: student._id,

        timeslot: slot._id,

        name: student.fullName,
        email: student.email,
        phone: student.phone,

        // Fixed recurring schedule
        dayOfWeek: slot.dayOfWeek,

        startTime: slot.startTime,
        endTime: slot.endTime,

        location: slot.location,

        package: student.package,

        scheduleType: "fixed",

        paymentStatus: "paid",

        // -----------------------------
        // ADMIN APPROVAL
        // -----------------------------

        // Student has requested this schedule.
        // Admin still needs to approve it.
        bookingStatus: "pending",

        // -----------------------------
        // CLASS STATUS
        // -----------------------------

        // No class has happened yet.
        classStatus: "scheduled",

        // -----------------------------
        // LESSON COUNTING
        // -----------------------------

        // Booking does NOT count as a lesson.
        countedAsLesson: false,

        // -----------------------------
        // CLASS NOTES
        // -----------------------------

        skillFocus: "",
        coachNotes: "",
        nextClassFocus: "",
      });

      bookings.push(booking);
    }

    // -----------------------------
    // 10. RESPONSE
    // -----------------------------

    return NextResponse.json({
      success: true,
      message:
        "Fixed weekly schedule submitted for admin approval.",
      student,
      bookings,
    });
  } catch (error: any) {
    console.error(
      "Schedule creation error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error.message ||
          "Failed to save fixed schedule",
      },
      { status: 500 }
    );
  }
}