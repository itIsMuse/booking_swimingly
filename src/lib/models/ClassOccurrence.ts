import mongoose, { Schema, models } from "mongoose";

import "./ClassPlanSnapshot";

const ClassOccurrenceSchema = new Schema(
  {
    // ---------------------------------
    // STUDENT
    // ---------------------------------

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },

    // ---------------------------------
    // ORIGINAL BOOKING / SCHEDULE
    // ---------------------------------

    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },

    // ---------------------------------
    // CLASS DATE
    // ---------------------------------

    date: {
      type: String,
      required: true,
    },

    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },

    // ---------------------------------
    // CLASS TIME
    // ---------------------------------

    startTime: {
      type: String,
      required: true,
    },

    endTime: {
      type: String,
      required: true,
    },

    // ---------------------------------
    // LOCATION
    // ---------------------------------

    locationType: {
      type: String,
      enum: [
        "swimingly_pool",
        "private_pool",
      ],
      required: true,
    },

    location: {
      type: String,
      required: true,
      trim: true,
    },

    locationAddress: {
      type: String,
      default: "",
      trim: true,
    },

    // ---------------------------------
    // CLASS PLAN
    // ---------------------------------
    // This stores the exact curriculum
    // plan that was assigned to this class.
    //
    // It is optional because older
    // ClassOccurrence records were created
    // before the curriculum snapshot system.

    classPlanSnapshot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ClassPlanSnapshot",
      required: false,
      default: null,
    },

    // ---------------------------------
    // CLASS STATUS
    // ---------------------------------

    status: {
      type: String,
      enum: [
        "scheduled",
        "held",
        "missed",
        "cancelled",
      ],
      default: "scheduled",
    },

    // ---------------------------------
    // LESSON COUNTING
    // ---------------------------------

    countedAsLesson: {
      type: Boolean,
      default: false,
    },

    // ---------------------------------
    // COACH
    // ---------------------------------

    coach: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coach",
      required: false,
    },

    // ---------------------------------
    // CLASS REVIEW
    // ---------------------------------

    skillFocus: {
      type: String,
      default: "",
      trim: true,
    },

    coachReview: {
      type: String,
      default: "",
      trim: true,
    },

    coachNotes: {
      type: String,
      default: "",
      trim: true,
    },

    // ---------------------------------
    // NEXT CLASS
    // ---------------------------------

    nextClassFocus: {
      type: String,
      default: "",
      trim: true,
    },

    nextClassObjectives: {
      type: String,
      default: "",
      trim: true,
    },

    // ---------------------------------
    // FUTURE DRILL SYSTEM
    // ---------------------------------

    suggestedDrills: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// ---------------------------------
// INDEXES
// ---------------------------------

ClassOccurrenceSchema.index({
  student: 1,
  date: 1,
});

ClassOccurrenceSchema.index({
  booking: 1,
  date: 1,
});

ClassOccurrenceSchema.index({
  date: 1,
  status: 1,
});

ClassOccurrenceSchema.index({
  classPlanSnapshot: 1,
});

// ---------------------------------
// MODEL
// ---------------------------------

const ClassOccurrence =
  models.ClassOccurrence ||
  mongoose.model(
    "ClassOccurrence",
    ClassOccurrenceSchema
  );

export default ClassOccurrence;