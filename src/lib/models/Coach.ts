import mongoose, {
  Schema,
  models,
  model,
  Model,
} from "mongoose";

export interface ICoach {
  fullName: string;
  email: string;
  phone: string;
  status: "active" | "inactive";
}

const CoachSchema = new Schema<ICoach>(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  {
    timestamps: true,
  }
);

const Coach: Model<ICoach> =
  models.Coach ||
  model<ICoach>("Coach", CoachSchema);

export default Coach;