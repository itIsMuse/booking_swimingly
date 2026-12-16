import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Booking from "@/lib/models/Booking";
import "@/lib/models/Student";
import "@/lib/models/Timeslot";

export async function GET() {
  try {
    await connectToDB();

   const bookings = await Booking.find({
  bookingStatus: "pending",
})
  .populate(
    "student",
    "fullName email phone package lessonsRemaining"
  )
  .populate(
    "timeslot",
    "dayOfWeek startTime endTime location"
  )
  .sort({
    createdAt: -1,
  });

const activeBookings = bookings.filter(
  (booking) =>
    booking.student &&
    booking.student.lessonsRemaining > 0
);

return NextResponse.json({
  success: true,
  bookings: activeBookings,
});
  } catch (error: any) {
    console.error(
      "Failed to fetch pending bookings:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load pending bookings",
      },
      { status: 500 }
    );
  }
}