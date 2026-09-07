import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";
import Timeslot from "@/lib/models/Timeslot";
import Booking from "@/lib/models/Booking";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const {
      studentId,
      scheduleType,
      location,
      timeslotIds,
    } = body;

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
          error: "Missing required schedule information.",
        },
        { status: 400 }
      );
    }

    if (scheduleType !== "fixed") {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid schedule type.",
        },
        { status: 400 }
      );
    }

    // Fixed schedule:
    // Minimum 1 lesson
    // Maximum 4 lessons per week

    if (
      timeslotIds.length < 1 ||
      timeslotIds.length > 4
    ) {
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
    // 2. VALID LOCATION
    // -----------------------------

    const validLocations = [
      "Godaif Village",
      "Eko Club",
    ];

    if (!validLocations.includes(location)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid location.",
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 3. CONNECT DATABASE
    // -----------------------------

    await connectToDB();

    // -----------------------------
    // 4. FIND STUDENT
    // -----------------------------

    const student = await Student.findById(studentId);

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
    // 5. CHECK LESSONS REMAINING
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

    if (
      timeslotIds.length >
      student.lessonsRemaining
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `You only have ${
            student.lessonsRemaining
          } lesson${
            student.lessonsRemaining === 1
              ? ""
              : "s"
          } remaining.`,
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 6. PREVENT DUPLICATE TIMESLOTS
    // -----------------------------

    const normalizedTimeslotIds =
      timeslotIds.map((id: string) =>
        id.toString()
      );

    const uniqueTimeslotIds = new Set(
      normalizedTimeslotIds
    );

    if (
      uniqueTimeslotIds.size !==
      normalizedTimeslotIds.length
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Duplicate timeslots selected.",
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 7. FIND TIMESLOTS
    // -----------------------------
    //
    // IMPORTANT:
    //
    // DO NOT check isAvailable here.
    //
    // Timeslots are reusable weekly
    // availability templates.
    //
    // Multiple students can request
    // the same recurring timeslot.
    //
    // Admin decides whether each booking
    // should be approved.
    // -----------------------------

    const slots = await Timeslot.find({
      _id: {
        $in: normalizedTimeslotIds,
      },
      location,
    });

    console.log(
      "FIXED TIMESLOT VALIDATION:",
      {
        requested: normalizedTimeslotIds,
        location,
        found: slots.map((slot) => ({
          id: slot._id.toString(),
          location: slot.location,
          isAvailable: slot.isAvailable,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
        })),
      }
    );

    if (
      slots.length !==
      normalizedTimeslotIds.length
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "One or more selected timeslots could not be found.",
        },
        { status: 404 }
      );
    }

    // -----------------------------
    // 8. ONLY ONE LESSON PER DAY
    // -----------------------------

    const selectedDays = slots.map(
      (slot) => slot.dayOfWeek
    );

    const uniqueDays = new Set(
      selectedDays
    );

    if (
      uniqueDays.size !==
      selectedDays.length
    ) {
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
    // 9. SAVE STUDENT SCHEDULE
    // -----------------------------

    student.scheduleType = "fixed";
    student.preferredLocation = location;

    await student.save();

    // -----------------------------
    // 10. CREATE PENDING BOOKINGS
    // -----------------------------
    //
    // Each selected recurring timeslot
    // becomes a Booking.
    //
    // The Booking is pending until
    // the admin approves it.
    //
    // IMPORTANT:
    //
    // Creating this booking DOES NOT:
    //
    // - deduct a lesson
    // - change Timeslot.isAvailable
    // - consume the reusable Timeslot
    // - automatically mark the class held
    //
    // -----------------------------

    const bookings = [];

    for (const slot of slots) {
      const booking =
        await Booking.create({
          student: student._id,

          timeslot: slot._id,

          name: student.fullName,

          email: student.email,

          phone: student.phone,

          // Fixed recurring schedule
          dayOfWeek:
            slot.dayOfWeek,

          startTime:
            slot.startTime,

          endTime:
            slot.endTime,

          location:
            slot.location,

          package:
            student.package,

          scheduleType:
            "fixed",

          paymentStatus:
            "paid",

          // Admin must approve
          bookingStatus:
            "pending",

          // No class has happened yet
          classStatus:
            "scheduled",

          // Booking does not count
          // as a lesson
          countedAsLesson:
            false,

          // Coaching information
          skillFocus: "",

          coachNotes: "",

          nextClassFocus: "",
        });

      bookings.push(booking);
    }

    // -----------------------------
    // 11. RESPONSE
    // -----------------------------

    return NextResponse.json(
      {
        success: true,

        message:
          "Your fixed weekly schedule has been submitted for admin approval.",

        student,

        bookings,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error(
      "FIXED SCHEDULE ERROR:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error?.message ||
          "Failed to save fixed schedule.",
      },
      { status: 500 }
    );
  }
}