import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";
import ClassOccurrence from "@/lib/models/ClassOccurrence";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function PATCH(
  req: Request,
  { params }: RouteParams
) {
  try {
    await connectToDB();

    const { id } = await params;

    const {
      skillFocus,
      coachNotes,
      nextClassFocus,
      nextClassObjectives,
    } = await req.json();

    // ---------------------------------
    // 1. FIND CLASS
    // ---------------------------------

    const occurrence =
      await ClassOccurrence.findById(id);

    if (!occurrence) {
      return NextResponse.json(
        {
          success: false,
          error: "Class occurrence not found.",
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // 2. ONLY HELD CLASSES CAN BE REVIEWED
    // ---------------------------------

    if (occurrence.status !== "held") {
      return NextResponse.json(
        {
          success: false,
          error:
            "A class can only be reviewed after it has been marked as held.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 3. UPDATE REVIEW
    // ---------------------------------

    if (skillFocus !== undefined) {
      occurrence.skillFocus =
        String(skillFocus).trim();
    }

    if (coachNotes !== undefined) {
      occurrence.coachNotes =
        String(coachNotes).trim();
    }

    if (nextClassFocus !== undefined) {
      occurrence.nextClassFocus =
        String(nextClassFocus).trim();
    }

    if (
      nextClassObjectives !== undefined
    ) {
      occurrence.nextClassObjectives =
        String(nextClassObjectives).trim();
    }

    // ---------------------------------
    // 4. SAVE
    // ---------------------------------

    await occurrence.save();

    // ---------------------------------
    // 5. RESPONSE
    // ---------------------------------

    return NextResponse.json({
      success: true,
      message:
        "Class review saved successfully.",
      occurrence,
    });
  } catch (error: any) {
    console.error(
      "Class review update error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error.message ||
          "Failed to save class review.",
      },
      { status: 500 }
    );
  }
}