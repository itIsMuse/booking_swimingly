import mongoose, { Schema, models, model, Model } from "mongoose";

export type CurriculumPathway =
  | "under_5"
  | "adult_freestyle"
  | "adult_breaststroke";

export type CurriculumStatus = "active" | "inactive";

export interface ICurriculum {
  name: string;
  slug: string;
  pathway: CurriculumPathway;
  description?: string;
  status: CurriculumStatus;
  activeVersion?: mongoose.Types.ObjectId | null;
}

const CurriculumSchema = new Schema<ICurriculum>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    pathway: {
      type: String,
      enum: [
        "under_5",
        "adult_freestyle",
        "adult_breaststroke",
      ],
      required: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },

    activeVersion: {
      type: Schema.Types.ObjectId,
      ref: "CurriculumVersion",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Curriculum: Model<ICurriculum> =
  models.Curriculum ||
  model<ICurriculum>("Curriculum", CurriculumSchema);

export default Curriculum;