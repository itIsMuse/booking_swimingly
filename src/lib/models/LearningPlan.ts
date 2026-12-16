import mongoose, { Schema, models, model, Model } from "mongoose";

// ---------------------------------
// SKILL PROGRESS STATUS
// ---------------------------------

export type SkillProgressStatus =
  | "not_started"
  | "introduced"
  | "developing"
  | "achieved";

// ---------------------------------
// SKILL PROGRESS
// ---------------------------------

export interface ISkillProgress {
  skillKey: string;

  skillName: string;

  status: SkillProgressStatus;

  lastAssessedAt?: Date;

  coachNote?: string;

  assessmentCount: number;
}

// ---------------------------------
// LEARNING PLAN
// ---------------------------------

export interface ILearningPlan {
  student: mongoose.Types.ObjectId;

  // ---------------------------------
  // CURRICULUM
  // ---------------------------------

  curriculum: mongoose.Types.ObjectId;

  curriculumVersion: mongoose.Types.ObjectId;

  curriculumVersionNumber: number;

  // ---------------------------------
  // CURRENT PROGRESSION
  // ---------------------------------

  currentClassNumber: number;

  currentLevelKey?: string;

  currentLevelName?: string;

  // ---------------------------------
  // CURRENT LEARNING FOCUS
  // ---------------------------------

  currentFocus: string;

  currentFocusSkillKey?: string;

  currentFocusSkillName?: string;

  // ---------------------------------
  // NEXT GOAL
  // ---------------------------------

  nextGoal: string;

  nextGoalSkillKey?: string;

  nextGoalSkillName?: string;

  nextClassObjectives?: string[];

  // ---------------------------------
  // SKILL PROGRESS
  // ---------------------------------

  skills: ISkillProgress[];

  // ---------------------------------
  // COACH OVERRIDE
  // ---------------------------------

  coachOverride?: string;

  // ---------------------------------
  // PLAN STATUS
  // ---------------------------------

  status: "active" | "completed" | "paused";

  // ---------------------------------
  // LAST UPDATED
  // ---------------------------------

  lastReviewedAt?: Date;

  lastReviewedBy?: mongoose.Types.ObjectId;
}

// ---------------------------------
// SKILL PROGRESS SCHEMA
// ---------------------------------

const SkillProgressSchema = new Schema<ISkillProgress>(
  {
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

    lastAssessedAt: {
      type: Date,
      default: null,
    },

    coachNote: {
      type: String,
      default: "",
      trim: true,
    },

    assessmentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

// ---------------------------------
// LEARNING PLAN SCHEMA
// ---------------------------------

const LearningPlanSchema = new Schema<ILearningPlan>(
  {
    // ---------------------------------
    // STUDENT
    // ---------------------------------

    student: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      unique: true,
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
    // CURRENT PROGRESSION
    // ---------------------------------

    currentClassNumber: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },

    currentLevelKey: {
      type: String,
      default: "",
      trim: true,
    },

    currentLevelName: {
      type: String,
      default: "",
      trim: true,
    },

    // ---------------------------------
    // CURRENT LEARNING FOCUS
    // ---------------------------------

    currentFocus: {
      type: String,
      default: "",
      trim: true,
    },

    currentFocusSkillKey: {
      type: String,
      default: "",
      trim: true,
    },

    currentFocusSkillName: {
      type: String,
      default: "",
      trim: true,
    },

    // ---------------------------------
    // NEXT GOAL
    // ---------------------------------

    nextGoal: {
      type: String,
      default: "",
      trim: true,
    },

    nextGoalSkillKey: {
      type: String,
      default: "",
      trim: true,
    },

    nextGoalSkillName: {
      type: String,
      default: "",
      trim: true,
    },

    // ---------------------------------
    // SKILL PROGRESS
    // ---------------------------------

    skills: {
      type: [SkillProgressSchema],
      default: [],
    },

    // ---------------------------------
    // COACH OVERRIDE
    // ---------------------------------

    coachOverride: {
      type: String,
      default: "",
      trim: true,
    },

    // ---------------------------------
    // PLAN STATUS
    // ---------------------------------

    status: {
      type: String,
      enum: [
        "active",
        "completed",
        "paused",
      ],
      default: "active",
    },

    // ---------------------------------
    // REVIEW
    // ---------------------------------

    lastReviewedAt: {
      type: Date,
      default: null,
    },

    lastReviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "Coach",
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

LearningPlanSchema.index({
  student: 1,
});

LearningPlanSchema.index({
  curriculum: 1,
});

LearningPlanSchema.index({
  curriculumVersion: 1,
});

LearningPlanSchema.index({
  status: 1,
});

// ---------------------------------
// MODEL
// ---------------------------------

const LearningPlan: Model<ILearningPlan> =
  models.LearningPlan ||
  model<ILearningPlan>(
    "LearningPlan",
    LearningPlanSchema
  );

export default LearningPlan;