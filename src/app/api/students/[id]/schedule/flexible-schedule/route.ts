import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";
import Timeslot from "@/lib/models/Timeslot";
import Booking from "@/lib/models/Booking";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function POST(
  req: Request,
  { params }: RouteParams
) {
  try {
    await connectToDB();

    const { id } = await params;

    const {
      studentId,
      location,
      requests,
    } = await req.json();

    // ---------------------------------
    // 1. BASIC VALIDATION
    // ---------------------------------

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

    // URL student ID and body student ID
    // must refer to the same student.
    if (id !== studentId.toString()) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Student information does not match the request.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 2. AT LEAST ONE LESSON
    // ---------------------------------
    //
    // There is NO maximum number of flexible
    // lessons here.
    //
    // Students can request as many lessons
    // as they have remaining.
    //
    // The recommended frequency of 2 lessons
    // per week is a recommendation only.
    // ---------------------------------

    if (requests.length < 1) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please select at least one lesson.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 3. VALID LOCATION
    // ---------------------------------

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

    // ---------------------------------
    // 4. FIND STUDENT
    // ---------------------------------

    const student =
      await Student.findById(studentId);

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
    // 5. CHECK LESSONS
    // ---------------------------------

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

    // Students can request multiple flexible
    // lessons, but cannot exceed their package.
    if (
      requests.length >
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

    // ---------------------------------
    // 6. VALIDATE REQUEST STRUCTURE
    // ---------------------------------

    for (const request of requests) {
      if (
        !request.date ||
        !request.timeslotId
      ) {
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

    // ---------------------------------
    // 7. PREVENT DUPLICATE TIMESLOTS
    // ---------------------------------

    const timeslotIds =
      requests.map(
        (request: {
          timeslotId: string;
        }) =>
          request.timeslotId.toString()
      );

    const uniqueTimeslotIds =
      new Set(timeslotIds);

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

    // ---------------------------------
    // 8. ONE LESSON PER DATE
    // ---------------------------------
    //
    // Students may book many lessons,
    // but only one lesson on any given date.
    // ---------------------------------

    const dates = requests.map(
      (request: {
        date: string;
      }) => request.date
    );

    const uniqueDates =
      new Set(dates);

    if (
      uniqueDates.size !==
      dates.length
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please choose different days for your flexible lessons. Only one lesson can be booked per day.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 9. FIND SELECTED TIMESLOTS
    // ---------------------------------

    const slotsById =
      await Timeslot.find({
        _id: {
          $in: timeslotIds,
        },
      });

    const slots = slotsById.filter(
      (slot) =>
        slot.location === location &&
        slot.isAvailable === true
    );

    console.log(
      "TIMESLOT VALIDATION:",
      {
        requested: timeslotIds,
        location,
        foundById: slotsById.map(
          (slot) => ({
            id: slot._id.toString(),
            location: slot.location,
            isAvailable:
              slot.isAvailable,
          })
        ),
        finalCount: slots.length,
      }
    );

    if (
      slots.length !==
      requests.length
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "One or more selected timeslots are unavailable.",
        },
        { status: 409 }
      );
    }

    // ---------------------------------
    // 10. VALIDATE EACH DATE
    // ---------------------------------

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
        new Date(
          `${request.date}T00:00:00`
        );

      const requestedDay =
        requestedDate.getDay();

      if (
        requestedDay !==
        slot.dayOfWeek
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

    // ---------------------------------
    // 11. CREATE BOOKINGS
    // ---------------------------------

    const bookings = [];

    for (const request of requests) {
      const slot = slots.find(
        (item) =>
          item._id.toString() ===
          request.timeslotId.toString()
      );

      if (!slot) continue;

      const booking =
        await Booking.create({
          student: student._id,

          timeslot: slot._id,

          name: student.fullName,

          email: student.email,

          phone: student.phone,

          date: request.date,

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
            "flexible",

          paymentStatus:
            "paid",

          // Admin approval required.
          bookingStatus:
            "pending",

          // Class has not happened yet.
          classStatus:
            "scheduled",

          // No lesson deducted.
          countedAsLesson:
            false,

          skillFocus: "",

          coachNotes: "",

          nextClassFocus: "",
        });

      bookings.push(booking);
    }

    // ---------------------------------
    // 12. RESPONSE
    // ---------------------------------

    return NextResponse.json(
      {
        success: true,

        message:
          bookings.length === 1
            ? "Your flexible lesson request has been submitted for approval."
            : `${bookings.length} flexible lesson requests have been submitted for approval.`,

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