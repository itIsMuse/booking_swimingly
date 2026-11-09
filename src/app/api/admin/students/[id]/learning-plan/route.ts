import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";
import LearningPlan from "@/lib/models/LearningPlan";
import Curriculum from "@/lib/models/Curriculum";
import CurriculumVersion from "@/lib/models/CurriculumVersion";


// ---------------------------------
// GET LEARNING PLAN
// ---------------------------------

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid student ID",
        },
        { status: 400 }
      );
    }

    await connectToDB();

    const student = await Student.findById(id);

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          error: "Student not found",
        },
        { status: 404 }
      );
    }

    const learningPlan = await LearningPlan.findOne({
      student: id,
    })
      .populate("curriculum")
      .populate("curriculumVersion")
      .populate("lastReviewedBy", "fullName email");

    if (!learningPlan) {
      return NextResponse.json(
        {
          success: true,
          learningPlan: null,
          message: "Student does not have a learning plan yet.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      success: true,
      learningPlan,
    });
  } catch (error) {
    console.error("Failed to fetch learning plan:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load learning plan",
      },
      { status: 500 }
    );
  }
}


// ---------------------------------
// CREATE / UPDATE LEARNING PLAN
// ---------------------------------

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid student ID",
        },
        { status: 400 }
      );
    }

    const body = await request.json();

    await connectToDB();

    // ---------------------------------
    // FIND STUDENT
    // ---------------------------------

    const student = await Student.findById(id);

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          error: "Student not found",
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // REQUIRED CURRICULUM
    // ---------------------------------

    const {
      curriculumId,
      curriculumVersionId,
      currentClassNumber,
      currentFocus,
      currentFocusSkillKey,
      currentFocusSkillName,
      nextGoal,
      nextGoalSkillKey,
      nextGoalSkillName,
      coachOverride,
      status,
    } = body;

    if (
      !curriculumId ||
      !mongoose.Types.ObjectId.isValid(curriculumId)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "A valid curriculumId is required.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // FIND CURRICULUM
    // ---------------------------------

    const curriculum = await Curriculum.findById(curriculumId);

    if (!curriculum) {
      return NextResponse.json(
        {
          success: false,
          error: "Curriculum not found.",
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // FIND CURRICULUM VERSION
    // ---------------------------------

    let curriculumVersion;

    if (curriculumVersionId) {
      if (
        !mongoose.Types.ObjectId.isValid(
          curriculumVersionId
        )
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid curriculumVersionId.",
          },
          { status: 400 }
        );
      }

      curriculumVersion =
        await CurriculumVersion.findOne({
          _id: curriculumVersionId,
          curriculum: curriculum._id,
        });
    } else if (curriculum.activeVersion) {
      curriculumVersion =
        await CurriculumVersion.findOne({
          _id: curriculum.activeVersion,
          curriculum: curriculum._id,
        });
    }

    if (!curriculumVersion) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No curriculum version found. Publish a curriculum version first.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // BUILD SKILL PROGRESS
    // ---------------------------------
    // If this is a new learning plan,
    // initialize every skill as not_started.

    const existingPlan = await LearningPlan.findOne({
      student: student._id,
    });

    let skills = existingPlan?.skills || [];

    if (!existingPlan) {
      skills = [];

      for (const level of curriculumVersion.levels) {
        for (const skill of level.skills) {
          skills.push({
            skillKey: skill.skillKey,
            skillName: skill.name,
            status: "not_started",
            assessmentCount: 0,
          });
        }
      }
    }

    // ---------------------------------
    // CURRENT CLASS
    // ---------------------------------

    const classNumber =
      typeof currentClassNumber === "number" &&
      currentClassNumber >= 1
        ? currentClassNumber
        : existingPlan?.currentClassNumber || 1;

    // ---------------------------------
    // FIND CURRENT LEVEL
    // ---------------------------------

    let currentLevel =
      curriculumVersion.levels.find(
        (level) => {
          return level.skills.some(
            (skill) => {
              if (currentFocusSkillKey) {
                return (
                  skill.skillKey ===
                  currentFocusSkillKey
                );
              }

              return false;
            }
          );
        }
      ) || curriculumVersion.levels[0];

    // ---------------------------------
    // CREATE / UPDATE
    // ---------------------------------

    const learningPlan =
      await LearningPlan.findOneAndUpdate(
        {
          student: student._id,
        },
        {
          $set: {
            student: student._id,

            curriculum: curriculum._id,

            curriculumVersion:
              curriculumVersion._id,

            curriculumVersionNumber:
              curriculumVersion.versionNumber,

            currentClassNumber: classNumber,

            currentLevelKey:
              currentLevel?.levelKey || "",

            currentLevelName:
              currentLevel?.name || "",

            currentFocus:
              currentFocus ??
              existingPlan?.currentFocus ??
              "",

            currentFocusSkillKey:
              currentFocusSkillKey ??
              existingPlan?.currentFocusSkillKey ??
              "",

            currentFocusSkillName:
              currentFocusSkillName ??
              existingPlan?.currentFocusSkillName ??
              "",

            nextGoal:
              nextGoal ??
              existingPlan?.nextGoal ??
              "",

            nextGoalSkillKey:
              nextGoalSkillKey ??
              existingPlan?.nextGoalSkillKey ??
              "",

            nextGoalSkillName:
              nextGoalSkillName ??
              existingPlan?.nextGoalSkillName ??
              "",

            skills,

            coachOverride:
              coachOverride ??
              existingPlan?.coachOverride ??
              "",

            status:
              status ||
              existingPlan?.status ||
              "active",
          },
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
        }
      );

    // ---------------------------------
    // UPDATE STUDENT SUMMARY
    // ---------------------------------
    // Keep the existing Student.learningPlan
    // fields synchronized for the current
    // dashboard.

    student.learningPlan = {
      currentSkill:
        currentFocusSkillName ??
        existingPlan?.currentFocusSkillName ??
        "",

      learningGoal:
        nextGoal ??
        existingPlan?.nextGoal ??
        "",

      currentFocus:
        currentFocus ??
        existingPlan?.currentFocus ??
        "",

      nextClassFocus:
        currentFocus ??
        existingPlan?.currentFocus ??
        "",

      nextClassObjectives:
        nextGoal ??
        existingPlan?.nextGoal ??
        "",
    };

    await student.save();

    return NextResponse.json({
      success: true,
      message: existingPlan
        ? "Learning plan updated successfully."
        : "Learning plan created successfully.",

      learningPlan,
    });
  } catch (error) {
    console.error(
      "Failed to create/update learning plan:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Failed to save learning plan.",
      },
      { status: 500 }
    );
  }
}