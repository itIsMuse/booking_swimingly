
import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";

import ClassOccurrence from "@/lib/models/ClassOccurrence";
import Student from "@/lib/models/Student";
import Booking from "@/lib/models/Booking";
import LearningPlan from "@/lib/models/LearningPlan";
import ClassPlanSnapshot from "@/lib/models/ClassPlanSnapshot";
import ClassSkillAssessment from "@/lib/models/ClassSkillAssessment";
import CoachEvaluation from "@/lib/models/CoachEvaluation";
import Coach from "@/lib/models/Coach";

import "@/lib/models/Curriculum";
import "@/lib/models/CurriculumVersion";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(
  request: Request,
  { params }: RouteContext
) {
  try {
    await connectToDB();

    const { id } = await params;

    console.log("========== CLASS WORKSPACE ==========");
    console.log("Occurrence ID:", id);

    const occurrence = await ClassOccurrence.findById(id)
      .populate(
        "student",
        "fullName email phone package lessonsCompleted lessonsRemaining scheduleType preferredLocation"
      )
      .populate(
        "booking",
        "scheduleType bookingStatus location locationType locationAddress"
      )
      .populate(
        "coach",
        "fullName email phone"
      )
      .populate("classPlanSnapshot");

    if (!occurrence) {
      return NextResponse.json(
        {
          success: false,
          error: "Class occurrence not found.",
        },
        { status: 404 }
      );
    }

    const studentId = occurrence.student?._id?.toString();

    if (!studentId) {
      return NextResponse.json(
        {
          success: false,
          error: "This class has no student attached.",
        },
        { status: 400 }
      );
    }

    // Load the student's learning plan.
    const learningPlan = await LearningPlan.findOne({
      student: studentId,
    })
      .populate(
        "curriculum",
        "name slug pathway description status activeVersion"
      )
      .populate(
        "curriculumVersion",
        "versionNumber status levels classPlans"
      )
      .populate(
        "lastReviewedBy",
        "fullName email"
      );

    // Load assessments for this class.
    const assessments = await ClassSkillAssessment.find({
      classOccurrence: occurrence._id,
    })
      .populate(
        "assessedBy",
        "fullName email"
      )
      .sort({
        createdAt: 1,
      });

    // Load the latest coach evaluation.
    const evaluation = await CoachEvaluation.findOne({
      classOccurrence: occurrence._id,
    })
      .populate(
        "coach",
        "fullName email"
      )
      .sort({
        evaluatedAt: -1,
        createdAt: -1,
      });

    // Load the student's recent class history.
    const recentClasses = await ClassOccurrence.find({
      student: studentId,
      _id: {
        $ne: occurrence._id,
      },
    })
      .sort({
        date: -1,
        startTime: -1,
      })
      .limit(5)
      .select(
        "date startTime endTime location status countedAsLesson skillFocus coachReview coachNotes nextClassFocus nextClassObjectives"
      );

    // Load all active coaches for the completion form.
    const coaches = await Coach.find({
      status: "active",
    })
      .select("fullName email phone")
      .sort({
        fullName: 1,
      });

    return NextResponse.json({
      success: true,

      occurrence,

      student: occurrence.student,

      booking: occurrence.booking,

      learningPlan: learningPlan || null,

      classPlanSnapshot: occurrence.classPlanSnapshot || null,

      assessments,

      evaluation: evaluation || null,

      recentClasses,

      coaches,
    });
  } catch (error: any) {
    console.error(
      "========== CLASS WORKSPACE ERROR =========="
    );

    console.error("Error name:", error?.name);
    console.error("Error message:", error?.message);
    console.error("Error stack:", error?.stack);

    console.error(
      "==========================================="
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error?.message ||
          "Failed to load class workspace.",
      },
      { status: 500 }
    );
  }
}
