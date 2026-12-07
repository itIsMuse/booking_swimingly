import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";

import Student from "@/lib/models/Student";
import LearningPlan from "@/lib/models/LearningPlan";
import ClassOccurrence from "@/lib/models/ClassOccurrence";
import ClassSkillAssessment from "@/lib/models/ClassSkillAssessment";
import CoachEvaluation from "@/lib/models/CoachEvaluation";

import "@/lib/models/Curriculum";
import "@/lib/models/CurriculumVersion";
import "@/lib/models/Booking";
import "@/lib/models/Coach";

export async function GET(req: Request) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");

    // =====================================================
    // NO STUDENT SELECTED
    // Return students for the coach to search/select
    // =====================================================

    if (!studentId) {
      const students = await Student.find({
        status: "active",
      })
        .select(
          "fullName email phone package lessonsCompleted lessonsRemaining scheduleType preferredLocation status"
        )
        .sort({ fullName: 1 })
        .lean();

      return NextResponse.json({
        success: true,
        students,
      });
    }

    // =====================================================
    // LOAD STUDENT
    // =====================================================

    const student = await Student.findById(studentId).lean();

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          error: "Student not found.",
        },
        { status: 404 }
      );
    }

    // =====================================================
    // LEARNING PLAN
    // =====================================================

    const learningPlan = await LearningPlan.findOne({
      student: studentId,
    })
      .populate("curriculum", "name slug pathway description")
      .populate(
        "curriculumVersion",
        "versionNumber status levels classPlans"
      )
      .populate("lastReviewedBy", "fullName email")
      .lean();

    // =====================================================
    // UPCOMING CLASSES
    // =====================================================

    const upcomingClasses = await ClassOccurrence.find({
      student: studentId,
      status: "scheduled",
    })
      .populate(
        "booking",
        "scheduleType bookingStatus location locationType locationAddress"
      )
      .populate("coach", "fullName email phone")
      .sort({
        date: 1,
        startTime: 1,
      })
      .limit(20)
      .lean();

    // =====================================================
    // RECENT CLASS HISTORY
    // =====================================================

    const recentClasses = await ClassOccurrence.find({
      student: studentId,
      status: {
        $in: ["held", "missed"],
      },
    })
      .populate(
        "booking",
        "scheduleType bookingStatus location locationType locationAddress"
      )
      .populate("coach", "fullName email phone")
      .sort({
        date: -1,
        startTime: -1,
      })
      .limit(10)
      .lean();

    // =====================================================
    // RECENT SKILL ASSESSMENTS
    // =====================================================

    const recentAssessments = await ClassSkillAssessment.find({
      student: studentId,
    })
      .sort({
        assessedAt: -1,
        createdAt: -1,
      })
      .limit(30)
      .lean();

    // =====================================================
    // LATEST COACH EVALUATION
    // =====================================================

    const latestEvaluation = await CoachEvaluation.findOne({
      student: studentId,
    })
      .populate("coach", "fullName email phone")
      .sort({
        evaluatedAt: -1,
      })
      .lean();

    // =====================================================
    // RESPONSE
    // =====================================================

    return NextResponse.json({
      success: true,

      student,

      learningPlan,

      upcomingClasses,

      recentClasses,

      recentAssessments,

      latestEvaluation,
    });
  } catch (error: any) {
    console.error(
      "========== COACH WORKSPACE ERROR =========="
    );
    console.error(error);
    console.error("===========================================");

    return NextResponse.json(
      {
        success: false,
        error:
          error?.message ||
          "Failed to load coach workspace.",
      },
      { status: 500 }
    );
  }
}