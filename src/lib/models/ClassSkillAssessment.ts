import mongoose, { Schema, models, model, Model } from "mongoose";

export type SkillAssessmentStatus =
  | "not_started"
  | "introduced"
  | "developing"
  | "achieved";

export type AssessmentType =
  | "skill"
  | "drill";

export interface IClassSkillAssessment {
  classOccurrence: mongoose.Types.ObjectId;
  student: mongoose.Types.ObjectId;

  // ---------------------------------
  // CURRICULUM REFERENCE
  // ---------------------------------

  curriculum: mongoose.Types.ObjectId;

  curriculumVersion: mongoose.Types.ObjectId;

  curriculumVersionNumber: number;

  // ---------------------------------
  // SKILL / DRILL
  // ---------------------------------

  assessmentType: AssessmentType;

  skillKey: string;
  skillName: string;

  drillKey?: string;
  drillName?: string;

  // ---------------------------------
  // ASSESSMENT
  // ---------------------------------

  status: SkillAssessmentStatus;

  coachObservation?: string;

  strengths: string[];

  areasToImprove: string[];

  // ---------------------------------
  // COACH DECISION
  // ---------------------------------

  recommendedAction?:
    | "progress"
    | "repeat"
    | "regress"
    | "maintain";

  coachRecommendation?: string;

  assessedBy?: mongoose.Types.ObjectId;

  assessedAt?: Date;
}

const ClassSkillAssessmentSchema =
  new Schema<IClassSkillAssessment>(
    {
      // ---------------------------------
      // CLASS
      // ---------------------------------

      classOccurrence: {
        type: Schema.Types.ObjectId,
        ref: "ClassOccurrence",
        required: true,
      },

      // ---------------------------------
      // STUDENT
      // ---------------------------------

      student: {
        type: Schema.Types.ObjectId,
        ref: "Student",
        required: true,
      },

      // ---------------------------------
      // CURRICULUM
      // ---------------------------------

      curriculum: {
        type: Schema.Types.ObjectId,
        ref: "Curriculum",
        required: true,
      },

      curriculumVersion: {
        type: Schema.Types.ObjectId,
        ref: "CurriculumVersion",
        required: true,
      },

      curriculumVersionNumber: {
        type: Number,
        required: true,
      },

      // ---------------------------------
      // ASSESSMENT TYPE
      // ---------------------------------

      assessmentType: {
        type: String,
        enum: ["skill", "drill"],
        required: true,
      },

      // ---------------------------------
      // SKILL
      // ---------------------------------

      skillKey: {
        type: String,
        required: true,
        trim: true,
      },

      skillName: {
        type: String,
        required: true,
        trim: true,
      },

      // ---------------------------------
      // DRILL
      // ---------------------------------

      drillKey: {
        type: String,
        default: "",
        trim: true,
      },

      drillName: {
        type: String,
        default: "",
        trim: true,
      },

      // ---------------------------------
      // ASSESSMENT STATUS
      // ---------------------------------

      status: {
        type: String,
        enum: [
          "not_started",
          "introduced",
          "developing",
          "achieved",
        ],
        default: "not_started",
      },

      // ---------------------------------
      // COACH OBSERVATION
      // ---------------------------------

      coachObservation: {
        type: String,
        default: "",
        trim: true,
      },

      strengths: {
        type: [String],
        default: [],
      },

      areasToImprove: {
        type: [String],
        default: [],
      },

      // ---------------------------------
      // COACH DECISION
      // ---------------------------------

      recommendedAction: {
        type: String,
        enum: [
          "progress",
          "repeat",
          "regress",
          "maintain",
        ],
        default: null,
      },

      coachRecommendation: {
        type: String,
        default: "",
        trim: true,
      },

      // ---------------------------------
      // ASSESSOR
      // ---------------------------------

      assessedBy: {
        type: Schema.Types.ObjectId,
        ref: "Coach",
        default: null,
      },

      assessedAt: {
        type: Date,
        default: null,
      },
    },
    {
      timestamps: true,
    }
  );

// ---------------------------------
// INDEXES
// ---------------------------------

ClassSkillAssessmentSchema.index({
  classOccurrence: 1,
});

ClassSkillAssessmentSchema.index({
  student: 1,
  skillKey: 1,
});

ClassSkillAssessmentSchema.index({
  student: 1,
  assessedAt: -1,
});

ClassSkillAssessmentSchema.index({
  curriculumVersion: 1,
  skillKey: 1,
});

// ---------------------------------
// MODEL
// ---------------------------------

const ClassSkillAssessment: Model<IClassSkillAssessment> =
  models.ClassSkillAssessment ||
  model<IClassSkillAssessment>(
    "ClassSkillAssessment",
    ClassSkillAssessmentSchema
  );

export default ClassSkillAssessment;