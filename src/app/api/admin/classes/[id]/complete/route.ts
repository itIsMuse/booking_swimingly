
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDB } from "@/lib/db";
import Booking from "@/lib/models/Booking";
import ClassOccurrence from "@/lib/models/ClassOccurrence";
import ClassPlanSnapshot from "@/lib/models/ClassPlanSnapshot";
import ClassSkillAssessment from "@/lib/models/ClassSkillAssessment";
import Coach from "@/lib/models/Coach";
import CoachEvaluation from "@/lib/models/CoachEvaluation";
import LearningPlan from "@/lib/models/LearningPlan";
import Student from "@/lib/models/Student";
import StudentPackage from "@/lib/models/StudentPackage";
import { calculatePackageExpiry } from "@/lib/services/studentPackageService";

const VALID_STATUSES = [
  "not_started",
  "introduced",
  "developing",
  "achieved",
] as const;

const VALID_ACTIONS = [
  "progress",
  "repeat",
  "regress",
  "maintain",
] as const;

const VALID_PROGRESS = [
  "significant_progress",
  "good_progress",
  "steady_progress",
  "limited_progress",
  "regression",
] as const;

type AssessmentInput = {
  assessmentType: "skill" | "drill";
  skillKey: string;
  skillName?: string;
  drillKey?: string;
  drillName?: string;
  status: (typeof VALID_STATUSES)[number];
  coachObservation?: string;
  strengths?: string[];
  areasToImprove?: string[];
  recommendedAction?: (typeof VALID_ACTIONS)[number] | null;
  coachRecommendation?: string;
};

type EvaluationInput = {
  overallProgress: (typeof VALID_PROGRESS)[number];
  overallSummary: string;
  strengths?: string[];
  areasToImprove?: string[];
  currentFocus: string;
  currentFocusSkillKey?: string;
  currentFocusSkillName?: string;
  nextClassFocus: string;
  nextClassObjectives?: string[];
  recommendation: (typeof VALID_ACTIONS)[number];
  recommendationNotes?: string;
  studentVisible?: boolean;
};

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string")
  );
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export async function POST(
  request: NextRequest,
 { params }: { params: Promise<{ id: string }> }
) {
  let session: mongoose.ClientSession | null = null;

  try {
    await connectToDB();

   const { id: occurrenceId } = await params;

    if (!mongoose.Types.ObjectId.isValid(occurrenceId)) {
      return NextResponse.json(
        { message: "Invalid class occurrence ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    const coachId = body.coachId as string;
    const assessments = body.assessments as AssessmentInput[];
    const evaluation = body.evaluation as EvaluationInput;

    if (!mongoose.Types.ObjectId.isValid(coachId)) {
      return NextResponse.json(
        { message: "Please select a valid coach." },
        { status: 400 }
      );
    }

    if (!Array.isArray(assessments) || assessments.length === 0) {
      return NextResponse.json(
        { message: "At least one assessment is required." },
        { status: 400 }
      );
    }

    if (
      !evaluation ||
      !VALID_PROGRESS.includes(evaluation.overallProgress) ||
      !VALID_ACTIONS.includes(evaluation.recommendation) ||
      !isNonEmptyString(evaluation.overallSummary) ||
      !isNonEmptyString(evaluation.currentFocus) ||
      !isNonEmptyString(evaluation.nextClassFocus)
    ) {
      return NextResponse.json(
        { message: "Please complete the overall class evaluation." },
        { status: 400 }
      );
    }

    if (
      !isStringArray(evaluation.strengths ?? []) ||
      !isStringArray(evaluation.areasToImprove ?? []) ||
      !isStringArray(evaluation.nextClassObjectives ?? [])
    ) {
      return NextResponse.json(
        { message: "Evaluation lists contain invalid values." },
        { status: 400 }
      );
    }

    if (
      evaluation.studentVisible !== undefined &&
      typeof evaluation.studentVisible !== "boolean"
    ) {
      return NextResponse.json(
        { message: "Invalid student visibility setting." },
        { status: 400 }
      );
    }

    let hasSkillAssessment = false;

    for (const item of assessments) {
      if (
        !item ||
        !["skill", "drill"].includes(item.assessmentType) ||
        !isNonEmptyString(item.skillKey) ||
        !VALID_STATUSES.includes(item.status) ||
        !isStringArray(item.strengths ?? []) ||
        !isStringArray(item.areasToImprove ?? []) ||
        (item.recommendedAction != null &&
          !VALID_ACTIONS.includes(item.recommendedAction))
      ) {
        return NextResponse.json(
          { message: "One or more assessments contain invalid information." },
          { status: 400 }
        );
      }

      if (item.assessmentType === "skill") {
        hasSkillAssessment = true;
      }

      if (
        item.assessmentType === "drill" &&
        !isNonEmptyString(item.drillKey)
      ) {
        return NextResponse.json(
          { message: "Every drill assessment must have a drill key." },
          { status: 400 }
        );
      }
    }

    if (!hasSkillAssessment) {
      return NextResponse.json(
        { message: "At least one overall skill assessment is required." },
        { status: 400 }
      );
    }

    session = await mongoose.startSession();

    let completedResult: {
      occurrenceId: string;
      studentId: string;
      lessonsRemaining: number;
      lessonsCompleted: number;
    } | null = null;

    await session.withTransaction(async () => {
      // ---------------------------------
      // 1. LOAD CLASS OCCURRENCE
      // ---------------------------------

      const occurrence = await ClassOccurrence.findById(
        occurrenceId
      ).session(session);

      if (!occurrence) {
        throw new Error("CLASS_NOT_FOUND");
      }

      if (
        occurrence.status === "held" &&
        occurrence.countedAsLesson
      ) {
        throw new Error("CLASS_ALREADY_COMPLETED");
      }

      if (
        occurrence.status !== "scheduled" ||
        occurrence.countedAsLesson
      ) {
        throw new Error("CLASS_NOT_SCHEDULED");
      }

      if (!occurrence.classPlanSnapshot) {
        throw new Error("CLASS_NOT_PREPARED");
      }

      // ---------------------------------
      // 2. LOAD RELATED RECORDS
      // ---------------------------------

      const snapshot = await ClassPlanSnapshot.findById(
        occurrence.classPlanSnapshot
      ).session(session);

      if (!snapshot) {
        throw new Error("CLASS_PLAN_NOT_FOUND");
      }

      const student = await Student.findById(
        occurrence.student
      ).session(session);

      if (!student) {
        throw new Error("STUDENT_NOT_FOUND");
      }

      const booking = await Booking.findById(
        occurrence.booking
      ).session(session);

      if (!booking) {
        throw new Error("BOOKING_NOT_FOUND");
      }

      const coach = await Coach.findById(coachId).session(session);

      if (!coach || coach.status !== "active") {
        throw new Error("COACH_NOT_AVAILABLE");
      }

      const learningPlan = await LearningPlan.findOne({
        student: student._id,
        status: "active",
      }).session(session);

      if (!learningPlan) {
        throw new Error("LEARNING_PLAN_NOT_FOUND");
      }

      // ---------------------------------
      // 3. VALIDATE RELATIONSHIPS
      // ---------------------------------

      if (
        snapshot.student.toString() !== student._id.toString()
      ) {
        throw new Error("SNAPSHOT_STUDENT_MISMATCH");
      }

      if (
        booking.student.toString() !== student._id.toString()
      ) {
        throw new Error("BOOKING_STUDENT_MISMATCH");
      }

      if (booking.bookingStatus !== "confirmed") {
        throw new Error("BOOKING_NOT_CONFIRMED");
      }

      if (
        booking.classStatus !== "scheduled" ||
        booking.countedAsLesson
      ) {
        throw new Error("BOOKING_ALREADY_PROCESSED");
      }

      if (student.lessonsRemaining <= 0) {
        throw new Error("NO_LESSONS_REMAINING");
      }

      // ---------------------------------
      // 4. VALIDATE SNAPSHOT ASSESSMENTS
      // ---------------------------------

      const snapshotSkills = snapshot.skills ?? [];
      const snapshotDrills = snapshot.drills ?? [];

      const skillMap = new Map(
        snapshotSkills.map((skill: any) => [
          skill.skillKey,
          skill,
        ])
      );

      const drillMap = new Map(
        snapshotDrills.map((drill: any) => [
          `${drill.skillKey}:${drill.drillKey}`,
          drill,
        ])
      );

      const seenAssessments = new Set<string>();

      for (const item of assessments) {
        const skill = skillMap.get(item.skillKey);

        if (!skill) {
          throw new Error("ASSESSMENT_SKILL_NOT_IN_SNAPSHOT");
        }

        const key =
          item.assessmentType === "skill"
            ? `skill:${item.skillKey}`
            : `drill:${item.skillKey}:${item.drillKey}`;

        if (seenAssessments.has(key)) {
          throw new Error("DUPLICATE_ASSESSMENT");
        }

        seenAssessments.add(key);

        if (item.assessmentType === "drill") {
          const drill = drillMap.get(
            `${item.skillKey}:${item.drillKey}`
          );

          if (!drill) {
            throw new Error("ASSESSMENT_DRILL_NOT_IN_SNAPSHOT");
          }
        }
      }

      // ---------------------------------
      // 5. SAVE ASSESSMENTS
      // ---------------------------------

      const assessedSkillKeys = new Set<string>();
      const assessedAt = new Date();

      for (const item of assessments) {
        const skill: any = skillMap.get(item.skillKey);

        const drill: any =
          item.assessmentType === "drill"
            ? drillMap.get(
                `${item.skillKey}:${item.drillKey}`
              )
            : null;

        const filter: Record<string, any> = {
          classOccurrence: occurrence._id,
          assessmentType: item.assessmentType,
          skillKey: item.skillKey,
          drillKey:
            item.assessmentType === "drill"
              ? item.drillKey
              : "",
        };

        await ClassSkillAssessment.findOneAndUpdate(
          filter,
          {
            $set: {
              student: student._id,
              curriculum: snapshot.curriculum,
              curriculumVersion: snapshot.curriculumVersion,
              curriculumVersionNumber:
                snapshot.curriculumVersionNumber,
              skillName: skill.name,
              drillName: drill?.name ?? "",
              status: item.status,
              coachObservation: item.coachObservation ?? "",
              strengths: item.strengths ?? [],
              areasToImprove: item.areasToImprove ?? [],
              recommendedAction:
                item.recommendedAction ?? null,
              coachRecommendation:
                item.coachRecommendation ?? "",
              assessedBy: coach._id,
              assessedAt,
            },
          },
          {
            upsert: true,
            new: true,
            runValidators: true,
            session,
          }
        );

        if (item.assessmentType === "skill") {
          assessedSkillKeys.add(item.skillKey);
        }
      }

      // ---------------------------------
      // 6. UPDATE LEARNING PLAN
      // ---------------------------------

      for (const skillKey of assessedSkillKeys) {
        const item = assessments.find(
          (assessment) =>
            assessment.assessmentType === "skill" &&
            assessment.skillKey === skillKey
        );

        if (!item) continue;

        const skill: any = skillMap.get(skillKey);

        const progress: any = learningPlan.skills.find(
          (entry: any) => entry.skillKey === skillKey
        );

        if (!progress) {
          learningPlan.skills.push({
            skillKey,
            skillName: skill.name,
            status: item.status,
            lastAssessedAt: assessedAt,
            coachNote: item.coachObservation ?? "",
            assessmentCount: 1,
          });
        } else {
          progress.skillName = skill.name;
          progress.status = item.status;
          progress.lastAssessedAt = assessedAt;
          progress.coachNote = item.coachObservation ?? "";
          progress.assessmentCount =
            (progress.assessmentCount ?? 0) + 1;
        }
      }

     learningPlan.currentFocus = evaluation.currentFocus;
learningPlan.currentFocusSkillKey = evaluation.currentFocusSkillKey;
learningPlan.currentFocusSkillName = evaluation.currentFocusSkillName;

learningPlan.nextGoal = evaluation.nextClassFocus;
learningPlan.nextClassObjectives =
  evaluation.nextClassObjectives ?? [];

learningPlan.lastReviewedAt = new Date();
learningPlan.lastReviewedBy = coach._id;

      await learningPlan.save({ session });

      // ---------------------------------
      // 7. SAVE OVERALL EVALUATION
      // ---------------------------------

      await CoachEvaluation.findOneAndUpdate(
        { classOccurrence: occurrence._id },
        {
          $set: {
            student: student._id,
            coach: coach._id,
            overallProgress: evaluation.overallProgress,
            overallSummary: evaluation.overallSummary.trim(),
            strengths: evaluation.strengths ?? [],
            areasToImprove: evaluation.areasToImprove ?? [],
            currentFocus: evaluation.currentFocus,
            currentFocusSkillKey:
              evaluation.currentFocusSkillKey ?? "",
            currentFocusSkillName:
              evaluation.currentFocusSkillName ?? "",
            nextClassFocus: evaluation.nextClassFocus,
            nextClassObjectives:
              evaluation.nextClassObjectives ?? [],
            recommendation: evaluation.recommendation,
            recommendationNotes:
              evaluation.recommendationNotes ?? "",
            studentVisible: evaluation.studentVisible ?? true,
            evaluatedAt: assessedAt,
          },
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
          session,
        }
      );

      // ---------------------------------
      // 8. PREPARE CLASS SUMMARY
      // ---------------------------------

      const objectivesText = (
        evaluation.nextClassObjectives ?? []
      ).join("\n");

      const suggestedDrills = assessments
        .filter(
          (item) =>
            item.assessmentType === "drill" &&
            item.recommendedAction === "repeat"
        )
        .map((item) => item.drillName ?? item.drillKey ?? "");

      // ---------------------------------
      // 9. COMPLETE CLASS OCCURRENCE
      // ---------------------------------

      const claimedOccurrence =
        await ClassOccurrence.findOneAndUpdate(
          {
            _id: occurrence._id,
            status: "scheduled",
            countedAsLesson: false,
          },
          {
            $set: {
              status: "held",
              countedAsLesson: true,
              coach: coach._id,
              skillFocus: evaluation.currentFocus,
              coachReview: evaluation.overallSummary,
              coachNotes: evaluation.recommendationNotes ?? "",
              nextClassFocus: evaluation.nextClassFocus,
              nextClassObjectives: objectivesText,
              suggestedDrills,
            },
          },
          {
            new: true,
            runValidators: true,
            session,
          }
        );

      if (!claimedOccurrence) {
        throw new Error("CLASS_COMPLETION_CONFLICT");
      }

      // ---------------------------------
      // 10. UPDATE BOOKING
      // ---------------------------------

      const updatedBooking = await Booking.findOneAndUpdate(
        {
          _id: booking._id,
          bookingStatus: "confirmed",
          classStatus: "scheduled",
          countedAsLesson: false,
        },
        {
          $set: {
            classStatus: "held",
            countedAsLesson: true,
            skillFocus: evaluation.currentFocus,
            coachReview: evaluation.overallSummary,
            coachNotes: evaluation.recommendationNotes ?? "",
            nextClassFocus: evaluation.nextClassFocus,
            nextClassObjectives: objectivesText,
            suggestedDrills,
          },
        },
        {
          new: true,
          runValidators: true,
          session,
        }
      );

      if (!updatedBooking) {
        throw new Error("BOOKING_COMPLETION_CONFLICT");
      }

     // ---------------------------------
// ---------------------------------
// ---------------------------------
// 11. FIND AND VALIDATE ACTIVE PACKAGE
// ---------------------------------

let activePackage = await StudentPackage.findOne({
  studentId: student._id,
  status: "active",
}).session(session);

const now = new Date();

if (
  activePackage &&
  activePackage.expiresAt &&
  activePackage.expiresAt <= now
) {
  activePackage.status = "expired";
  await activePackage.save({ session });

  activePackage = null;
}

if (!activePackage) {
  const nextQueuedPackage = await StudentPackage.findOne({
    studentId: student._id,
    status: "queued",
  })
    .sort({ createdAt: 1 })
    .session(session);

  if (nextQueuedPackage) {
    const activationDate = new Date();

    nextQueuedPackage.status = "active";
    nextQueuedPackage.activatedAt = activationDate;
    nextQueuedPackage.expiresAt =
      calculatePackageExpiry(activationDate);

    await nextQueuedPackage.save({ session });

    activePackage = nextQueuedPackage;
  }
}

if (!activePackage) {
  throw new Error("NO_ACTIVE_PACKAGE_AVAILABLE");
}

if (activePackage.lessonsRemaining <= 0) {
  throw new Error("NO_LESSONS_REMAINING");
}

// ---------------------------------
// 12. DEDUCT LESSON FROM PACKAGE
// ---------------------------------

activePackage.lessonsRemaining -= 1;
activePackage.lessonsCompleted += 1;

let currentPackage = activePackage;

if (activePackage.lessonsRemaining === 0) {
  activePackage.status = "exhausted";

  await activePackage.save({ session });

  const nextPackage = await StudentPackage.findOne({
    studentId: student._id,
    status: "queued",
  })
    .sort({ createdAt: 1 })
    .session(session);

  if (nextPackage) {
    const activationDate = new Date();

    nextPackage.status = "active";
    nextPackage.activatedAt = activationDate;
    nextPackage.expiresAt =
      calculatePackageExpiry(activationDate);

    await nextPackage.save({ session });

    currentPackage = nextPackage;
  }
} else {
  await activePackage.save({ session });
}

// ---------------------------------
// 13. SYNCHRONIZE STUDENT COUNTERS
// ---------------------------------

const updatedStudent = await Student.findOneAndUpdate(
  {
    _id: student._id,
  },
  {
    $set: {
      lessonsRemaining: currentPackage.lessonsRemaining,
      lessonsCompleted: currentPackage.lessonsCompleted,
    },
  },
  {
    new: true,
    runValidators: true,
    session,
  }
);

if (!updatedStudent) {
  throw new Error("LESSON_DEDUCTION_FAILED");
}

completedResult = {
  occurrenceId: claimedOccurrence._id.toString(),
  studentId: updatedStudent._id.toString(),
  lessonsRemaining: currentPackage.lessonsRemaining,
  lessonsCompleted: currentPackage.lessonsCompleted,
};
    });

    return NextResponse.json(
      {
        message: "Class completed successfully.",
        data: completedResult,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Complete class error:", error);

    const errors: Record<string, string> = {
      CLASS_NOT_FOUND: "Class occurrence not found.",
      CLASS_ALREADY_COMPLETED: "This class has already been completed.",
      CLASS_NOT_SCHEDULED: "Only scheduled classes can be completed.",
      CLASS_NOT_PREPARED: "Prepare the class before completing it.",
      CLASS_PLAN_NOT_FOUND: "The class teaching guide could not be found.",
      STUDENT_NOT_FOUND: "Student not found.",
      BOOKING_NOT_FOUND: "The related booking could not be found.",
      BOOKING_STUDENT_MISMATCH: "The booking does not belong to this student.",
      SNAPSHOT_STUDENT_MISMATCH: "The teaching guide does not belong to this student.",
      BOOKING_NOT_CONFIRMED: "The booking must be approved before completion.",
      BOOKING_ALREADY_PROCESSED: "This booking has already been processed.",
      COACH_NOT_AVAILABLE: "The selected coach is not active or could not be found.",
      LEARNING_PLAN_NOT_FOUND: "The student's active learning plan could not be found.",
      NO_LESSONS_REMAINING: "This student has no lessons remaining.",
      ASSESSMENT_SKILL_NOT_IN_SNAPSHOT: "An assessed skill is not part of this class teaching guide.",
      ASSESSMENT_DRILL_NOT_IN_SNAPSHOT: "An assessed drill is not part of this class teaching guide.",
      DUPLICATE_ASSESSMENT: "The same skill or drill was assessed more than once.",
      CLASS_COMPLETION_CONFLICT: "This class was updated by another request. Refresh and try again.",
      BOOKING_COMPLETION_CONFLICT: "The booking was updated by another request. Refresh and try again.",
      LESSON_DEDUCTION_FAILED: "The lesson could not be deducted.",
    };

    const message =
      errors[error.message] ??
      "Unable to complete this class. No changes were committed.";

    const status =
      [
        "CLASS_ALREADY_COMPLETED",
        "CLASS_COMPLETION_CONFLICT",
        "BOOKING_COMPLETION_CONFLICT",
      ].includes(error.message)
        ? 409
        : [
              "CLASS_NOT_FOUND",
              "STUDENT_NOT_FOUND",
              "BOOKING_NOT_FOUND",
            ].includes(error.message)
          ? 404
          : 400;

    return NextResponse.json({ message }, { status });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
