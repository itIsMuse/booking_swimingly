
import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectToDB } from "@/lib/db";
import ClassOccurrence from "@/lib/models/ClassOccurrence";
import LearningPlan from "@/lib/models/LearningPlan";
import CurriculumVersion from "@/lib/models/CurriculumVersion";
import ClassPlanSnapshot from "@/lib/models/ClassPlanSnapshot";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function POST(
  req: Request,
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

    const body = await req.json().catch(() => ({}));

    const coachOverrides =
      typeof body.coachOverrides === "string"
        ? body.coachOverrides.trim()
        : "";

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

    if (occurrence.status !== "scheduled") {
      return NextResponse.json(
        {
          success: false,
          error: "Only scheduled classes can be prepared.",
        },
        { status: 400 }
      );
    }

    if (occurrence.classPlanSnapshot) {
      const existingSnapshot =
        await ClassPlanSnapshot.findById(
          occurrence.classPlanSnapshot
        );

      if (existingSnapshot) {
        return NextResponse.json({
          success: true,
          message: "Class plan has already been prepared.",
          occurrence,
          snapshot: existingSnapshot,
        });
      }
    }

    const learningPlan = await LearningPlan.findOne({
      student: occurrence.student,
    });

    if (!learningPlan) {
      return NextResponse.json(
        {
          success: false,
          error: "This student does not have a learning plan yet.",
        },
        { status: 400 }
      );
    }

    const curriculumVersion =
      await CurriculumVersion.findOne({
        _id: learningPlan.curriculumVersion,
        curriculum: learningPlan.curriculum,
      });

    if (!curriculumVersion) {
      return NextResponse.json(
        {
          success: false,
          error: "The student's curriculum version could not be found.",
        },
        { status: 404 }
      );
    }

    const classNumber = learningPlan.currentClassNumber;

    if (!classNumber || classNumber < 1) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The student's learning plan does not have a valid current class number.",
        },
        { status: 400 }
      );
    }

    const classPlan = curriculumVersion.classPlans.find(
      (plan: any) => plan.classNumber === classNumber
    );

    if (!classPlan) {
      return NextResponse.json(
        {
          success: false,
          error: `Class ${classNumber} could not be found in curriculum version ${curriculumVersion.versionNumber}.`,
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // RESOLVE SKILLS USED IN THIS CLASS
    // ---------------------------------

    const requiredSkillKeys = new Set<string>([
      ...(classPlan.revisionSkillKeys || []),
      ...(classPlan.newSkillKeys || []),
      ...(classPlan.drills || []).map(
        (drill: any) => drill.skillKey
      ),
    ]);

    const snapshotSkills: any[] = [];

    for (const skillKey of requiredSkillKeys) {
      let foundSkill: any = null;

      for (const level of curriculumVersion.levels) {
        const skill = level.skills.find(
          (item: any) => item.skillKey === skillKey
        );

        if (skill) {
          foundSkill = skill;
          break;
        }
      }

      if (!foundSkill) {
        return NextResponse.json(
          {
            success: false,
            error: `Skill "${skillKey}" could not be found in the curriculum.`,
          },
          { status: 400 }
        );
      }

      snapshotSkills.push({
        skillKey: foundSkill.skillKey,
        name: foundSkill.name,
        description: foundSkill.description || "",
        coachingCues: foundSkill.coachingCues || [],
        achievementStandard:
          foundSkill.achievementStandard || [],
      });
    }

    // ---------------------------------
    // RESOLVE CLASS DRILLS
    // ---------------------------------

    const snapshotDrills: any[] = [];

    for (const plannedDrill of classPlan.drills || []) {
      let foundDrill: any = null;

      for (const level of curriculumVersion.levels) {
        for (const skill of level.skills) {
          if (skill.skillKey !== plannedDrill.skillKey) {
            continue;
          }

          const drill = skill.drills.find(
            (item: any) =>
              item.drillKey === plannedDrill.drillKey
          );

          if (!drill) continue;

          foundDrill = {
            skillKey: skill.skillKey,
            drillKey: drill.drillKey,
            order: plannedDrill.order,
            name: drill.name,
            instructions: drill.instructions,
            equipment: drill.equipment || [],
            coachingCues: drill.coachingCues || [],
            progressionGoal: drill.progressionGoal || "",
            achievementCriteria:
              drill.achievementCriteria || [],
            notes: drill.notes || "",
          };

          break;
        }

        if (foundDrill) break;
      }

      if (!foundDrill) {
        return NextResponse.json(
          {
            success: false,
            error: `Drill "${plannedDrill.drillKey}" for skill "${plannedDrill.skillKey}" could not be found in the curriculum.`,
          },
          { status: 400 }
        );
      }

      snapshotDrills.push(foundDrill);
    }

    // ---------------------------------
    // CREATE SNAPSHOT
    // ---------------------------------

    const snapshot = await ClassPlanSnapshot.create({
      curriculum: learningPlan.curriculum,
      curriculumVersion: learningPlan.curriculumVersion,
      curriculumVersionNumber:
        learningPlan.curriculumVersionNumber,
      student: occurrence.student,
      booking: occurrence.booking,
      classNumber: classPlan.classNumber,
      title: classPlan.title,
      objective: classPlan.objective,
      revisionSkillKeys: classPlan.revisionSkillKeys || [],
      newSkillKeys: classPlan.newSkillKeys || [],
      skills: snapshotSkills,
      drills: snapshotDrills,
      expectedOutcome: classPlan.expectedOutcome || [],
      coachOverrides,
    });

    // ---------------------------------
    // ATTACH SNAPSHOT TO OCCURRENCE
    // ---------------------------------

    occurrence.classPlanSnapshot = snapshot._id;
    await occurrence.save();

    return NextResponse.json({
      success: true,
      message: "Class plan prepared successfully.",
      occurrence,
      snapshot,
    });
  } catch (error: any) {
    console.error("Class preparation error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error.message || "Failed to prepare class plan.",
      },
      { status: 500 }
    );
  }
}
