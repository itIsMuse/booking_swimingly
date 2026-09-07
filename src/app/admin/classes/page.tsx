"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Student {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  package: number;
  lessonsRemaining: number;
}

interface Timeslot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location: string;
}

interface ClassBooking {
  _id: string;

  student: Student;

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

  classStatus:
    | "scheduled"
    | "held"
    | "missed";

  countedAsLesson: boolean;

  createdAt: string;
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

export default function AdminClassesPage() {
  const router = useRouter();

  const [classes, setClasses] =
    useState<ClassBooking[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [processingId, setProcessingId] =
    useState<string | null>(null);

  const [message, setMessage] =
    useState("");

  const [filter, setFilter] = useState<
    "all" | "today" | "upcoming"
  >("all");

  useEffect(() => {
    loadClasses();
  }, []);

  // =========================================
  // LOAD CLASSES
  // =========================================

  async function loadClasses() {
    try {
      setLoading(true);
      setMessage("");

      const res = await fetch(
        "/api/admin/classes"
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            "Failed to load classes."
        );
      }

      setClasses(data.bookings || []);
    } catch (error: any) {
      console.error(error);

      setMessage(
        error.message ||
          "Failed to load classes."
      );
    } finally {
      setLoading(false);
    }
  }

  // =========================================
  // MARK CLASS
  // =========================================

  async function updateClassStatus(
    bookingId: string,
    action: "held" | "missed"
  ) {
    try {
      setProcessingId(bookingId);
      setMessage("");

      const res = await fetch(
        `/api/admin/classes/${bookingId}`,
        {
          method: "PATCH",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            action,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            "Failed to update class."
        );
      }

      setClasses((current) =>
        current.map((item) =>
          item._id === bookingId
            ? {
                ...item,
                classStatus: action,
                countedAsLesson:
                  action === "held",
              }
            : item
        )
      );

      setMessage(
        action === "held"
          ? "Class marked as held. One lesson has been counted."
          : "Class marked as missed. No lesson was deducted."
      );
    } catch (error: any) {
      console.error(error);

      setMessage(
        error.message ||
          "Failed to update class."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // =========================================
  // DATE HELPERS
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

  function formatShortDate(date: string) {
    if (!date) return "—";

    const parsed = new Date(
      `${date}T00:00:00`
    );

    return parsed.toLocaleDateString(
      "en-NG",
      {
        month: "short",
        day: "numeric",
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

  function isToday(date: string) {
    const today = new Date();

    const target = new Date(
      `${date}T00:00:00`
    );

    return (
      today.toDateString() ===
      target.toDateString()
    );
  }

  function isUpcoming(date: string) {
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const target = new Date(
      `${date}T00:00:00`
    );

    return target >= today;
  }

  // =========================================
  // FILTER
  // =========================================

  const filteredClasses =
    classes.filter((item) => {
      if (filter === "today") {
        return isToday(item.date);
      }

      if (filter === "upcoming") {
        return isUpcoming(item.date);
      }

      return true;
    });

  // =========================================
  // SORT
  // =========================================

  const sortedClasses =
    [...filteredClasses].sort(
      (a, b) => {
        const first = new Date(
          `${a.date}T${a.startTime}`
        ).getTime();

        const second = new Date(
          `${b.date}T${b.startTime}`
        ).getTime();

        return first - second;
      }
    );

  // =========================================
  // COUNTS
  // =========================================

  const todayCount = classes.filter(
    (item) => isToday(item.date)
  ).length;

  const upcomingCount = classes.filter(
    (item) =>
      isUpcoming(item.date)
  ).length;

  const scheduledCount =
    classes.filter(
      (item) =>
        item.classStatus ===
        "scheduled"
    ).length;

  const heldCount =
    classes.filter(
      (item) =>
        item.classStatus ===
        "held"
    ).length;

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
            Loading classes...
          </p>

        </div>
      </main>
    );
  }

  // =========================================
  // PAGE
  // =========================================

  return (
    <main className="min-h-screen bg-[#00102e] px-5 py-8 md:py-12">

      <div className="max-w-7xl mx-auto">

        {/* ================================= */}
        {/* HEADER */}
        {/* ================================= */}

        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-8">

          <div>

            <p className="text-blue-300 font-semibold tracking-[0.15em] text-sm uppercase">
              Swimingly Admin
            </p>

            <h1 className="text-3xl md:text-5xl font-bold text-white mt-2">
              Classes
            </h1>

            <p className="text-gray-300 mt-3">
              Manage scheduled classes and
              record what happened.
            </p>

          </div>

          <button
            onClick={loadClasses}
            className="self-start border border-white/20 bg-white/10 hover:bg-white/15 text-white px-5 py-3 rounded-xl font-semibold transition"
          >
            ↻ Refresh
          </button>

        </div>

        {/* ================================= */}
        {/* MESSAGE */}
        {/* ================================= */}

        {message && (
          <div className="bg-white rounded-2xl p-4 mb-6 shadow-sm">

            <p className="text-[#084f70] font-medium">
              {message}
            </p>

          </div>
        )}

        {/* ================================= */}
        {/* SUMMARY */}
        {/* ================================= */}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

          <div className="bg-white rounded-2xl p-5 shadow-xl">

            <p className="text-sm text-gray-500">
              Today's Classes
            </p>

            <p className="text-3xl font-bold text-[#00102e] mt-1">
              {todayCount}
            </p>

          </div>

          <div className="bg-white rounded-2xl p-5 shadow-xl">

            <p className="text-sm text-gray-500">
              Upcoming
            </p>

            <p className="text-3xl font-bold text-[#084f70] mt-1">
              {upcomingCount}
            </p>

          </div>

          <div className="bg-white rounded-2xl p-5 shadow-xl">

            <p className="text-sm text-gray-500">
              Scheduled
            </p>

            <p className="text-3xl font-bold text-yellow-600 mt-1">
              {scheduledCount}
            </p>

          </div>

          <div className="bg-white rounded-2xl p-5 shadow-xl">

            <p className="text-sm text-gray-500">
              Held
            </p>

            <p className="text-3xl font-bold text-green-600 mt-1">
              {heldCount}
            </p>

          </div>

        </div>

        {/* ================================= */}
        {/* MAIN CARD */}
        {/* ================================= */}

        <section className="bg-white rounded-[28px] overflow-hidden shadow-xl">

          {/* HEADER */}

          <div className="p-6 md:p-8 border-b border-gray-100">

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

              <div>

                <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                  Class Management
                </p>

                <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                  Scheduled Classes
                </h2>

              </div>

              {/* FILTER */}

              <div className="flex bg-gray-100 rounded-xl p-1">

                <button
                  onClick={() =>
                    setFilter("all")
                  }
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    filter === "all"
                      ? "bg-white text-[#084f70] shadow-sm"
                      : "text-gray-500"
                  }`}
                >
                  All
                </button>

                <button
                  onClick={() =>
                    setFilter("today")
                  }
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    filter === "today"
                      ? "bg-white text-[#084f70] shadow-sm"
                      : "text-gray-500"
                  }`}
                >
                  Today
                </button>

                <button
                  onClick={() =>
                    setFilter("upcoming")
                  }
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    filter === "upcoming"
                      ? "bg-white text-[#084f70] shadow-sm"
                      : "text-gray-500"
                  }`}
                >
                  Upcoming
                </button>

              </div>

            </div>

          </div>

          {/* ================================= */}
          {/* EMPTY */}
          {/* ================================= */}

          {sortedClasses.length ===
          0 ? (
            <div className="text-center py-16 px-6">

              <div className="text-5xl mb-4">
                📅
              </div>

              <h3 className="text-2xl font-bold text-[#00102e]">
                No classes found
              </h3>

              <p className="text-gray-500 mt-2">
                There are no classes matching
                this filter.
              </p>

            </div>
          ) : (

            /* ================================= */
            /* CLASSES */
            /* ================================= */

            <div className="p-6 md:p-8 space-y-5">

              {sortedClasses.map(
                (classItem) => {

                  const student =
                    classItem.student;

                  const isProcessing =
                    processingId ===
                    classItem._id;

                  return (
                    <div
                      key={
                        classItem._id
                      }
                      className="border border-gray-200 rounded-2xl overflow-hidden"
                    >

                      {/* CLASS TOP */}

                      <div className="p-6">

                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">

                          {/* STUDENT */}

                          <div>

                            <div className="flex flex-wrap items-center gap-2">

                              <h3 className="text-xl md:text-2xl font-bold text-[#00102e]">
                                {
                                  student?.fullName ||
                                  classItem.name
                                }
                              </h3>

                              <span
                                className={`px-3 py-1 rounded-full text-xs font-bold ${
                                  classItem.scheduleType ===
                                  "fixed"
                                    ? "bg-blue-50 text-[#084f70]"
                                    : "bg-green-50 text-green-700"
                                }`}
                              >
                                {classItem.scheduleType ===
                                "fixed"
                                  ? "FIXED"
                                  : "FLEXIBLE"}
                              </span>

                              <span
                                className={`px-3 py-1 rounded-full text-xs font-bold ${
                                  classItem.classStatus ===
                                  "held"
                                    ? "bg-green-50 text-green-700"
                                    : classItem.classStatus ===
                                      "missed"
                                    ? "bg-red-50 text-red-600"
                                    : "bg-yellow-50 text-yellow-700"
                                }`}
                              >
                                {classItem.classStatus.toUpperCase()}
                              </span>

                            </div>

                            <p className="text-gray-500 mt-2">
                              {student?.email ||
                                classItem.email}
                            </p>

                          </div>

                          {/* STUDENT LINK */}

                          {student?._id && (
                            <button
                              onClick={() =>
                                router.push(
                                  `/admin/students/${student._id}`
                                )
                              }
                              className="self-start px-4 py-2 rounded-xl border border-[#084f70]/20 text-[#084f70] font-semibold hover:bg-blue-50 transition"
                            >
                              View Student →
                            </button>
                          )}

                        </div>

                        {/* ================================= */}
                        {/* DETAILS */}
                        {/* ================================= */}

                        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">

                          {/* DATE */}

                          <div className="bg-gray-50 rounded-xl p-4">

                            <p className="text-xs font-semibold text-gray-400 uppercase">
                              Date
                            </p>

                            <p className="font-semibold text-[#00102e] mt-2">
                              {formatDate(
                                classItem.date
                              )}
                            </p>

                          </div>

                          {/* TIME */}

                          <div className="bg-gray-50 rounded-xl p-4">

                            <p className="text-xs font-semibold text-gray-400 uppercase">
                              Time
                            </p>

                            <p className="font-semibold text-[#00102e] mt-2">
                              {formatTime(
                                classItem.startTime
                              )}{" "}
                              –{" "}
                              {formatTime(
                                classItem.endTime
                              )}
                            </p>

                          </div>

                          {/* LOCATION */}

                          <div className="bg-gray-50 rounded-xl p-4">

                            <p className="text-xs font-semibold text-gray-400 uppercase">
                              Location
                            </p>

                            <p className="font-semibold text-[#00102e] mt-2">
                              {classItem.location}
                            </p>

                          </div>

                          {/* LESSONS */}

                          <div className="bg-gray-50 rounded-xl p-4">

                            <p className="text-xs font-semibold text-gray-400 uppercase">
                              Lessons Remaining
                            </p>

                            <p className="font-semibold text-[#00102e] mt-2">
                              {student?.lessonsRemaining ??
                                "—"}
                            </p>

                          </div>

                        </div>

                        {/* ================================= */}
                        {/* ACTION AREA */}
                        {/* ================================= */}

                        {classItem.classStatus ===
                          "scheduled" && (
                          <div className="mt-6 pt-6 border-t border-gray-100">

                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

                              <div>

                                <p className="font-semibold text-[#00102e]">
                                  Has this class happened?
                                </p>

                                <p className="text-sm text-gray-500 mt-1">
                                  Mark it as held if
                                  the lesson took
                                  place, or missed if
                                  it did not.
                                </p>

                              </div>

                              <div className="flex gap-3">

                                <button
                                  disabled={
                                    isProcessing
                                  }
                                  onClick={() =>
                                    updateClassStatus(
                                      classItem._id,
                                      "missed"
                                    )
                                  }
                                  className="px-5 py-3 rounded-xl border border-red-200 text-red-600 font-semibold hover:bg-red-50 disabled:opacity-50 transition"
                                >
                                  {isProcessing
                                    ? "Processing..."
                                    : "Mark Missed"}
                                </button>

                                <button
                                  disabled={
                                    isProcessing
                                  }
                                  onClick={() =>
                                    updateClassStatus(
                                      classItem._id,
                                      "held"
                                    )
                                  }
                                  className="px-5 py-3 rounded-xl bg-[#084f70] text-white font-semibold hover:bg-[#043e58] disabled:opacity-50 transition"
                                >
                                  {isProcessing
                                    ? "Processing..."
                                    : "Mark Held"}
                                </button>

                              </div>

                            </div>

                          </div>
                        )}

                        {/* ================================= */}
                        {/* COMPLETED STATUS */}
                        {/* ================================= */}

                        {classItem.classStatus ===
                          "held" && (
                          <div className="mt-6 bg-green-50 border border-green-100 rounded-xl p-4">

                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">

                              <div>

                                <p className="font-semibold text-green-800">
                                  ✓ Class completed
                                </p>

                                <p className="text-sm text-green-700 mt-1">
                                  This class was
                                  counted as a
                                  lesson.
                                </p>

                              </div>

                              <button
                                onClick={() =>
                                  router.push(
                                    `/admin/students/${student?._id}`
                                  )
                                }
                                className="self-start px-4 py-2 rounded-xl bg-white border border-green-200 text-green-700 font-semibold hover:bg-green-100 transition"
                              >
                                Add / Edit Review →
                              </button>

                            </div>

                          </div>
                        )}

                        {/* ================================= */}
                        {/* MISSED STATUS */}
                        {/* ================================= */}

                        {classItem.classStatus ===
                          "missed" && (
                          <div className="mt-6 bg-red-50 border border-red-100 rounded-xl p-4">

                            <p className="font-semibold text-red-700">
                              Class missed
                            </p>

                            <p className="text-sm text-red-600 mt-1">
                              No lesson was deducted
                              from the student's
                              package.
                            </p>

                          </div>
                        )}

                      </div>

                    </div>
                  );
                }
              )}

            </div>
          )}

        </section>

      </div>

    </main>
  );
}