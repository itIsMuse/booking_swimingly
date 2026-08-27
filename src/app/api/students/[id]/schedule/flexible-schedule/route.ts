import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";
import Timeslot from "@/lib/models/Timeslot";
import Booking from "@/lib/models/Booking";

export async function POST(req: Request) {
  try {
    const {
      studentId,
      location,
      requests,
    } = await req.json();

    // -----------------------------
    // 1. BASIC VALIDATION
    // -----------------------------

    if (
      !studentId ||
      !location ||
      !Array.isArray(requests)
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Student, location and lesson requests are required.",
        },
        { status: 400 }
      );
    }

    // Flexible scheduling allows
    // a maximum of 2 lessons.
    if (requests.length < 1 || requests.length > 2) {
      return NextResponse.json(
        {
          success: false,
          error:
            "You can request between 1 and 2 flexible lessons.",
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

    await connectToDB();

    // -----------------------------
    // 3. FIND STUDENT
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

    if (
      requests.length >
      student.lessonsRemaining
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `You only have ${student.lessonsRemaining} lesson${
            student.lessonsRemaining === 1
              ? ""
              : "s"
          } remaining.`,
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 5. CHECK REQUEST STRUCTURE
    // -----------------------------

    for (const request of requests) {
      if (!request.date || !request.timeslotId) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Each lesson request must contain a date and timeslot.",
          },
          { status: 400 }
        );
      }
    }

    // -----------------------------
    // 6. PREVENT DUPLICATE REQUESTS
    // -----------------------------

    const timeslotIds = requests.map(
      (request: { timeslotId: string }) =>
        request.timeslotId.toString()
    );

    const uniqueTimeslotIds = new Set(
      timeslotIds
    );

    if (
      uniqueTimeslotIds.size !==
      timeslotIds.length
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "You cannot select the same timeslot twice.",
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 7. ONLY ONE LESSON PER DATE
    // -----------------------------

    const dates = requests.map(
      (request: { date: string }) =>
        request.date
    );

    const uniqueDates = new Set(dates);

    if (uniqueDates.size !== dates.length) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please choose different days for your flexible lessons.",
        },
        { status: 400 }
      );
    }

    // -----------------------------
    // 8. FIND TIMESLOTS
    // -----------------------------

    const slots = await Timeslot.find({
      _id: {
        $in: timeslotIds,
      },
      location,
      isAvailable: true,
    });

    if (slots.length !== requests.length) {
      return NextResponse.json(
        {
          success: false,
          error:
            "One or more selected timeslots are unavailable.",
        },
        { status: 409 }
      );
    }

    // -----------------------------
    // 9. VALIDATE EACH DATE
    //    AGAINST ITS TIMESLOT
    // -----------------------------

    for (const request of requests) {
      const slot = slots.find(
        (item) =>
          item._id.toString() ===
          request.timeslotId.toString()
      );

      if (!slot) {
        return NextResponse.json(
          {
            success: false,
            error:
              "A selected timeslot could not be found.",
          },
          { status: 404 }
        );
      }

      const requestedDate =
        new Date(`${request.date}T00:00:00`);

      const requestedDay =
        requestedDate.getDay();

      if (
        requestedDay !== slot.dayOfWeek
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              "One of your selected times does not match the selected date.",
          },
          { status: 400 }
        );
      }
    }

    // -----------------------------
    // 10. CREATE FLEXIBLE BOOKINGS
    // -----------------------------
    //
    // IMPORTANT:
    //
    // These are ONE-OFF bookings.
    //
    // They do NOT recur.
    //
    // They start as pending because
    // admin approval is required.
    //
    // They do NOT deduct lessons.
    // -----------------------------

    const bookings = [];

    for (const request of requests) {
      const slot = slots.find(
        (item) =>
          item._id.toString() ===
          request.timeslotId.toString()
      );

      if (!slot) {
        continue;
      }

      const booking =
        await Booking.create({
          student: student._id,

          timeslot: slot._id,

          name: student.fullName,
          email: student.email,
          phone: student.phone,

          // Specific date for flexible booking
          date: request.date,

          dayOfWeek:
            slot.dayOfWeek,

          startTime:
            slot.startTime,

          endTime:
            slot.endTime,

          location: slot.location,

          package:
            student.package,

          scheduleType:
            "flexible",

          paymentStatus:
            "paid",

          // Admin must approve
          bookingStatus:
            "pending",

          // Class has not happened
          classStatus:
            "scheduled",

          // No lesson counted yet
          countedAsLesson:
            false,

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
          bookings.length === 1
            ? "Your flexible lesson request has been submitted for approval."
            : "Your flexible lesson requests have been submitted for approval.",

        bookings,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error(
      "Flexible schedule error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error.message ||
          "Failed to submit flexible schedule.",
      },
      { status: 500 }
    );
  }
}