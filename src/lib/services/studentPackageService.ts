
import mongoose from "mongoose";
import StudentPackage from "@/lib/models/StudentPackage";

/**
 * Adds calendar months to a date.
 * Adjusts to the last day of the target month when necessary.
 */
export function addCalendarMonths(
  date: Date,
  months: number
): Date {
  const result = new Date(date);
  const originalDay = result.getDate();

  result.setDate(1);
  result.setMonth(result.getMonth() + months);

  const lastDayOfTargetMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0
  ).getDate();

  result.setDate(Math.min(originalDay, lastDayOfTargetMonth));

  return result;
}

/**
 * Package validity is two calendar months.
 */
export function calculatePackageExpiry(startDate: Date): Date {
  return addCalendarMonths(startDate, 2);
}

/**
 * Assigns a package as active or queued.
 */
export async function assignPackageStatus(
  studentId: mongoose.Types.ObjectId
): Promise<"active" | "queued"> {
  const activePackage = await StudentPackage.findOne({
    studentId,
    status: "active",
  });

  return activePackage ? "queued" : "active";
}

/**
 * Activates the oldest queued package when no active package exists.
 */
export async function activateNextQueuedPackage(
  studentId: mongoose.Types.ObjectId
) {
  const activePackage = await StudentPackage.findOne({
    studentId,
    status: "active",
  });

  if (activePackage) {
    return null;
  }

  const nextPackage = await StudentPackage.findOne({
    studentId,
    status: "queued",
  }).sort({ createdAt: 1 });

  if (!nextPackage) {
    return null;
  }

  const now = new Date();

  nextPackage.status = "active";
  nextPackage.activatedAt = now;
  nextPackage.expiresAt = calculatePackageExpiry(now);

  await nextPackage.save();

  return nextPackage;
}
