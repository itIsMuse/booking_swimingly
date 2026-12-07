
import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectToDB } from "@/lib/db";
import ClassOccurrence from "@/lib/models/ClassOccurrence";
import ClassPlanSnapshot from "@/lib/models/ClassPlanSnapshot";
import ClassSkillAssessment from "@/lib/models/ClassSkillAssessment";
import LearningPlan from "@/lib/models/LearningPlan";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

const VALID_STATUSES = [
  "not_started",
  "introduced",
  "developing",
  "achieved",
];

const VALID_ACTIONS = [
  "progress",
  "repeat",
  "regress",
  "maintain",
];

// ---------------------------------
// GET CLASS ASSESSMENTS
// ---------------------------------

export async function GET(
  _req: Request,
  { params }: RouteParams
) {
  try {
    await connectToDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid class occurrence ID.",
        },
        { status: 400 }
      );
    }

    const occurrence = await ClassOccurrence.findById(id);

    if (!occurrence) {
      return NextResponse.json(
        {
          success: false,
          error: "Class occurrence not found.",
        },
        { status: 404 }
      );
    }

    const assessments = await ClassSkillAssessment.find({
      classOccurrence: occurrence._id,
    }).sort({
      createdAt: 1,
    });

    return NextResponse.json({
      success: true,
      assessments,
    });
  } catch (error: any) {
    console.error("Failed to fetch class assessments:", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to load assessments.",
      },
      { status: 500 }
    );
  }
}

// ---------------------------------
// SAVE CLASS ASSESSMENTS
// ---------------------------------

export async function POST(
  req: Request,
  { params }: RouteParams
) {
  try {
    await connectToDB();

    const { id } = await params;
    const body = await req.json();

    // ---------------------------------
    // 1. VALIDATE CLASS OCCURRENCE ID
    // ---------------------------------

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid class occurrence ID.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 2. FIND CLASS OCCURRENCE
    // ---------------------------------

    const occurrence = await ClassOccurrence.findById(id);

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
    // 3. CHECK CLASS STATUS
    // ---------------------------------

    if (occurrence.status === "cancelled") {
      return NextResponse.json(
        {
          success: false,
          error: "Assessments cannot be added to a cancelled class.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 4. REQUIRE CLASS PLAN SNAPSHOT
    // ---------------------------------

    if (!occurrence.classPlanSnapshot) {
      return NextResponse.json(
        {
          success: false,
          error:
            "This class has not been prepared yet. Generate the class plan first.",
        },
        { status: 400 }
      );
    }

    const snapshot = await ClassPlanSnapshot.findById(
      occurrence.classPlanSnapshot
    );

    if (!snapshot) {
      return NextResponse.json(
        {
          success: false,
          error: "Class plan snapshot could not be found.",
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // 5. FIND STUDENT LEARNING PLAN
    // ---------------------------------

    const learningPlan = await LearningPlan.findOne({
      student: occurrence.student,
    });

    if (!learningPlan) {
      return NextResponse.json(
        {
          success: false,
          error: "The student's learning plan could not be found.",
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // 6. VALIDATE REQUEST BODY
    // ---------------------------------

    if (!Array.isArray(body.assessments)) {
      return NextResponse.json(
        {
          success: false,
          error: "assessments must be an array.",
        },
        { status: 400 }
      );
    }

    if (body.assessments.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "At least one assessment is required.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // 7. VALIDATE ALL ASSESSMENTS
    // BEFORE SAVING ANYTHING
    // ---------------------------------

    const validatedAssessments: any[] = [];

    for (const item of body.assessments) {
      if (!item.skillKey) {
        return NextResponse.json(
          {
            success: false,
            error: "Every assessment must have a skillKey.",
          },
          { status: 400 }
        );
      }

      if (!VALID_STATUSES.includes(item.status)) {
        return NextResponse.json(
          {
            success: false,
            error: `Invalid assessment status for ${item.skillKey}.`,
          },
          { status: 400 }
        );
      }

      if (
        item.recommendedAction &&
        !VALID_ACTIONS.includes(item.recommendedAction)
      ) {
        return NextResponse.json(
          {
            success: false,
            error: `Invalid recommended action for ${item.skillKey}.`,
          },
          { status: 400 }
        );
      }

      // Find the skill in the snapshot.

      const skill = snapshot.skills?.find(
        (entry: any) => entry.skillKey === item.skillKey
      );

      if (!skill) {
        return NextResponse.json(
          {
            success: false,
            error: `Skill "${item.skillKey}" is not part of this class plan.`,
          },
          { status: 400 }
        );
      }

      // Determine assessment type.

      const isDrillAssessment = Boolean(item.drillKey);

      let drill = null;

      if (isDrillAssessment) {
        drill = snapshot.drills?.find(
          (entry: any) =>
            entry.drillKey === item.drillKey &&
            entry.skillKey === item.skillKey
        );

        if (!drill) {
          return NextResponse.json(
            {
              success: false,
              error: `Drill "${item.drillKey}" does not belong to skill "${item.skillKey}" in this class plan.`,
            },
            { status: 400 }
          );
        }
      }

      validatedAssessments.push({
        item,
        skill,
        drill,
        assessmentType: isDrillAssessment ? "drill" : "skill",
      });
    }

    // ---------------------------------
    // 8. SAVE ASSESSMENTS
    // ---------------------------------

    const results: any[] = [];

    // Track skill assessments separately.
    // Drill assessments must not update the Learning Plan.

    const assessedSkillKeys = new Set<string>();

    for (const entry of validatedAssessments) {
      const { item, skill, drill, assessmentType } = entry;

      const drillKey = drill?.drillKey || "";

      const filter: any = {
        classOccurrence: occurrence._id,
        student: occurrence.student,
        assessmentType,
        skillKey: skill.skillKey,
        drillKey,
      };

      const assessment = await ClassSkillAssessment.findOneAndUpdate(
        filter,
        {
          $set: {
            curriculum: snapshot.curriculum,
            curriculumVersion: snapshot.curriculumVersion,
            curriculumVersionNumber: snapshot.curriculumVersionNumber,

            assessmentType,

            skillKey: skill.skillKey,
            skillName: skill.name,

            drillKey,
            drillName: drill?.name || "",

            status: item.status,

            coachObservation: item.coachObservation || "",

            strengths: Array.isArray(item.strengths)
              ? item.strengths
              : [],

            areasToImprove: Array.isArray(item.areasToImprove)
              ? item.areasToImprove
              : [],

            recommendedAction: item.recommendedAction || null,

            coachRecommendation: item.coachRecommendation || "",

            assessedBy: item.assessedBy || null,

            assessedAt: new Date(),
          },
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
        }
      );

      results.push(assessment);

      // Only overall skill assessments update
      // the student's Learning Plan.

      if (assessmentType === "skill") {
        assessedSkillKeys.add(skill.skillKey);
      }
    }

    // ---------------------------------
    // 9. UPDATE LEARNING PLAN
    // ---------------------------------

    const reviewDate = new Date();

    for (const skillKey of assessedSkillKeys) {
      const skillAssessment = validatedAssessments.find(
        (entry) =>
          entry.assessmentType === "skill" &&
          entry.skill.skillKey === skillKey
      );

      if (!skillAssessment) continue;

      const { item, skill } = skillAssessment;

      // Count all saved overall skill assessments
      // for this student and skill.

      const assessmentCount =
        await ClassSkillAssessment.countDocuments({
          student: occurrence.student,
          skillKey,
          assessmentType: "skill",
        });

      // Prepare coach notes.

      const coachNotes = [
        item.coachObservation,
        item.coachRecommendation,
      ]
        .filter(
          (note: any) =>
            typeof note === "string" && note.trim().length > 0
        )
        .join("\n\n");

      // Find existing skill progress.

      const existingSkillIndex = learningPlan.skills.findIndex(
        (progress: any) => progress.skillKey === skillKey
      );

      if (existingSkillIndex >= 0) {
        // Update existing skill progress.

        learningPlan.skills[existingSkillIndex].skillName =
          skill.name;

        learningPlan.skills[existingSkillIndex].status =
          item.status;

        learningPlan.skills[existingSkillIndex].lastAssessedAt =
          reviewDate;

        learningPlan.skills[existingSkillIndex].assessmentCount =
          assessmentCount;

        if (coachNotes) {
          learningPlan.skills[existingSkillIndex].coachNote =
            coachNotes;
        }
      } else {
        // Add the skill if it is not already
        // recorded in the Learning Plan.

        learningPlan.skills.push({
          skillKey: skill.skillKey,
          skillName: skill.name,
          status: item.status,
          lastAssessedAt: reviewDate,
          coachNote: coachNotes,
          assessmentCount,
        });
      }

      // Update the current learning focus only
      // when the skill is still being developed.

      if (
        item.status === "introduced" ||
        item.status === "developing"
      ) {
        learningPlan.currentFocus = skill.name;
        learningPlan.currentFocusSkillKey = skill.skillKey;
        learningPlan.currentFocusSkillName = skill.name;
      }
    }

    // ---------------------------------
    // 10. UPDATE LEARNING PLAN REVIEW
    // ---------------------------------

    learningPlan.lastReviewedAt = reviewDate;

    await learningPlan.save();

    // ---------------------------------
    // 11. MARK CLASS AS ASSESSED
    // ---------------------------------

    occurrence.skillsAssessed = true;

    await occurrence.save();

    // ---------------------------------
    // 12. RETURN RESULTS
    // ---------------------------------

    return NextResponse.json({
      success: true,
      message:
        "Class assessments saved and Learning Plan updated successfully.",
      assessments: results,
      learningPlanUpdated: true,
    });
  } catch (error: any) {
    console.error("Class assessment error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error.message || "Failed to save class assessments.",
      },
      { status: 500 }
    );
  }
}
