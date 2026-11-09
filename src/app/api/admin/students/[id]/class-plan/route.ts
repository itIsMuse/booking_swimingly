import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectToDB } from "@/lib/db";
import Student from "@/lib/models/Student";
import LearningPlan from "@/lib/models/LearningPlan";
import CurriculumVersion from "@/lib/models/CurriculumVersion";
import ClassPlanSnapshot from "@/lib/models/ClassPlanSnapshot";
import Booking from "@/lib/models/Booking";


// ---------------------------------
// GENERATE CLASS PLAN SNAPSHOT
// ---------------------------------

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid student ID.",
        },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));

    await connectToDB();

    // ---------------------------------
    // FIND STUDENT
    // ---------------------------------

    const student = await Student.findById(id);

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          error: "Student not found.",
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // FIND LEARNING PLAN
    // ---------------------------------

    const learningPlan = await LearningPlan.findOne({
      student: student._id,
    });

    if (!learningPlan) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Student does not have a learning plan yet.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // FIND CURRICULUM VERSION
    // ---------------------------------

    const curriculumVersion =
      await CurriculumVersion.findOne({
        _id: learningPlan.curriculumVersion,
        curriculum: learningPlan.curriculum,
      });

    if (!curriculumVersion) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The curriculum version assigned to this student could not be found.",
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // DETERMINE CLASS NUMBER
    // ---------------------------------

    const classNumber =
      body.classNumber ??
      learningPlan.currentClassNumber;

    if (
      typeof classNumber !== "number" ||
      classNumber < 1
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "A valid class number is required.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------
    // FIND CURRICULUM CLASS PLAN
    // ---------------------------------

    const classPlan =
      curriculumVersion.classPlans.find(
        (plan) =>
          plan.classNumber === classNumber
      );

    if (!classPlan) {
      return NextResponse.json(
        {
          success: false,
          error:
            `Class ${classNumber} does not exist in curriculum version ${curriculumVersion.versionNumber}.`,
        },
        { status: 404 }
      );
    }

    // ---------------------------------
    // OPTIONAL BOOKING
    // ---------------------------------

    let bookingId = null;

    if (body.bookingId) {
      if (
        !mongoose.Types.ObjectId.isValid(
          body.bookingId
        )
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid booking ID.",
          },
          { status: 400 }
        );
      }

      const booking = await Booking.findOne({
        _id: body.bookingId,
        student: student._id,
      });

      if (!booking) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Booking not found for this student.",
          },
          { status: 404 }
        );
      }

      bookingId = booking._id;
    }

    // ---------------------------------
    // BUILD SNAPSHOT DRILLS
    // ---------------------------------
    // The class plan stores skillKey + drillKey.
    //
    // We resolve those keys against the
    // curriculum version and copy the actual
    // drill content into the snapshot.

    const snapshotDrills: any[] = [];

    for (const plannedDrill of classPlan.drills) {
      let foundDrill: any = null;

      for (const level of curriculumVersion.levels) {
        for (const skill of level.skills) {
          if (
            skill.skillKey ===
            plannedDrill.skillKey
          ) {
            const drill =
              skill.drills.find(
                (item) =>
                  item.drillKey ===
                  plannedDrill.drillKey
              );

            if (drill) {
              foundDrill = {
                skillKey: skill.skillKey,
                drillKey: drill.drillKey,
                order: plannedDrill.order,
                name: drill.name,
                instructions:
                  drill.instructions,
                equipment:
                  drill.equipment,
                coachingCues:
                  drill.coachingCues,
                progressionGoal:
                  drill.progressionGoal,
                achievementCriteria:
                  drill.achievementCriteria,
                notes: drill.notes || "",
              };

              break;
            }
          }
        }

        if (foundDrill) {
          break;
        }
      }

      if (!foundDrill) {
        return NextResponse.json(
          {
            success: false,
            error:
              `Drill ${plannedDrill.drillKey} for skill ${plannedDrill.skillKey} could not be found in the curriculum version.`,
          },
          { status: 400 }
        );
      }

      snapshotDrills.push(foundDrill);
    }

    // ---------------------------------
    // PREVENT DUPLICATE SNAPSHOTS
    // ---------------------------------
    // If a booking was supplied, don't
    // accidentally create two snapshots
    // for the same booking.

    if (bookingId) {
      const existingSnapshot =
        await ClassPlanSnapshot.findOne({
          booking: bookingId,
        });

      if (existingSnapshot) {
        return NextResponse.json({
          success: true,
          message:
            "A class plan snapshot already exists for this booking.",
          snapshot: existingSnapshot,
        });
      }
    }

    // ---------------------------------
    // CREATE SNAPSHOT
    // ---------------------------------

    const snapshot =
      await ClassPlanSnapshot.create({
        curriculum:
          learningPlan.curriculum,

        curriculumVersion:
          learningPlan.curriculumVersion,

        curriculumVersionNumber:
          learningPlan.curriculumVersionNumber,

        student: student._id,

        booking: bookingId,

        classNumber: classPlan.classNumber,

        title: classPlan.title,

        objective: classPlan.objective,

        revisionSkillKeys:
          classPlan.revisionSkillKeys,

        newSkillKeys:
          classPlan.newSkillKeys,

        drills: snapshotDrills,

        expectedOutcome:
          classPlan.expectedOutcome,

        coachOverrides:
          body.coachOverrides || "",
      });

    return NextResponse.json(
      {
        success: true,
        message:
          "Class plan snapshot created successfully.",

        snapshot,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Failed to generate class plan snapshot:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          "Failed to generate class plan.",
      },
      { status: 500 }
    );
  }
}