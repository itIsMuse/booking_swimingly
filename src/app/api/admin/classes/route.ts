import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import ClassOccurrence from "@/lib/models/ClassOccurrence";
import "@/lib/models/Student";
import "@/lib/models/Booking";
import "@/lib/models/Coach";

export async function GET() {
  try {
    await connectToDB();

    const occurrences =
      await ClassOccurrence.find({
        status: "scheduled",
      })
        .populate(
          "student",
          "fullName email phone package lessonsRemaining"
        )
        .populate(
          "booking",
          "scheduleType bookingStatus location locationType locationAddress"
        )
        .populate(
          "coach",
          "fullName email phone"
        )
        .sort({
          date: 1,
          startTime: 1,
        });

    return NextResponse.json({
      success: true,
      occurrences,
    });
  } catch (error: any) {
    console.error("========== CLASS FETCH ERROR ==========");
    console.error("Error name:", error?.name);
    console.error("Error message:", error?.message);
    console.error("Error stack:", error?.stack);
    console.error("Full error:", error);
    console.error("========================================");

    return NextResponse.json(
      {
        success: false,
        error:
          error?.message ||
          "Failed to load classes.",
      },
      { status: 500 }
    );
  }
}