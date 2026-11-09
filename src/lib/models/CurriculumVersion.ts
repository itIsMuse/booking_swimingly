import mongoose, { Schema, models, model, Model } from "mongoose";

export type CurriculumVersionStatus =
  | "draft"
  | "published"
  | "archived";

export interface IEquipment {
  name: string;
  placement?: string;
  purpose?: string;
}

export interface IDrill {
  drillKey: string;
  order: number;
  name: string;

  instructions: string;

  equipment: IEquipment[];

  coachingCues: string[];

  progressionGoal?: string;

  achievementCriteria: string[];

  notes?: string;
}

export interface ISkill {
  skillKey: string;
  order: number;
  name: string;

  description?: string;

  achievementStandard: string[];

  coachingCues: string[];

  equipment: IEquipment[];

  drills: IDrill[];
}

export interface ICurriculumLevel {
  levelKey: string;
  order: number;
  name: string;

  objective?: string;

  achievementCriteria: string[];

  skills: ISkill[];
}

export interface IClassPlanDrill {
  skillKey: string;
  drillKey: string;
  order: number;
}

export interface IClassPlan {
  classNumber: number;
  title: string;

  objective: string;

  revisionSkillKeys: string[];

  newSkillKeys: string[];

  drills: IClassPlanDrill[];

  expectedOutcome: string[];

  notes?: string;
}

export interface ICurriculumVersion {
  curriculum: mongoose.Types.ObjectId;

  versionNumber: number;

  status: CurriculumVersionStatus;

  title: string;

  description?: string;

  levels: ICurriculumLevel[];

  classPlans: IClassPlan[];

  createdBy?: string;

  publishedBy?: string;

  publishedAt?: Date;

  notes?: string;
}

const EquipmentSchema = new Schema<IEquipment>(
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

const DrillSchema = new Schema<IDrill>(
  {
    drillKey: {
      type: String,
      required: true,
      trim: true,
    },

    order: {
      type: Number,
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    instructions: {
      type: String,
      required: true,
      trim: true,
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
      trim: true,
    },

    achievementCriteria: {
      type: [String],
      default: [],
    },

    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false }
);

const SkillSchema = new Schema<ISkill>(
  {
    skillKey: {
      type: String,
      required: true,
      trim: true,
    },

    order: {
      type: Number,
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    achievementStandard: {
      type: [String],
      default: [],
    },

    coachingCues: {
      type: [String],
      default: [],
    },

    equipment: {
      type: [EquipmentSchema],
      default: [],
    },

    drills: {
      type: [DrillSchema],
      default: [],
    },
  },
  { _id: false }
);

const CurriculumLevelSchema = new Schema<ICurriculumLevel>(
  {
    levelKey: {
      type: String,
      required: true,
      trim: true,
    },

    order: {
      type: Number,
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    objective: {
      type: String,
      default: "",
      trim: true,
    },

    achievementCriteria: {
      type: [String],
      default: [],
    },

    skills: {
      type: [SkillSchema],
      default: [],
    },
  },
  { _id: false }
);

const ClassPlanDrillSchema = new Schema<IClassPlanDrill>(
  {
    skillKey: {
      type: String,
      required: true,
      trim: true,
    },

    drillKey: {
      type: String,
      required: true,
      trim: true,
    },

    order: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);

const ClassPlanSchema = new Schema<IClassPlan>(
  {
    classNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    objective: {
      type: String,
      required: true,
      trim: true,
    },

    revisionSkillKeys: {
      type: [String],
      default: [],
    },

    newSkillKeys: {
      type: [String],
      default: [],
    },

    drills: {
      type: [ClassPlanDrillSchema],
      default: [],
    },

    expectedOutcome: {
      type: [String],
      default: [],
    },

    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false }
);

const CurriculumVersionSchema =
  new Schema<ICurriculumVersion>(
    {
      curriculum: {
        type: Schema.Types.ObjectId,
        ref: "Curriculum",
        required: true,
      },

      versionNumber: {
        type: Number,
        required: true,
        min: 1,
      },

      status: {
        type: String,
        enum: ["draft", "published", "archived"],
        default: "draft",
      },

      title: {
        type: String,
        required: true,
        trim: true,
      },

      description: {
        type: String,
        default: "",
        trim: true,
      },

      levels: {
        type: [CurriculumLevelSchema],
        default: [],
      },

      classPlans: {
        type: [ClassPlanSchema],
        default: [],
      },

      createdBy: {
        type: String,
        default: "",
        trim: true,
      },

      publishedBy: {
        type: String,
        default: "",
        trim: true,
      },

      publishedAt: {
        type: Date,
        default: null,
      },

      notes: {
        type: String,
        default: "",
        trim: true,
      },
    },
    {
      timestamps: true,
    }
  );

CurriculumVersionSchema.index(
  { curriculum: 1, versionNumber: 1 },
  { unique: true }
);

const CurriculumVersion: Model<ICurriculumVersion> =
  models.CurriculumVersion ||
  model<ICurriculumVersion>(
    "CurriculumVersion",
    CurriculumVersionSchema
  );

export default CurriculumVersion;