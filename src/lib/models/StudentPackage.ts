
import mongoose, { Schema, Document, Model } from "mongoose";

export type StudentPackageStatus =
  | "pending"
  | "queued"
  | "active"
  | "exhausted"
  | "expired"
  | "cancelled";

export interface IStudentPackage extends Document {
  studentId: mongoose.Types.ObjectId;
  paymentReference: string;

  totalLessons: number;
  lessonsCompleted: number;
  lessonsRemaining: number;

  price: number;
  currency: "NGN";

  status: StudentPackageStatus;

  paidAt?: Date;
  activatedAt?: Date;
  expiresAt?: Date;

  firstLessonCompletedAt?: Date;

  allowRollover: boolean;
  rolloverLessons: number;

  createdAt: Date;
  updatedAt: Date;
}

const StudentPackageSchema = new Schema<IStudentPackage>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },

    paymentReference: {
      type: String,
      required: true,
      unique: true,
    },

    totalLessons: {
      type: Number,
      default: 8,
      required: true,
      min: 1,
    },

    lessonsCompleted: {
      type: Number,
      default: 0,
      min: 0,
    },

    lessonsRemaining: {
      type: Number,
      default: 8,
      min: 0,
    },

    price: {
      type: Number,
      default: 150000,
      required: true,
      min: 0,
    },

    currency: {
      type: String,
      enum: ["NGN"],
      default: "NGN",
    },

    status: {
      type: String,
      enum: [
        "pending",
        "queued",
        "active",
        "exhausted",
        "expired",
        "cancelled",
      ],
      default: "pending",
      required: true,
      index: true,
    },

    paidAt: {
      type: Date,
    },

    activatedAt: {
      type: Date,
    },

    expiresAt: {
      type: Date,
    },

    firstLessonCompletedAt: {
      type: Date,
    },

    allowRollover: {
      type: Boolean,
      default: false,
    },

    rolloverLessons: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

StudentPackageSchema.index(
  { studentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "active",
    },
  }
);

const StudentPackage: Model<IStudentPackage> =
  mongoose.models.StudentPackage ||
  mongoose.model<IStudentPackage>(
    "StudentPackage",
    StudentPackageSchema
  );

export default StudentPackage;
