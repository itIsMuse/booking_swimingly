import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Timeslot from "@/lib/models/Timeslot";

export async function GET() {
  try {
    await connectToDB();

    const slots = await Timeslot.find({})
      .sort({
        dayOfWeek: 1,
        startTime: 1,
        location: 1,
      });

    return NextResponse.json({
      success: true,
      slots,
    });
  } catch (error: any) {
    console.error("Failed to fetch timeslots:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load timeslots",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await connectToDB();

    const { dayOfWeek, startTime, endTime, location } =
      await req.json();

    if (
      dayOfWeek === undefined ||
      !startTime ||
      !endTime ||
      !location
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Day, start time, end time and location are required",
        },
        { status: 400 }
      );
    }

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

    const existingSlot = await Timeslot.findOne({
      dayOfWeek,
      startTime,
      endTime,
      location,
    });

    if (existingSlot) {
      return NextResponse.json(
        {
          success: false,
          error: "This timeslot already exists",
        },
        { status: 409 }
      );
    }

const slot = await Timeslot.create({
  dayOfWeek,
  startTime,
  endTime,
  location,
  isAvailable: true,
});

    return NextResponse.json(
      {
        success: true,
        slot,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Failed to create timeslot:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to create timeslot",
      },
      { status: 500 }
    );
  }
}