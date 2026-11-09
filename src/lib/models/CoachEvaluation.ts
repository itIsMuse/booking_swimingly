import mongoose, { Schema, models, model, Model } from "mongoose";

export interface ICoachEvaluation {
  // ---------------------------------
  // CLASS
  // ---------------------------------

  classOccurrence: mongoose.Types.ObjectId;

  student: mongoose.Types.ObjectId;

  coach: mongoose.Types.ObjectId;

  // ---------------------------------
  // OVERALL EVALUATION
  // ---------------------------------

  overallProgress:
    | "significant_progress"
    | "good_progress"
    | "steady_progress"
    | "limited_progress"
    | "regression";

  overallSummary: string;

  // ---------------------------------
  // STRENGTHS
  // ---------------------------------

  strengths: string[];

  // ---------------------------------
  // AREAS TO IMPROVE
  // ---------------------------------

  areasToImprove: string[];

  // ---------------------------------
  // CURRENT FOCUS
  // ---------------------------------

  currentFocus: string;

  currentFocusSkillKey?: string;

  currentFocusSkillName?: string;

  // ---------------------------------
  // NEXT CLASS
  // ---------------------------------

  nextClassFocus: string;

  nextClassObjectives: string[];

  // ---------------------------------
  // COACH RECOMMENDATION
  // ---------------------------------

  recommendation:
    | "progress"
    | "repeat"
    | "regress"
    | "maintain";

  recommendationNotes?: string;

  // ---------------------------------
  // STUDENT COMMUNICATION
  // ---------------------------------

  studentVisible: boolean;

  // ---------------------------------
  // REVIEW DATE
  // ---------------------------------

  evaluatedAt: Date;
}

const CoachEvaluationSchema =
  new Schema<ICoachEvaluation>(
    {
      // ---------------------------------
      // CLASS
      // ---------------------------------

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

      coach: {
        type: Schema.Types.ObjectId,
        ref: "Coach",
        required: true,
      },

      // ---------------------------------
      // OVERALL EVALUATION
      // ---------------------------------

      overallProgress: {
        type: String,
        enum: [
          "significant_progress",
          "good_progress",
          "steady_progress",
          "limited_progress",
          "regression",
        ],
        required: true,
      },

      overallSummary: {
        type: String,
        required: true,
        trim: true,
      },

      // ---------------------------------
      // STRENGTHS
      // ---------------------------------

      strengths: {
        type: [String],
        default: [],
      },

      // ---------------------------------
      // AREAS TO IMPROVE
      // ---------------------------------

      areasToImprove: {
        type: [String],
        default: [],
      },

      // ---------------------------------
      // CURRENT FOCUS
      // ---------------------------------

      currentFocus: {
        type: String,
        required: true,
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
      // NEXT CLASS
      // ---------------------------------

      nextClassFocus: {
        type: String,
        required: true,
        trim: true,
      },

      nextClassObjectives: {
        type: [String],
        default: [],
      },

      // ---------------------------------
      // COACH RECOMMENDATION
      // ---------------------------------

      recommendation: {
        type: String,
        enum: [
          "progress",
          "repeat",
          "regress",
          "maintain",
        ],
        required: true,
      },

      recommendationNotes: {
        type: String,
        default: "",
        trim: true,
      },

      // ---------------------------------
      // STUDENT VISIBILITY
      // ---------------------------------

      studentVisible: {
        type: Boolean,
        default: true,
      },

      // ---------------------------------
      // EVALUATION DATE
      // ---------------------------------

      evaluatedAt: {
        type: Date,
        default: Date.now,
      },
    },
    {
      timestamps: true,
    }
  );

// ---------------------------------
// INDEXES
// ---------------------------------

CoachEvaluationSchema.index({
  classOccurrence: 1,
});

CoachEvaluationSchema.index({
  student: 1,
  evaluatedAt: -1,
});

CoachEvaluationSchema.index({
  coach: 1,
  evaluatedAt: -1,
});

// ---------------------------------
// MODEL
// ---------------------------------

const CoachEvaluation: Model<ICoachEvaluation> =
  models.CoachEvaluation ||
  model<ICoachEvaluation>(
    "CoachEvaluation",
    CoachEvaluationSchema
  );

export default CoachEvaluation;