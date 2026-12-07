
import mongoose, { Schema, models, model, Model } from "mongoose";

export interface IClassPlanSnapshotSkill {
  skillKey: string;
  name: string;
  description?: string;
  coachingCues: string[];
  achievementStandard: string[];
}

export interface IClassPlanSnapshotDrill {
  skillKey: string;
  drillKey: string;
  order: number;
  name: string;
  instructions: string;
  equipment: {
    name: string;
    placement?: string;
    purpose?: string;
  }[];
  coachingCues: string[];
  progressionGoal?: string;
  achievementCriteria: string[];
  notes?: string;
}

export interface IClassPlanSnapshot {
  curriculum: mongoose.Types.ObjectId;
  curriculumVersion: mongoose.Types.ObjectId;
  curriculumVersionNumber: number;

  student: mongoose.Types.ObjectId;
  booking?: mongoose.Types.ObjectId;

  classNumber: number;
  title: string;
  objective: string;

  revisionSkillKeys: string[];
  newSkillKeys: string[];

  skills: IClassPlanSnapshotSkill[];
  drills: IClassPlanSnapshotDrill[];

  expectedOutcome: string[];

  coachOverrides?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

const SkillSchema = new Schema<IClassPlanSnapshotSkill>(
  {
    skillKey: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: "",
    },
    coachingCues: {
      type: [String],
      default: [],
    },
    achievementStandard: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const EquipmentSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    placement: {
      type: String,
      default: "",
      trim: true,
    },
    purpose: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false }
);

const DrillSchema = new Schema<IClassPlanSnapshotDrill>(
  {
    skillKey: {
      type: String,
      required: true,
    },
    drillKey: {
      type: String,
      required: true,
    },
    order: {
      type: Number,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    instructions: {
      type: String,
      required: true,
    },
    equipment: {
      type: [EquipmentSchema],
      default: [],
    },
    coachingCues: {
      type: [String],
      default: [],
    },
    progressionGoal: {
      type: String,
      default: "",
    },
    achievementCriteria: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const ClassPlanSnapshotSchema =
  new Schema<IClassPlanSnapshot>(
    {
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
      student: {
        type: Schema.Types.ObjectId,
        ref: "Student",
        required: true,
      },
      booking: {
        type: Schema.Types.ObjectId,
        ref: "Booking",
        default: null,
      },
      classNumber: {
        type: Number,
        required: true,
        min: 1,
      },
      title: {
        type: String,
        required: true,
      },
      objective: {
        type: String,
        required: true,
      },
      revisionSkillKeys: {
        type: [String],
        default: [],
      },
      newSkillKeys: {
        type: [String],
        default: [],
      },
      skills: {
        type: [SkillSchema],
        default: [],
      },
      drills: {
        type: [DrillSchema],
        default: [],
      },
      expectedOutcome: {
        type: [String],
        default: [],
      },
      coachOverrides: {
        type: String,
        default: "",
      },
    },
    {
      timestamps: true,
    }
  );

const ClassPlanSnapshot: Model<IClassPlanSnapshot> =
  models.ClassPlanSnapshot ||
  model<IClassPlanSnapshot>(
    "ClassPlanSnapshot",
    ClassPlanSnapshotSchema
  );

export default ClassPlanSnapshot;
