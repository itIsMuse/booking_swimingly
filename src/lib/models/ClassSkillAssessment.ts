
import mongoose, { Schema, models, model, Model } from "mongoose";

export type SkillAssessmentStatus =
  | "not_started"
  | "introduced"
  | "developing"
  | "achieved";

export type AssessmentType = "skill" | "drill";

export interface IClassSkillAssessment {
  classOccurrence: mongoose.Types.ObjectId;
  student: mongoose.Types.ObjectId;

  curriculum: mongoose.Types.ObjectId;
  curriculumVersion: mongoose.Types.ObjectId;
  curriculumVersionNumber: number;

  assessmentType: AssessmentType;

  skillKey: string;
  skillName: string;

  drillKey?: string;
  drillName?: string;

  status: SkillAssessmentStatus;

  coachObservation?: string;

  strengths: string[];
  areasToImprove: string[];

  recommendedAction?: "progress" | "repeat" | "regress" | "maintain";

  coachRecommendation?: string;

  assessedBy?: mongoose.Types.ObjectId;
  assessedAt?: Date;
}

const ClassSkillAssessmentSchema =
  new Schema<IClassSkillAssessment>(
    {
      classOccurrence: {
        type: Schema.Types.ObjectId,
        ref: "ClassOccurrence",
        required: true,
      },

      student: {
        type: Schema.Types.ObjectId,
        ref: "Student",
        required: true,
      },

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

      assessmentType: {
        type: String,
        enum: ["skill", "drill"],
        required: true,
      },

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

      recommendedAction: {
        type: String,
        enum: ["progress", "repeat", "regress", "maintain"],
        default: null,
      },

      coachRecommendation: {
        type: String,
        default: "",
        trim: true,
      },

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

// Indexes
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

// Explicitly type the cached model as well as the newly created model.
const ClassSkillAssessment =
  (models.ClassSkillAssessment as Model<IClassSkillAssessment>) ||
  model<IClassSkillAssessment>(
    "ClassSkillAssessment",
    ClassSkillAssessmentSchema
  );

export default ClassSkillAssessment;
