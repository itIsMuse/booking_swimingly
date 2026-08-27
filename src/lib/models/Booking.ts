import mongoose, { Schema, models } from "mongoose";

const BookingSchema = new Schema(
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
    // TIMESLOT
    // ---------------------------------

    // This exists for Swimingly's predefined
    // pool availability.
    //
    // Private/home-pool bookings may eventually
    // use a custom schedule instead.

    timeslot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Timeslot",
      required: false,
    },

    // ---------------------------------
    // STUDENT INFORMATION
    // ---------------------------------

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    // ---------------------------------
    // SCHEDULE
    // ---------------------------------

    // Used by flexible bookings.
    // Fixed schedules use dayOfWeek + time
    // because they recur weekly.

    date: {
      type: String,
      default: "",
    },

    dayOfWeek: {
      type: Number,
      min: 0,
      max: 6,
    },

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

    // Type of location requested.

    locationType: {
      type: String,
      enum: [
        "swimingly_pool",
        "private_pool",
      ],
      default: "swimingly_pool",
      required: true,
    },

    // Actual location name.

    location: {
      type: String,
      enum: [
        "Godaif Village",
        "Eko Club",
        "Private Pool",
      ],
      required: true,
    },

    // Used when the student requests
    // a home/private pool.

    locationAddress: {
      type: String,
      default: "",
      trim: true,
    },

    // ---------------------------------
    // PACKAGE
    // ---------------------------------

    package: {
      type: Number,
      default: 8,
    },

    // ---------------------------------
    // SCHEDULE TYPE
    // ---------------------------------

    scheduleType: {
      type: String,
      enum: ["fixed", "flexible"],
      required: true,
    },

    // ---------------------------------
    // PAYMENT
    // ---------------------------------

    paymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
    },

    // ---------------------------------
    // BOOKING STATUS
    // ---------------------------------
    //
    // This answers:
    // "Has the admin approved this booking?"
    //
    // pending   = waiting for admin
    // confirmed = approved
    // rejected  = rejected
    // cancelled = cancelled

    bookingStatus: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "rejected",
        "cancelled",
      ],
      default: "pending",
    },

    // ---------------------------------
    // CLASS STATUS
    // ---------------------------------
    //
    // Completely separate from bookingStatus.
    //
    // scheduled = class hasn't happened
    // held      = coach confirms it happened
    // missed    = class didn't happen

    classStatus: {
      type: String,
      enum: [
        "scheduled",
        "held",
        "missed",
      ],
      default: "scheduled",
    },

    // ---------------------------------
    // LESSON COUNTING
    // ---------------------------------
    //
    // ONLY becomes true when the class
    // is confirmed as held.
    //
    // Approval DOES NOT deduct a lesson.

    countedAsLesson: {
      type: Boolean,
      default: false,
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
    // FUTURE COACHING SYSTEM
    // ---------------------------------
    //
    // We'll eventually make this more
    // structured when we build the
    // Swimingly coaching system.

    suggestedDrills: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Booking =
  models.Booking ||
  mongoose.model("Booking", BookingSchema);

export default Booking;