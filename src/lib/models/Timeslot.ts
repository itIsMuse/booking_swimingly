import mongoose, {
  Schema,
  models,
  model,
  Model,
} from "mongoose";

export interface ITimeslot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location: "Godaif Village" | "Eko Club";
  isAvailable: boolean;
}

const TimeslotSchema = new Schema<ITimeslot>(
  {
    dayOfWeek: {
      type: Number,
      required: true,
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

    location: {
      type: String,
      enum: ["Godaif Village", "Eko Club"],
      required: true,
    },

    // Admin will eventually control this.
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate recurring availability slots.
TimeslotSchema.index(
  {
    dayOfWeek: 1,
    startTime: 1,
    endTime: 1,
    location: 1,
  },
  {
    unique: true,
  }
);

const Timeslot: Model<ITimeslot> =
  models.Timeslot ||
  model<ITimeslot>("Timeslot", TimeslotSchema);

export default Timeslot;