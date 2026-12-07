
import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import Coach from "@/lib/models/Coach";

// GET: Fetch all coaches
export async function GET() {
  try {
    await connectToDB();

    const coaches = await Coach.find({})
      .select("fullName email phone status createdAt")
      .sort({ fullName: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      coaches,
    });
  } catch (error: any) {
    console.error("Fetch coaches error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to fetch coaches.",
      },
      { status: 500 }
    );
  }
}

// POST: Register a new coach
export async function POST(request: Request) {
  try {
    await connectToDB();

    const body = await request.json();

    const fullName = body.fullName?.trim();
    const email = body.email?.trim().toLowerCase();
    const phone = body.phone?.trim();

    if (!fullName || !email || !phone) {
      return NextResponse.json(
        {
          success: false,
          error: "Full name, email, and phone number are required.",
        },
        { status: 400 }
      );
    }

    const existingCoach = await Coach.findOne({ email });

    if (existingCoach) {
      return NextResponse.json(
        {
          success: false,
          error: "A coach with this email already exists.",
        },
        { status: 409 }
      );
    }

    const coach = await Coach.create({
      fullName,
      email,
      phone,
      status: "active",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Coach registered successfully.",
        coach,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Create coach error:", error);

    // Handle duplicate email index errors
    if (error.code === 11000) {
      return NextResponse.json(
        {
          success: false,
          error: "A coach with this email already exists.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to register coach.",
      },
      { status: 500 }
    );
  }
}
