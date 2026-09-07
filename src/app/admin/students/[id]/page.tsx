"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface Student {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  package: number;
  lessonsRemaining: number;

  scheduleType?: "fixed" | "flexible";

  preferredLocation?: string;

  learningPlan?: {
    currentSkill?: string;
    learningGoal?: string;
    currentFocus?: string;
    nextClassFocus?: string;
    nextClassObjectives?: string;
  };

  progress?: {
    packageSize: number;
    lessonsCompleted: number;
    lessonsRemaining: number;
    percentage: number;
  };
}

interface Timeslot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location: string;
}

interface Booking {
  _id: string;

  timeslot?: Timeslot;

  name: string;
  email: string;
  phone: string;

  date: string;
  dayOfWeek?: number;

  startTime: string;
  endTime: string;

  location: string;

  package: number;

  scheduleType: "fixed" | "flexible";

  paymentStatus: "pending" | "paid";

  bookingStatus:
    | "pending"
    | "confirmed"
    | "rejected"
    | "cancelled";

  createdAt: string;
}

interface ClassOccurrence {
  _id: string;

  date: string;

  dayOfWeek: number;

  startTime: string;

  endTime: string;

  location: string;

  locationType:
    | "swimingly_pool"
    | "private_pool";

  locationAddress?: string;

  status:
    | "scheduled"
    | "held"
    | "missed"
    | "cancelled";

  countedAsLesson: boolean;

  skillFocus?: string;

  coachNotes?: string;

  nextClassFocus?: string;

  nextClassObjectives?: string;

  suggestedDrills?: string[];
}

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default function StudentDetailPage() {
  const params = useParams();
  const router = useRouter();

  const studentId = params.id as string;

  const [student, setStudent] =
    useState<Student | null>(null);

  const [bookings, setBookings] =
    useState<Booking[]>([]);

  const [classOccurrences, setClassOccurrences] =
    useState<ClassOccurrence[]>([]);

  const [nextClass, setNextClass] =
    useState<ClassOccurrence | null>(null);

  const [latestCompletedClass, setLatestCompletedClass] =
    useState<ClassOccurrence | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [message, setMessage] =
    useState("");

    const [editingLearningPlan, setEditingLearningPlan] =
  useState(false);

const [savingLearningPlan, setSavingLearningPlan] =
  useState(false);

const [currentSkill, setCurrentSkill] =
  useState("");

const [learningGoal, setLearningGoal] =
  useState("");

const [currentFocus, setCurrentFocus] =
  useState("");

const [planNextClassFocus, setPlanNextClassFocus] =
  useState("");

const [planNextClassObjectives, setPlanNextClassObjectives] =
  useState("");

  // =========================================
  // REVIEW STATE
  // =========================================

  const [reviewingClassId, setReviewingClassId] =
    useState<string | null>(null);

  const [savingReview, setSavingReview] =
    useState(false);

  const [skillFocus, setSkillFocus] =
    useState("");

  const [coachNotes, setCoachNotes] =
    useState("");

  const [nextClassFocus, setNextClassFocus] =
    useState("");

  const [nextClassObjectives, setNextClassObjectives] =
    useState("");

  // =========================================
  // LOAD STUDENT
  // =========================================

  useEffect(() => {
    if (!studentId) return;

    loadStudent();
  }, [studentId]);

  async function loadStudent() {
    try {
      setLoading(true);
      setMessage("");

      const res = await fetch(
        `/api/admin/students/${studentId}`
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            "Failed to load student."
        );
      }

      setStudent(data.student);

      setBookings(data.bookings || []);

      setClassOccurrences(
        data.classOccurrences || []
      );

      setNextClass(
        data.nextClass || null
      );

      setLatestCompletedClass(
        data.latestCompletedClass ||
          null
      );
    } catch (error: any) {
      console.error(error);

      setMessage(
        error.message ||
          "Failed to load student."
      );
    } finally {
      setLoading(false);
    }
  }
// =========================================
// LEARNING PLAN
// =========================================

function openLearningPlan() {
  setCurrentSkill(
    student?.learningPlan?.currentSkill || ""
  );

  setLearningGoal(
    student?.learningPlan?.learningGoal || ""
  );

  setCurrentFocus(
    student?.learningPlan?.currentFocus || ""
  );

  setPlanNextClassFocus(
    student?.learningPlan?.nextClassFocus || ""
  );

  setPlanNextClassObjectives(
    student?.learningPlan?.nextClassObjectives ||
      ""
  );

  setEditingLearningPlan(true);
  setMessage("");
}

function closeLearningPlan() {
  setEditingLearningPlan(false);
}

async function saveLearningPlan() {
  if (!student) return;

  try {
    setSavingLearningPlan(true);
    setMessage("");

    const res = await fetch(
      `/api/admin/students/${studentId}/learning-plan`,
      {
        method: "PATCH",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          currentSkill,
          learningGoal,
          currentFocus,
          nextClassFocus:
            planNextClassFocus,
          nextClassObjectives:
            planNextClassObjectives,
        }),
      }
    );

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.error ||
          "Failed to update learning plan."
      );
    }

    setStudent((current) =>
      current
        ? {
            ...current,
            learningPlan: {
              currentSkill,
              learningGoal,
              currentFocus,
              nextClassFocus:
                planNextClassFocus,
              nextClassObjectives:
                planNextClassObjectives,
            },
          }
        : current
    );

    setEditingLearningPlan(false);

    setMessage(
      "Learning plan updated successfully."
    );
  } catch (error: any) {
    console.error(error);

    setMessage(
      error.message ||
        "Failed to update learning plan."
    );
  } finally {
    setSavingLearningPlan(false);
  }
}
  // =========================================
  // FORMATTERS
  // =========================================

  function formatDate(date: string) {
    if (!date) return "—";

    const parsed = new Date(
      `${date}T00:00:00`
    );

    return parsed.toLocaleDateString(
      "en-NG",
      {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }
    );
  }

  function formatTime(time: string) {
    if (!time) return "—";

    const [hour, minute] =
      time.split(":");

    const date = new Date();

    date.setHours(
      Number(hour),
      Number(minute)
    );

    return date.toLocaleTimeString(
      "en-US",
      {
        hour: "numeric",
        minute: "2-digit",
      }
    );
  }

  // =========================================
  // OPEN REVIEW
  // =========================================

  function openReview(
    occurrence: ClassOccurrence
  ) {
    setReviewingClassId(
      occurrence._id
    );

    setSkillFocus(
      occurrence.skillFocus || ""
    );

    setCoachNotes(
      occurrence.coachNotes || ""
    );

    setNextClassFocus(
      occurrence.nextClassFocus || ""
    );

    setNextClassObjectives(
      occurrence.nextClassObjectives ||
        ""
    );

    setMessage("");
  }

  // =========================================
  // CLOSE REVIEW
  // =========================================

  function closeReview() {
    setReviewingClassId(null);

    setSkillFocus("");
    setCoachNotes("");
    setNextClassFocus("");
    setNextClassObjectives("");
  }

  // =========================================
  // SAVE REVIEW
  // =========================================

  async function saveReview(
    occurrenceId: string
  ) {
    try {
      setSavingReview(true);
      setMessage("");

      const res = await fetch(
        `/api/admin/classes/${occurrenceId}/review`,
        {
          method: "PATCH",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            skillFocus,
            coachNotes,
            nextClassFocus,
            nextClassObjectives,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            "Failed to save class review."
        );
      }

      // Update local class history
      setClassOccurrences((current) =>
        current.map((occurrence) =>
          occurrence._id === occurrenceId
            ? {
                ...occurrence,
                skillFocus,
                coachNotes,
                nextClassFocus,
                nextClassObjectives,
              }
            : occurrence
        )
      );

      // Update latest completed class
      if (
        latestCompletedClass?._id ===
        occurrenceId
      ) {
        setLatestCompletedClass({
          ...latestCompletedClass,
          skillFocus,
          coachNotes,
          nextClassFocus,
          nextClassObjectives,
        });
      }

      // Update next class if necessary
      if (
        nextClass &&
        nextClass._id === occurrenceId
      ) {
        setNextClass({
          ...nextClass,
          skillFocus,
          coachNotes,
          nextClassFocus,
          nextClassObjectives,
        });
      }

      closeReview();

      setMessage(
        "Class review saved successfully."
      );
    } catch (error: any) {
      console.error(error);

      setMessage(
        error.message ||
          "Failed to save class review."
      );
    } finally {
      setSavingReview(false);
    }
  }

  // =========================================
  // LOADING
  // =========================================

  if (loading) {
    return (
      <main className="min-h-screen bg-[#00102e] flex items-center justify-center px-6">
        <div className="text-center">

          <div className="text-5xl mb-5">
            🏊
          </div>

          <h1 className="text-2xl font-bold text-white">
            Swimingly Admin
          </h1>

          <p className="text-blue-200 mt-2">
            Loading student profile...
          </p>

        </div>
      </main>
    );
  }

  // =========================================
  // ERROR
  // =========================================

  if (!student) {
    return (
      <main className="min-h-screen bg-[#00102e] px-5 py-12">

        <div className="max-w-xl mx-auto bg-white rounded-2xl p-8 text-center">

          <div className="text-5xl mb-4">
            ⚠️
          </div>

          <h1 className="text-2xl font-bold text-[#00102e]">
            Student not found
          </h1>

          <p className="text-gray-500 mt-2">
            {message ||
              "We couldn't load this student's information."}
          </p>

          <button
            onClick={() =>
              router.push(
                "/admin/students"
              )
            }
            className="mt-6 bg-[#084f70] text-white px-5 py-3 rounded-xl font-semibold"
          >
            Back to Students
          </button>

        </div>

      </main>
    );
  }

  // =========================================
  // PROGRESS
  // =========================================

  const packageSize =
    student.progress?.packageSize ??
    student.package ??
    8;

  const lessonsCompleted =
    student.progress
      ?.lessonsCompleted ??
    Math.max(
      0,
      packageSize -
        student.lessonsRemaining
    );

  const lessonsRemaining =
    student.progress
      ?.lessonsRemaining ??
    student.lessonsRemaining;

  const progress =
    student.progress?.percentage ??
    (packageSize > 0
      ? Math.round(
          (lessonsCompleted /
            packageSize) *
            100
        )
      : 0);

  // =========================================
  // PAGE
  // =========================================

  return (
    <main className="min-h-screen bg-[#00102e] px-5 py-8 md:py-12">

      <div className="max-w-7xl mx-auto">

        {/* ================================= */}
        {/* BACK */}
        {/* ================================= */}

        <button
          onClick={() =>
            router.push(
              "/admin/students"
            )
          }
          className="text-blue-200 hover:text-white font-semibold mb-6 transition"
        >
          ← Back to Students
        </button>

        {/* ================================= */}
        {/* HEADER */}
        {/* ================================= */}

        <div className="mb-8">

          <p className="text-blue-300 font-semibold tracking-[0.15em] text-sm uppercase">
            Student Workspace
          </p>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mt-2">

            <div>

              <h1 className="text-3xl md:text-5xl font-bold text-white">
                {student.fullName}
              </h1>

              <p className="text-gray-300 mt-3">
                Manage this student's
                swimming journey, schedule
                and lesson progress.
              </p>

            </div>

            <button
              onClick={loadStudent}
              className="self-start border border-white/20 bg-white/10 hover:bg-white/15 text-white px-5 py-3 rounded-xl font-semibold transition"
            >
              ↻ Refresh
            </button>

          </div>

        </div>

        {/* ================================= */}
        {/* MESSAGE */}
        {/* ================================= */}

        {message && (
          <div className="bg-white rounded-2xl p-4 mb-6">

            <p className="text-[#084f70] font-medium">
              {message}
            </p>

          </div>
        )}

        {/* ================================= */}
        {/* PROFILE */}
        {/* ================================= */}

        <section className="bg-white rounded-[28px] overflow-hidden shadow-xl mb-6">

          <div className="p-6 md:p-8">

            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">

              <div>

                <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                  Student Profile
                </p>

                <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                  {student.fullName}
                </h2>

                <div className="mt-4 space-y-1 text-gray-500">
                  <p>{student.email}</p>
                  <p>{student.phone}</p>
                </div>

              </div>

              <div className="lg:text-right">

                <p className="text-sm text-gray-400">
                  Schedule Type
                </p>

                <span
                  className={`inline-block mt-2 px-4 py-2 rounded-full text-sm font-bold ${
                    student.scheduleType ===
                    "fixed"
                      ? "bg-blue-50 text-[#084f70]"
                      : "bg-green-50 text-green-700"
                  }`}
                >
                  {student.scheduleType ===
                  "fixed"
                    ? "FIXED SCHEDULE"
                    : "FLEXIBLE SCHEDULE"}
                </span>

                {student.preferredLocation && (
                  <p className="text-gray-500 mt-3">
                    📍{" "}
                    {student.preferredLocation}
                  </p>
                )}

              </div>

            </div>

          </div>

        </section>

        {/* ================================= */}
        {/* PACKAGE */}
        {/* ================================= */}

        <section className="bg-white rounded-[28px] p-6 md:p-8 shadow-xl mb-6">

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">

            <div>

              <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                Package Progress
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                {lessonsCompleted} of{" "}
                {packageSize} lessons completed
              </h2>

            </div>

            <div className="md:text-right">

              <p className="text-sm text-gray-500">
                Lessons Remaining
              </p>

              <p className="text-3xl font-bold text-[#084f70] mt-1">
                {lessonsRemaining}
              </p>

            </div>

          </div>

          <div className="mt-6">

            <div className="flex justify-between text-sm mb-2">

              <span className="text-gray-500">
                Progress
              </span>

              <span className="font-bold text-[#084f70]">
                {progress}%
              </span>

            </div>

            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">

              <div
                className="h-full bg-[#084f70] rounded-full transition-all"
                style={{
                  width: `${progress}%`,
                }}
              />

            </div>

          </div>

        </section>
{/* ================================= */}
{/* LEARNING PLAN */}
{/* ================================= */}

<section className="bg-white rounded-[28px] shadow-xl mb-6 overflow-hidden">

  {/* HEADER */}

  <div className="p-6 md:p-8 border-b border-gray-100">

    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

      <div>

        <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
          Coaching
        </p>

        <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
          Current Learning Plan
        </h2>

        <p className="text-gray-500 mt-2">
          Track where this swimmer is now,
          where they are going and what comes
          next.
        </p>

      </div>

      {!editingLearningPlan && (
        <button
          onClick={openLearningPlan}
          className="self-start px-5 py-3 rounded-xl bg-[#084f70] text-white font-semibold hover:bg-[#043e58] transition"
        >
          Edit Learning Plan
        </button>
      )}

    </div>

  </div>

  {/* CONTENT */}

  {!editingLearningPlan ? (

    <div className="p-6 md:p-8">

      <div className="grid md:grid-cols-2 gap-5">

        {/* CURRENT SKILL */}

        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">

          <p className="text-xs font-bold text-[#084f70] uppercase tracking-wide">
            Current Skill
          </p>

          <p className="text-lg font-bold text-[#00102e] mt-2">
            {student.learningPlan
              ?.currentSkill ||
              "Not assigned yet"}
          </p>

        </div>

        {/* LEARNING GOAL */}

        <div className="bg-green-50 border border-green-100 rounded-2xl p-5">

          <p className="text-xs font-bold text-green-700 uppercase tracking-wide">
            Learning Goal
          </p>

          <p className="text-lg font-bold text-[#00102e] mt-2">
            {student.learningPlan
              ?.learningGoal ||
              "Not assigned yet"}
          </p>

        </div>

        {/* CURRENT FOCUS */}

        <div className="border border-gray-200 rounded-2xl p-5">

          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
            Current Focus
          </p>

          <p className="font-semibold text-[#00102e] mt-2 whitespace-pre-line">
            {student.learningPlan
              ?.currentFocus ||
              "Not recorded yet"}
          </p>

        </div>

        {/* NEXT CLASS */}

        <div className="border border-gray-200 rounded-2xl p-5">

          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
            Next Class Focus
          </p>

          <p className="font-semibold text-[#084f70] mt-2">
            {student.learningPlan
              ?.nextClassFocus ||
              "Not assigned yet"}
          </p>

        </div>

      </div>

      {/* OBJECTIVES */}

      <div className="mt-5 bg-gray-50 rounded-2xl p-5">

        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
          Next Class Objectives
        </p>

        <p className="text-gray-600 mt-2 whitespace-pre-line">
          {student.learningPlan
            ?.nextClassObjectives ||
            "No objectives recorded yet."}
        </p>

      </div>

    </div>

  ) : (

    /* ================================= */
    /* EDIT MODE */
    /* ================================= */

    <div className="p-6 md:p-8 bg-[#f8fafc]">

      <div className="grid md:grid-cols-2 gap-5">

        {/* CURRENT SKILL */}

        <div>

          <label className="text-sm font-semibold text-gray-700">
            Current Skill
          </label>

          <input
            value={currentSkill}
            onChange={(event) =>
              setCurrentSkill(
                event.target.value
              )
            }
            placeholder="e.g. Freestyle breathing"
            className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
          />

        </div>

        {/* LEARNING GOAL */}

        <div>

          <label className="text-sm font-semibold text-gray-700">
            Learning Goal
          </label>

          <input
            value={learningGoal}
            onChange={(event) =>
              setLearningGoal(
                event.target.value
              )
            }
            placeholder="e.g. Swim 25m freestyle comfortably"
            className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
          />

        </div>

        {/* CURRENT FOCUS */}

        <div>

          <label className="text-sm font-semibold text-gray-700">
            Current Focus
          </label>

          <textarea
            value={currentFocus}
            onChange={(event) =>
              setCurrentFocus(
                event.target.value
              )
            }
            rows={4}
            placeholder="What are we currently trying to improve?"
            className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none resize-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
          />

        </div>

        {/* NEXT CLASS FOCUS */}

        <div>

          <label className="text-sm font-semibold text-gray-700">
            Next Class Focus
          </label>

          <input
            value={planNextClassFocus}
            onChange={(event) =>
              setPlanNextClassFocus(
                event.target.value
              )
            }
            placeholder="e.g. Bilateral breathing"
            className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
          />

        </div>

      </div>

      {/* OBJECTIVES */}

      <div className="mt-5">

        <label className="text-sm font-semibold text-gray-700">
          Next Class Objectives
        </label>

        <textarea
          value={
            planNextClassObjectives
          }
          onChange={(event) =>
            setPlanNextClassObjectives(
              event.target.value
            )
          }
          rows={5}
          placeholder={
            "What should the student achieve next class?\n\nExample:\nMaintain body position\nImprove breathing rhythm\nComplete 4 x 25m"
          }
          className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none resize-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
        />

      </div>

      {/* ACTIONS */}

      <div className="flex flex-col sm:flex-row justify-end gap-3 mt-6">

        <button
          onClick={
            closeLearningPlan
          }
          disabled={
            savingLearningPlan
          }
          className="px-5 py-3 rounded-xl border border-gray-200 bg-white text-gray-600 font-semibold hover:bg-gray-50 transition"
        >
          Cancel
        </button>

        <button
          onClick={
            saveLearningPlan
          }
          disabled={
            savingLearningPlan
          }
          className="px-6 py-3 rounded-xl bg-[#084f70] hover:bg-[#043e58] text-white font-semibold disabled:opacity-50 transition"
        >
          {savingLearningPlan
            ? "Saving..."
            : "Save Learning Plan"}
        </button>

      </div>

    </div>

  )}

</section>
        {/* ================================= */}
        {/* NEXT CLASS / LATEST REVIEW */}
        {/* ================================= */}

        <div className="grid lg:grid-cols-2 gap-6 mb-6">

          {/* NEXT CLASS */}

          <section className="bg-white rounded-[28px] p-6 md:p-8 shadow-xl">

            <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
              Next Class
            </p>

            <h2 className="text-2xl font-bold text-[#00102e] mt-1">
              Upcoming Session
            </h2>

            {nextClass ? (
              <div className="mt-6">

                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">

                  <p className="font-bold text-[#084f70]">
                    {formatDate(
                      nextClass.date
                    )}
                  </p>

                  <p className="text-gray-700 mt-2">
                    🕐{" "}
                    {formatTime(
                      nextClass.startTime
                    )}{" "}
                    –{" "}
                    {formatTime(
                      nextClass.endTime
                    )}
                  </p>

                  <p className="text-gray-700 mt-1">
                    📍{" "}
                    {nextClass.location}
                  </p>

                </div>

                <div className="mt-5">

                  <p className="text-sm text-gray-400 uppercase font-semibold">
                    Next Focus
                  </p>

                  <p className="text-lg font-bold text-[#00102e] mt-2">
                    {nextClass.nextClassFocus ||
                      "Not assigned yet"}
                  </p>

                </div>

                {nextClass.nextClassObjectives && (
                  <div className="mt-4">

                    <p className="text-sm text-gray-400 uppercase font-semibold">
                      Objectives
                    </p>

                    <p className="text-gray-600 mt-2 whitespace-pre-line">
                      {
                        nextClass.nextClassObjectives
                      }
                    </p>

                  </div>
                )}

              </div>
            ) : (
              <div className="mt-6 bg-gray-50 rounded-2xl p-6 text-center">

                <div className="text-4xl mb-3">
                  📅
                </div>

                <p className="font-semibold text-[#00102e]">
                  No upcoming class
                </p>

                <p className="text-gray-500 text-sm mt-1">
                  This student currently has
                  no scheduled class.
                </p>

              </div>
            )}

          </section>

          {/* LATEST PROGRESS */}

          <section className="bg-white rounded-[28px] p-6 md:p-8 shadow-xl">

            <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
              Latest Progress
            </p>

            <h2 className="text-2xl font-bold text-[#00102e] mt-1">
              Most Recent Class
            </h2>

            {latestCompletedClass ? (
              <div className="mt-6">

                <div className="flex items-center justify-between gap-4">

                  <div>

                    <p className="font-bold text-[#00102e]">
                      {formatDate(
                        latestCompletedClass.date
                      )}
                    </p>

                    <span className="inline-block mt-2 px-3 py-1 rounded-full bg-green-50 text-green-700 text-xs font-bold">
                      HELD
                    </span>

                  </div>

                  <p className="text-sm font-semibold text-green-600">
                    ✓ Lesson Counted
                  </p>

                </div>

                <div className="mt-6">

                  <p className="text-sm text-gray-400 uppercase font-semibold">
                    Skill Focus
                  </p>

                  <p className="text-lg font-bold text-[#00102e] mt-2">
                    {latestCompletedClass.skillFocus ||
                      "Not recorded"}
                  </p>

                </div>

                <div className="mt-5">

                  <p className="text-sm text-gray-400 uppercase font-semibold">
                    Coach Review
                  </p>

                  <p className="text-gray-600 mt-2 leading-relaxed whitespace-pre-line">
                    {latestCompletedClass.coachNotes ||
                      "No coach review recorded yet."}
                  </p>

                </div>

              </div>
            ) : (
              <div className="mt-6 bg-gray-50 rounded-2xl p-6 text-center">

                <div className="text-4xl mb-3">
                  📝
                </div>

                <p className="font-semibold text-[#00102e]">
                  No completed classes yet
                </p>

                <p className="text-gray-500 text-sm mt-1">
                  Progress will appear here
                  after the student's first
                  completed lesson.
                </p>

              </div>
            )}

          </section>

        </div>

        {/* ================================= */}
        {/* CLASS HISTORY */}
        {/* ================================= */}

        <section className="bg-white rounded-[28px] overflow-hidden shadow-xl mb-6">

          <div className="p-6 md:p-8 border-b border-gray-100">

            <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
              Learning Journey
            </p>

            <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
              Class History
            </h2>

            <p className="text-gray-500 mt-2">
              Record what was taught, how the
              student performed and what comes
              next.
            </p>

          </div>

          <div className="p-6 md:p-8">

            {classOccurrences.length ===
            0 ? (
              <div className="text-center py-12">

                <div className="text-5xl mb-4">
                  🏊
                </div>

                <h3 className="text-xl font-bold text-[#00102e]">
                  No class history yet
                </h3>

                <p className="text-gray-500 mt-2">
                  Classes will appear here
                  once they are scheduled.
                </p>

              </div>
            ) : (
              <div className="space-y-4">

                {classOccurrences.map(
                  (occurrence) => {

                    const isReviewing =
                      reviewingClassId ===
                      occurrence._id;

                    return (
                      <div
                        key={
                          occurrence._id
                        }
                        className="border border-gray-200 rounded-2xl overflow-hidden"
                      >

                        {/* CLASS SUMMARY */}

                        <div className="p-5">

                          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">

                            <div>

                              <div className="flex flex-wrap items-center gap-2">

                                <p className="font-bold text-[#00102e]">
                                  {formatDate(
                                    occurrence.date
                                  )}
                                </p>

                                <span
                                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                                    occurrence.status ===
                                    "held"
                                      ? "bg-green-50 text-green-700"
                                      : occurrence.status ===
                                        "missed"
                                      ? "bg-red-50 text-red-600"
                                      : "bg-blue-50 text-[#084f70]"
                                  }`}
                                >
                                  {occurrence.status.toUpperCase()}
                                </span>

                              </div>

                              <p className="text-gray-500 mt-2">
                                🕐{" "}
                                {formatTime(
                                  occurrence.startTime
                                )}{" "}
                                –{" "}
                                {formatTime(
                                  occurrence.endTime
                                )}
                              </p>

                              <p className="text-gray-500 mt-1">
                                📍{" "}
                                {occurrence.location}
                              </p>

                            </div>

                            <div className="flex items-center gap-4">

                              <div className="text-right">

                                <p className="text-sm text-gray-400">
                                  Lesson
                                </p>

                                <p
                                  className={`font-semibold mt-1 ${
                                    occurrence.countedAsLesson
                                      ? "text-green-600"
                                      : "text-gray-500"
                                  }`}
                                >
                                  {occurrence.countedAsLesson
                                    ? "✓ Counted"
                                    : "Not counted"}
                                </p>

                              </div>

                              {occurrence.status ===
                                "held" && (
                                <button
                                  onClick={() =>
                                    isReviewing
                                      ? closeReview()
                                      : openReview(
                                          occurrence
                                        )
                                  }
                                  className="px-4 py-2 rounded-xl bg-[#084f70] text-white font-semibold hover:bg-[#043e58] transition"
                                >
                                  {isReviewing
                                    ? "Close"
                                    : occurrence.skillFocus ||
                                      occurrence.coachNotes
                                    ? "Edit Review"
                                    : "Add Review"}
                                </button>
                              )}

                            </div>

                          </div>

                          {/* EXISTING REVIEW */}

                          {occurrence.status ===
                            "held" &&
                            (occurrence.skillFocus ||
                              occurrence.coachNotes ||
                              occurrence.nextClassFocus) && (
                              <div className="mt-5 pt-5 border-t border-gray-100 grid md:grid-cols-3 gap-4">

                                {occurrence.skillFocus && (
                                  <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase">
                                      Skill Focus
                                    </p>

                                    <p className="font-semibold text-[#00102e] mt-1">
                                      {
                                        occurrence.skillFocus
                                      }
                                    </p>
                                  </div>
                                )}

                                {occurrence.coachNotes && (
                                  <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase">
                                      Coach Review
                                    </p>

                                    <p className="text-sm text-gray-600 mt-1 whitespace-pre-line">
                                      {
                                        occurrence.coachNotes
                                      }
                                    </p>
                                  </div>
                                )}

                                {occurrence.nextClassFocus && (
                                  <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase">
                                      Next Focus
                                    </p>

                                    <p className="font-semibold text-[#084f70] mt-1">
                                      {
                                        occurrence.nextClassFocus
                                      }
                                    </p>
                                  </div>
                                )}

                              </div>
                            )}

                        </div>

                        {/* REVIEW FORM */}

                        {isReviewing && (
                          <div className="bg-[#f8fafc] border-t border-gray-100 p-5 md:p-6">

                            <div className="mb-6">

                              <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                                Class Review
                              </p>

                              <h3 className="text-xl font-bold text-[#00102e] mt-1">
                                Record this lesson
                              </h3>

                              <p className="text-gray-500 text-sm mt-1">
                                This information will
                                become part of the
                                student's learning
                                history.
                              </p>

                            </div>

                            <div className="grid md:grid-cols-2 gap-5">

                              {/* SKILL */}

                              <div>

                                <label className="text-sm font-semibold text-gray-700">
                                  Skill Focus
                                </label>

                                <input
                                  value={
                                    skillFocus
                                  }
                                  onChange={(
                                    event
                                  ) =>
                                    setSkillFocus(
                                      event.target
                                        .value
                                    )
                                  }
                                  placeholder="e.g. Freestyle breathing"
                                  className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                                />

                              </div>

                              {/* NEXT FOCUS */}

                              <div>

                                <label className="text-sm font-semibold text-gray-700">
                                  Next Class Focus
                                </label>

                                <input
                                  value={
                                    nextClassFocus
                                  }
                                  onChange={(
                                    event
                                  ) =>
                                    setNextClassFocus(
                                      event.target
                                        .value
                                    )
                                  }
                                  placeholder="e.g. Bilateral breathing"
                                  className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                                />

                              </div>

                              {/* COACH NOTES */}

                              <div>

                                <label className="text-sm font-semibold text-gray-700">
                                  Coach Review
                                </label>

                                <textarea
                                  value={
                                    coachNotes
                                  }
                                  onChange={(
                                    event
                                  ) =>
                                    setCoachNotes(
                                      event.target
                                        .value
                                    )
                                  }
                                  rows={5}
                                  placeholder="How did the student perform?"
                                  className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none resize-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                                />

                              </div>

                              {/* OBJECTIVES */}

                              <div>

                                <label className="text-sm font-semibold text-gray-700">
                                  Next Class Objectives
                                </label>

                                <textarea
                                  value={
                                    nextClassObjectives
                                  }
                                  onChange={(
                                    event
                                  ) =>
                                    setNextClassObjectives(
                                      event.target
                                        .value
                                    )
                                  }
                                  rows={5}
                                  placeholder="What should the student achieve next class?"
                                  className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none resize-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                                />

                              </div>

                            </div>

                            {/* FORM ACTIONS */}

                            <div className="flex flex-col sm:flex-row justify-end gap-3 mt-6">

                              <button
                                onClick={
                                  closeReview
                                }
                                disabled={
                                  savingReview
                                }
                                className="px-5 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-white transition"
                              >
                                Cancel
                              </button>

                              <button
                                onClick={() =>
                                  saveReview(
                                    occurrence._id
                                  )
                                }
                                disabled={
                                  savingReview
                                }
                                className="px-6 py-3 rounded-xl bg-[#084f70] hover:bg-[#043e58] text-white font-semibold disabled:opacity-50 transition"
                              >
                                {savingReview
                                  ? "Saving..."
                                  : "Save Review"}
                              </button>

                            </div>

                          </div>
                        )}

                      </div>
                    );
                  }
                )}

              </div>
            )}

          </div>

        </section>

        {/* ================================= */}
        {/* BOOKING HISTORY */}
        {/* ================================= */}

        <section className="bg-white rounded-[28px] overflow-hidden shadow-xl">

          <div className="p-6 md:p-8 border-b border-gray-100">

            <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
              Scheduling
            </p>

            <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
              Booking History
            </h2>

          </div>

          <div className="p-6 md:p-8">

            {bookings.length === 0 ? (
              <div className="text-center py-10">

                <p className="text-gray-500">
                  No booking history available.
                </p>

              </div>
            ) : (
              <div className="space-y-4">

                {bookings.map(
                  (booking) => (
                    <div
                      key={
                        booking._id
                      }
                      className="border border-gray-200 rounded-2xl p-5"
                    >

                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

                        <div>

                          <div className="flex flex-wrap items-center gap-2">

                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold ${
                                booking.scheduleType ===
                                "fixed"
                                  ? "bg-blue-50 text-[#084f70]"
                                  : "bg-green-50 text-green-700"
                              }`}
                            >
                              {booking.scheduleType.toUpperCase()}
                            </span>

                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold ${
                                booking.bookingStatus ===
                                "confirmed"
                                  ? "bg-green-50 text-green-700"
                                  : booking.bookingStatus ===
                                    "rejected"
                                  ? "bg-red-50 text-red-600"
                                  : "bg-yellow-50 text-yellow-700"
                              }`}
                            >
                              {booking.bookingStatus.toUpperCase()}
                            </span>

                          </div>

                          <p className="font-semibold text-[#00102e] mt-3">

                            {booking.scheduleType ===
                            "fixed"
                              ? `${
                                  DAYS[
                                    booking.dayOfWeek ??
                                      0
                                  ]
                                } every week`
                              : formatDate(
                                  booking.date
                                )}

                          </p>

                          <p className="text-gray-500 mt-1">

                            {formatTime(
                              booking.startTime
                            )}{" "}
                            –{" "}
                            {formatTime(
                              booking.endTime
                            )}

                          </p>

                        </div>

                        <div className="md:text-right">

                          <p className="text-sm text-gray-400">
                            Location
                          </p>

                          <p className="font-semibold text-[#00102e] mt-1">
                            {booking.location}
                          </p>

                        </div>

                      </div>

                    </div>
                  )
                )}

              </div>
            )}

          </div>

        </section>

      </div>

    </main>
  );
}