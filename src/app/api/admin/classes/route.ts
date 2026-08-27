import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import ClassOccurrence from "@/lib/models/ClassOccurrence";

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
    console.error(
      "Failed to fetch class occurrences:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load classes.",
      },
      { status: 500 }
    );
  }
}