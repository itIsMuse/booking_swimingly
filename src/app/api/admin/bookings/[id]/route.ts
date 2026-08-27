import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Booking from "@/lib/models/Booking";
import ClassOccurrence from "@/lib/models/ClassOccurrence";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

const DAYS_IN_WINDOW = 30;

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

    if (!["approve", "reject"].includes(action)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Invalid action. Use approve or reject.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 2. FIND BOOKING
    // ---------------------------------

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

    // ---------------------------------
    // 3. ONLY PENDING BOOKINGS
    // ---------------------------------

    if (booking.bookingStatus !== "pending") {
      return NextResponse.json(
        {
          success: false,
          error:
            "This booking has already been processed.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 4. REJECT
    // ---------------------------------

    if (action === "reject") {
      booking.bookingStatus = "rejected";

      await booking.save();

      return NextResponse.json({
        success: true,
        message: "Booking rejected successfully.",
        booking,
      });
    }

    // ---------------------------------
    // 5. APPROVE BOOKING
    // ---------------------------------

    booking.bookingStatus = "confirmed";

    await booking.save();

    // ---------------------------------
    // 6. FLEXIBLE BOOKING
    // ---------------------------------
    //
    // Flexible bookings happen ONCE.
    //
    // Approval creates ONE occurrence.
    //
    // It does NOT recur.

    if (booking.scheduleType === "flexible") {
      const existingOccurrence =
        await ClassOccurrence.findOne({
          booking: booking._id,
        });

      if (!existingOccurrence) {
        await ClassOccurrence.create({
          student: booking.student,

          booking: booking._id,

          date: booking.date,

          dayOfWeek:
            booking.dayOfWeek,

          startTime:
            booking.startTime,

          endTime:
            booking.endTime,

          locationType:
            booking.locationType,

          location:
            booking.location,

          locationAddress:
            booking.locationAddress,

          status: "scheduled",

          countedAsLesson: false,
        });
      }

      return NextResponse.json({
        success: true,
        message:
          "Flexible booking approved and class created.",
        booking,
      });
    }

    // ---------------------------------
    // 7. FIXED BOOKING
    // ---------------------------------
    //
    // Fixed schedules recur weekly.
    //
    // Generate occurrences for the next
    // 30 days.
    //
    // No lesson is deducted here.

    if (booking.scheduleType === "fixed") {
      const occurrences = [];

      const today = new Date();

      today.setHours(0, 0, 0, 0);

      for (
        let i = 0;
        i < DAYS_IN_WINDOW;
        i++
      ) {
        const occurrenceDate =
          new Date(today);

        occurrenceDate.setDate(
          today.getDate() + i
        );

        const dayOfWeek =
          occurrenceDate.getDay();

        // Only create an occurrence when
        // the date matches the fixed booking.
        if (
          dayOfWeek !==
          booking.dayOfWeek
        ) {
          continue;
        }

        const date =
          occurrenceDate
            .toISOString()
            .split("T")[0];

        // Prevent duplicates if approval
        // somehow gets triggered again.
        const existing =
          await ClassOccurrence.findOne({
            booking: booking._id,
            date,
          });

        if (existing) {
          continue;
        }

        const occurrence =
          await ClassOccurrence.create({
            student: booking.student,

            booking: booking._id,

            date,

            dayOfWeek,

            startTime:
              booking.startTime,

            endTime:
              booking.endTime,

            locationType:
              booking.locationType,

            location:
              booking.location,

            locationAddress:
              booking.locationAddress,

            status: "scheduled",

            countedAsLesson: false,
          });

        occurrences.push(occurrence);
      }

      return NextResponse.json({
        success: true,

        message:
          "Fixed schedule approved and upcoming classes created.",

        booking,

        occurrencesCreated:
          occurrences.length,

        occurrences,
      });
    }

    // ---------------------------------
    // 8. FALLBACK
    // ---------------------------------

    return NextResponse.json({
      success: true,
      message: "Booking approved successfully.",
      booking,
    });
  } catch (error: any) {
    console.error(
      "Booking approval error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error.message ||
          "Failed to process booking.",
      },
      { status: 500 }
    );
  }
}