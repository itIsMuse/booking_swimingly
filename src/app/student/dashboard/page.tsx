
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";


interface Student {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  package: number;
  lessonsCompleted: number;
lessonsRemaining: number;
  paymentStatus: string;
  scheduleType?: string;
  preferredLocation?: string;
  status: string;
}

interface Booking {
  _id: string;
  date?: string;
  dayOfWeek?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  scheduleType?: string;
  bookingStatus: string;
  classStatus?: string;
  countedAsLesson?: boolean;
}

interface ClassOccurrence {
  _id: string;
  date: string;
  dayOfWeek?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  status: string;
  countedAsLesson?: boolean;
  skillFocus?: string;
  coachNotes?: string;
  nextClassFocus?: string;
  coach?: {
    fullName?: string;
  } | null;
}

interface LearningPlan {
  currentClassNumber?: number;
  currentLevelName?: string;
  currentFocus?: string;
  currentFocusSkillName?: string;
  nextGoal?: string;
  nextGoalSkillName?: string;
  nextClassObjectives?: string[];
  status?: string;
  skills?: {
    skillKey: string;
    skillName: string;
    status: string;
    coachNote?: string;
  }[];
}

interface Assessment {
  _id: string;
  skillName?: string;
  drillName?: string;
  status: string;
  coachObservation?: string;
  strengths?: string[];
  areasToImprove?: string[];
  recommendedAction?: string;
  assessedAt: string;
}

interface Evaluation {
  _id: string;
  overallProgress?: string;
  overallSummary?: string;
  strengths?: string[];
  areasToImprove?: string[];
  currentFocus?: string;
  nextClassFocus?: string;
  nextClassObjectives?: string[];
  recommendation?: string;
  recommendationNotes?: string;
  evaluatedAt: string;
  coach?: {
    fullName?: string;
  };
}

interface StudentPackage {
  totalLessons: number;
  lessonsCompleted: number;
  lessonsRemaining: number;
  status: string;
  activatedAt?: string;
  expiresAt?: string;
}

interface DashboardData {
  student: Student;
  studentPackage: StudentPackage | null;
  bookings: Booking[];
  classes: ClassOccurrence[];
  learningPlan: LearningPlan | null;
  assessments: Assessment[];
  evaluations: Evaluation[];
}

function formatDate(date?: string) {
  if (!date) return "Date not available";

  const parsed = new Date(`${date.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatStatus(status?: string) {
  if (!status) return "Not available";

  return status.replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();

  const color =
    normalized === "confirmed" ||
    normalized === "held" ||
    normalized === "achieved"
      ? "bg-green-100 text-green-700"
      : normalized === "pending" ||
          normalized === "scheduled" ||
          normalized === "developing"
        ? "bg-yellow-100 text-yellow-700"
        : normalized === "rejected" ||
            normalized === "cancelled" ||
            normalized === "missed"
          ? "bg-red-100 text-red-700"
          : "bg-gray-100 text-gray-700";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${color}`}>
      {formatStatus(status)}
    </span>
  );
}

function StudentDashboardContent() {
  const searchParams = useSearchParams();
  const studentId = searchParams.get("id");

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      if (!studentId) {
        setError("Student ID is missing from the URL.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `/api/students/${studentId}/dashboard`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Could not load dashboard.");
        }

        setData(result.data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [studentId]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#00102e]">
        <p className="text-gray-600">Loading your dashboard...</p>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#00102e] px-4">
        <div className="rounded-xl bg-white p-8 text-center shadow-sm">
          <h1 className="mb-2 text-xl font-bold text-[#00102e]">
            Dashboard unavailable
          </h1>
          <p className="text-sm text-gray-600">
            {error || "We could not find your student information."}
          </p>
        </div>
      </main>
    );
  }

const {
  student,
  studentPackage,
  bookings,
  classes,
  learningPlan,
  assessments,
  evaluations,
} = data;

const totalLessons = studentPackage?.totalLessons ?? 8;

const completedLessons = studentPackage?.lessonsCompleted ?? 0;

const remainingLessons = studentPackage?.lessonsRemaining ?? 0;

const progress = totalLessons
  ? Math.min(100, Math.max(0, (completedLessons / totalLessons) * 100))
  : 0;

const packageStatus = studentPackage?.status ?? "no_package";

const packageExpiryDate = studentPackage?.expiresAt
  ? new Date(studentPackage.expiresAt)
  : null;

const upcomingClasses = classes.filter(
  (item) => item.status === "scheduled"
);

const bookingRequests = bookings.filter(
  (item) =>
    item.bookingStatus === "pending" ||
    item.bookingStatus === "confirmed"
);

const classHistory = classes.filter(
  (item) =>
    item.status === "held" ||
    item.status === "missed" ||
    item.status === "cancelled"
);

  return (
    <main className="min-h-screen bg-[#00102e] px-4 py-8 text-gray-800 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-1 text-sm font-medium text-white">
              SWIMINGLY SWIMMING SCHOOL
            </p>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              Welcome, {student.fullName}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Your swimming journey, all in one place.
            </p>
          </div>

          <div className="rounded-lg bg-white px-4 py-3 shadow-sm">
            <p className="text-xs text-gray-500">Account status</p>
            <p className="mt-1 font-semibold text-[#00102e]">
              {formatStatus(student.status)}
            </p>
          </div>
        </header>

        {/* Lesson summary */}
        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[#084f70] p-6 text-white">
            <p className="text-sm text-blue-200">Lessons completed</p>
            <p className="mt-2 text-4xl font-bold">
              {completedLessons}
            </p>
            <p className="mt-1 text-sm text-blue-200">
              Out of {totalLessons} lessons
            </p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Lessons remaining</p>
            <p className="mt-2 text-4xl font-bold text-[#084f70]">
              {remainingLessons}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Keep showing up!
            </p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Your package</p>
            <p className="mt-2 text-4xl font-bold text-[#00102e]">
              {totalLessons}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Swimming lessons
            </p>
          </div>
        </section>

        {/* Progress bar */}
        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-[#00102e]">
              Package progress
            </h2>
            <span className="text-sm font-semibold text-[#084f70]">
              {Math.round(progress)}%
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-[#084f70] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-3 text-sm text-gray-500">
            You have completed {completedLessons} of your{" "}
            {totalLessons} lessons.
          </p>
        </section>

        {/* Schedule and bookings */}
        <section className="mb-8 grid gap-6 lg:grid-cols-2">

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-[#00102e]">
              My schedule
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Schedule type</span>
                <span className="font-medium">
                  {formatStatus(student.scheduleType)}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Preferred location</span>
                <span className="text-right font-medium">
                  {student.preferredLocation || "Not selected"}
                </span>
              </div>
            </div>

            <div className="mt-6 border-t pt-4">
              <h3 className="mb-3 font-semibold text-[#00102e]">
                Upcoming classes
              </h3>

              {upcomingClasses.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No upcoming class occurrences have been added yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {upcomingClasses.map((item) => (
                    <div
                      key={item._id}
                      className="rounded-lg bg-gray-50 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold">
                          {formatDate(item.date)}
                        </p>
                        <StatusBadge status={item.status} />
                      </div>
                      <p className="mt-1 text-sm text-gray-600">
                        {item.startTime || "Time pending"}
                        {item.endTime ? ` - ${item.endTime}` : ""}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {item.location || "Location not available"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-[#00102e]">
              Booking requests
            </h2>

            {bookingRequests.length === 0 ? (
              <p className="text-sm text-gray-500">
                You don't have any pending or confirmed booking requests.
              </p>
            ) : (
              <div className="space-y-3">
                {bookingRequests.map((booking) => (
                  <div
                    key={booking._id}
                    className="rounded-lg bg-gray-50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">
                        {booking.date
                          ? formatDate(booking.date)
                          : booking.dayOfWeek || "Recurring schedule"}
                      </p>
                      <StatusBadge status={booking.bookingStatus} />
                    </div>

                    <p className="mt-1 text-sm text-gray-600">
                      {booking.startTime || "Time pending"}
                      {booking.endTime ? ` - ${booking.endTime}` : ""}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {booking.location || "Location not available"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Learning journey */}
        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-bold text-[#00102e]">
            My learning journey
          </h2>

          {!learningPlan ? (
            <p className="text-sm text-gray-500">
              Your learning plan will appear here once it has been created.
            </p>
          ) : (
            <>
              <div className="mb-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg bg-blue-50 p-4">
                  <p className="text-xs text-gray-500">Current focus</p>
                  <p className="mt-1 font-semibold text-[#00102e]">
                    {learningPlan.currentFocusSkillName ||
                      learningPlan.currentFocus ||
                      "Not yet assigned"}
                  </p>
                </div>

                <div className="rounded-lg bg-blue-50 p-4">
                  <p className="text-xs text-gray-500">Next goal</p>
                  <p className="mt-1 font-semibold text-[#00102e]">
                    {learningPlan.nextGoalSkillName ||
                      learningPlan.nextGoal ||
                      "Not yet assigned"}
                  </p>
                </div>

              </div>
              {learningPlan.nextClassObjectives &&
        learningPlan.nextClassObjectives.length > 0 && (
          <div className="mb-6 rounded-lg bg-blue-50 p-4">
            <h3 className="mb-3 font-semibold text-[#00102e]">
              Next Class Objectives
            </h3>

            <ul className="list-inside list-disc space-y-2 text-sm text-gray-600">
              {learningPlan.nextClassObjectives.map(
                (objective, index) => (
                  <li key={index}>{objective}</li>
                )
              )}
            </ul>
          </div>
        )}


              <h3 className="mb-3 font-semibold text-[#00102e]">
                Skill development
              </h3>

              {!learningPlan.skills?.length ? (
                <p className="text-sm text-gray-500">
                  Your skill progress will appear here as your coach records
                  assessments.
                </p>
              ) : (
                <div className="space-y-3">
                  {learningPlan.skills.map((skill) => (
                    <div
                      key={skill.skillKey}
                      className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 last:border-0"
                    >
                      <div>
                        <p className="font-medium text-[#00102e]">
                          {skill.skillName}
                        </p>
                        {skill.coachNote && (
                          <p className="mt-1 text-xs text-gray-500">
                            {skill.coachNote}
                          </p>
                        )}
                      </div>

                      <StatusBadge status={skill.status} />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        {/* Coach feedback */}
        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-bold text-[#00102e]">
            Coach feedback
          </h2>

          {evaluations.length === 0 && assessments.length === 0 ? (
            <p className="text-sm text-gray-500">
              Your coach's feedback and recommendations will appear here
              after your assessments.
            </p>
          ) : (
            <div className="space-y-6">

              {evaluations.map((evaluation) => (
                <div
                  key={evaluation._id}
                  className="rounded-lg border p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[#00102e]">
                      Coach evaluation
                    </p>
                    {evaluation.overallProgress && (
                      <StatusBadge status={evaluation.overallProgress} />
                    )}
                  </div>

                  <p className="text-sm text-gray-700">
                    {evaluation.overallSummary ||
                      "No summary provided."}
                  </p>

                  {evaluation.strengths?.length ? (
                    <div className="mt-4">
                      <p className="mb-2 text-sm font-semibold text-green-700">
                        Strengths
                      </p>
                      <ul className="list-inside list-disc space-y-1 text-sm text-gray-600">
                        {evaluation.strengths.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {evaluation.areasToImprove?.length ? (
                    <div className="mt-4">
                      <p className="mb-2 text-sm font-semibold text-orange-700">
                        Areas to improve
                      </p>
                      <ul className="list-inside list-disc space-y-1 text-sm text-gray-600">
                        {evaluation.areasToImprove.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {evaluation.nextClassFocus && (
                    <div className="mt-4 rounded-lg bg-blue-50 p-3">
                      <p className="text-xs font-semibold text-[#084f70]">
                        NEXT CLASS FOCUS
                      </p>
                      <p className="mt-1 text-sm text-[#00102e]">
                        {evaluation.nextClassFocus}
                      </p>
                    </div>
                  )}

                  {evaluation.recommendationNotes && (
                    <p className="mt-3 text-sm text-gray-600">
                      {evaluation.recommendationNotes}
                    </p>
                  )}

                  <p className="mt-4 text-xs text-gray-400">
                    {evaluation.coach?.fullName
                      ? `Coach: ${evaluation.coach.fullName} · `
                      : ""}
                    {formatDate(evaluation.evaluatedAt)}
                  </p>
                </div>
              ))}

              {assessments.map((assessment) => (
                <div
                  key={assessment._id}
                  className="rounded-lg border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[#00102e]">
                      {assessment.skillName ||
                        assessment.drillName ||
                        "Skill assessment"}
                    </p>
                    <StatusBadge status={assessment.status} />
                  </div>

                  {assessment.coachObservation && (
                    <p className="mt-3 text-sm text-gray-600">
                      {assessment.coachObservation}
                    </p>
                  )}

                  {assessment.recommendedAction && (
                    <p className="mt-3 text-sm text-[#084f70]">
                      <strong>Next step:</strong>{" "}
                      {assessment.recommendedAction}
                    </p>
                  )}

                  <p className="mt-3 text-xs text-gray-400">
                    {formatDate(assessment.assessedAt)}
                  </p>
                </div>
              ))}

            </div>
          )}
        </section>

        {/* Class history */}
        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-bold text-[#00102e]">
            Class history
          </h2>

          {classHistory.length === 0 ? (
            <p className="text-sm text-gray-500">
              Your completed classes will appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {classHistory.map((item) => (
                <div
                  key={item._id}
                  className="flex flex-wrap items-center justify-between gap-4 border-b pb-4 last:border-0"
                >
                  <div>
                    <p className="font-semibold text-[#00102e]">
                      {formatDate(item.date)}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      {item.startTime || ""}
                      {item.endTime ? ` - ${item.endTime}` : ""}
                      {item.location ? ` · ${item.location}` : ""}
                    </p>
                    {item.skillFocus && (
                      <p className="mt-1 text-sm text-[#084f70]">
                        Focus: {item.skillFocus}
                      </p>
                    )}
                    {item.coachNotes && (
                      <p className="mt-1 text-sm text-gray-600">
                        {item.coachNotes}
                      </p>
                    )}
                  </div>

                  <StatusBadge status={item.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-8 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} Swimingly Swimming School
        </footer>

      </div>
    </main>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading dashboard...
        </div>
      }
    >
      <StudentDashboardContent />
    </Suspense>
  );
}
