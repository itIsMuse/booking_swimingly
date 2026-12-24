import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import StudentPackage from "@/lib/models/StudentPackage";
import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";
import Booking from "@/lib/models/Booking";
import ClassOccurrence from "@/lib/models/ClassOccurrence";
import LearningPlan from "@/lib/models/LearningPlan";
import ClassSkillAssessment from "@/lib/models/ClassSkillAssessment";
import CoachEvaluation from "@/lib/models/CoachEvaluation";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid student ID.",
        },
        { status: 400 }
      );
    }

    // 1. GET STUDENT PROFILE
    const student = await Student.findById(id).select(
      "fullName email phone package lessonsCompleted lessonsRemaining paymentStatus scheduleType preferredLocation status createdAt"
    );

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          message: "Student not found.",
        },
        { status: 404 }
      );
    }

    // 2. GET STUDENT'S CURRENT PACKAGE

let studentPackage = await StudentPackage.findOne({
  studentId: student._id,
  status: "active",
}).select(
  "totalLessons lessonsCompleted lessonsRemaining status activatedAt expiresAt"
);

// If there is no active package, get the next queued package
if (!studentPackage) {
  studentPackage = await StudentPackage.findOne({
    studentId: student._id,
    status: "queued",
  })
    .sort({ createdAt: 1 })
    .select(
      "totalLessons lessonsCompleted lessonsRemaining status activatedAt expiresAt"
    );
}

// If there is no active or queued package, get the most recent
// expired or exhausted package for the dashboard status
if (!studentPackage) {
  studentPackage = await StudentPackage.findOne({
    studentId: student._id,
    status: { $in: ["expired", "exhausted"] },
  })
    .sort({ createdAt: -1 })
    .select(
      "totalLessons lessonsCompleted lessonsRemaining status activatedAt expiresAt"
    );
}

    // 2. GET ALL STUDENT BOOKINGS
    const bookings = await Booking.find({
      student: id,
    }).sort({
      createdAt: -1,
    });

    // 3. GET ALL CLASS OCCURRENCES
    const classes = await ClassOccurrence.find({
      student: id,
    })
      .populate("coach", "fullName email")
      .populate("booking")
      .sort({
        date: -1,
        startTime: -1,
      });

    // 4. GET STUDENT LEARNING PLAN
    const learningPlan = await LearningPlan.findOne({
      student: id,
    }).populate("lastReviewedBy", "fullName");

    // 5. GET SKILL AND DRILL ASSESSMENTS
    const assessments = await ClassSkillAssessment.find({
      student: id,
    })
      .populate("assessedBy", "fullName")
      .sort({
        assessedAt: -1,
      });

    // 6. GET STUDENT-VISIBLE COACH EVALUATIONS
    const evaluations = await CoachEvaluation.find({
      student: id,
      studentVisible: true,
    })
      .populate("coach", "fullName")
      .populate("classOccurrence")
      .sort({
        evaluatedAt: -1,
      });

    return NextResponse.json({
      success: true,
     data: {
  student,
  studentPackage,
  bookings,
  classes,
  learningPlan,
  assessments,
  evaluations,
},
    });
  } catch (error: any) {
    console.error("Student dashboard API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to load student dashboard.",
      },
      { status: 500 }
    );
  }
}