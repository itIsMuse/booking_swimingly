"use client";

import { useEffect, useMemo, useState } from "react";

interface Student {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  package: number;
  lessonsCompleted: number;
  lessonsRemaining: number;
  scheduleType?: "fixed" | "flexible" | null;
  preferredLocation?: string;
  status: "active" | "inactive";
}

interface UpcomingClass {
  _id: string;

  student: Student;

  date: string;
  dayOfWeek: number;

  startTime: string;
  endTime: string;

  location: string;

  locationType:
    | "swimingly_pool"
    | "private_pool";

  locationAddress?: string;

  status: "scheduled";

  booking?: {
    scheduleType: "fixed" | "flexible";
    bookingStatus: string;
    location: string;
    locationType: string;
    locationAddress?: string;
  };

  coach?: {
    fullName: string;
    email: string;
    phone: string;
  };
}

interface WorkspaceData {
  student: Student;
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

function formatTime(time: string) {
  if (!time) return "—";

  const [hour, minute] = time.split(":");

  const date = new Date();

  date.setHours(
    Number(hour),
    Number(minute)
  );

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(date: string) {
  if (!date) return "—";

  return new Date(
    `${date}T00:00:00`
  ).toLocaleDateString("en-NG", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatShortDate(date: string) {
  if (!date) return "—";

  return new Date(
    `${date}T00:00:00`
  ).toLocaleDateString("en-NG", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function getTodayName() {
  return DAYS[new Date().getDay()];
}

function isToday(date: string) {
  if (!date) return false;

  const today = new Date();

  const target = new Date(
    `${date}T00:00:00`
  );

  return (
    today.toDateString() ===
    target.toDateString()
  );
}

function isPast(date: string) {
  if (!date) return false;

  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const target = new Date(
    `${date}T00:00:00`
  );

  return target < today;
}

export default function AdminClassesPage() {
  const [classes, setClasses] =
    useState<UpcomingClass[]>([]);

  const [students, setStudents] =
    useState<Student[]>([]);

  const [search, setSearch] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [message, setMessage] =
    useState("");

  // =====================================================
  // LOAD COACH DASHBOARD
  // =====================================================

  useEffect(() => {
    loadDashboard();
  }, []);

 async function loadDashboard() {
  try {
    setLoading(true);
    setMessage("");

    // ============================================
    // LOAD CLASSES
    // ============================================

    const classesRes = await fetch(
      "/api/admin/classes"
    );

    const classesText = await classesRes.text();

    console.log(
      "ADMIN CLASSES STATUS:",
      classesRes.status
    );

    console.log(
      "ADMIN CLASSES RESPONSE:",
      classesText
    );

    let classesData;

    try {
      classesData = JSON.parse(classesText);
    } catch {
      throw new Error(
        `The /api/admin/classes endpoint returned HTML instead of JSON. Status: ${classesRes.status}`
      );
    }

    if (!classesRes.ok) {
      throw new Error(
        classesData.error ||
          "Failed to load classes."
      );
    }

    setClasses(
      classesData.occurrences ||
        classesData.classes ||
        []
    );

    // ============================================
    // LOAD STUDENTS
    // ============================================

    const studentsRes = await fetch(
      "/api/admin/coach-workspace"
    );

    const studentsText =
      await studentsRes.text();

    console.log(
      "COACH WORKSPACE STATUS:",
      studentsRes.status
    );

    console.log(
      "COACH WORKSPACE RESPONSE:",
      studentsText
    );

    let studentsData;

    try {
      studentsData =
        JSON.parse(studentsText);
    } catch {
      throw new Error(
        `The /api/admin/coach-workspace endpoint returned HTML instead of JSON. Status: ${studentsRes.status}`
      );
    }

    if (!studentsRes.ok) {
      throw new Error(
        studentsData.error ||
          "Failed to load students."
      );
    }

    setStudents(
      studentsData.students || []
    );
  } catch (error: any) {
    console.error(
      "COACH DASHBOARD ERROR:",
      error
    );

    setMessage(
      error.message ||
        "Failed to load coach dashboard."
    );
  } finally {
    setLoading(false);
  }
}
  // =====================================================
  // TODAY
  // =====================================================

  const todayClasses = useMemo(() => {
    return classes
      .filter((classItem) =>
        isToday(classItem.date)
      )
      .sort((a, b) => {
        return (
          a.startTime.localeCompare(
            b.startTime
          )
        );
      });
  }, [classes]);

  // =====================================================
  // UPCOMING
  // =====================================================

  const upcomingClasses = useMemo(() => {
    return classes
      .filter(
        (classItem) =>
          !isToday(classItem.date) &&
          !isPast(classItem.date)
      )
      .sort((a, b) => {
        const first = new Date(
          `${a.date}T${a.startTime}`
        ).getTime();

        const second = new Date(
          `${b.date}T${b.startTime}`
        ).getTime();

        return first - second;
      })
      .slice(0, 10);
  }, [classes]);

  // =====================================================
  // SEARCH STUDENTS
  // =====================================================

  const filteredStudents = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    if (!query) {
      return students.slice(0, 8);
    }

    return students
      .filter((student) => {
        return (
          student.fullName
            .toLowerCase()
            .includes(query) ||
          student.email
            .toLowerCase()
            .includes(query) ||
          student.phone
            .toLowerCase()
            .includes(query)
        );
      })
      .slice(0, 10);
  }, [students, search]);

  // =====================================================
  // STATS
  // =====================================================

  const totalToday = todayClasses.length;

  const totalUpcoming =
    upcomingClasses.length;

  const studentsWithRemainingLessons =
    students.filter(
      (student) =>
        student.lessonsRemaining > 0
    ).length;

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <main className="min-h-screen bg-[#00102e] flex items-center justify-center px-6">
        <div className="text-center">

          <div className="text-5xl mb-5">
            🏊
          </div>

          <h1 className="text-2xl font-bold text-white">
            Swimingly Coach Dashboard
          </h1>

          <p className="text-blue-200 mt-2">
            Loading today's classes...
          </p>

        </div>
      </main>
    );
  }

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <main className="min-h-screen bg-[#00102e] px-5 py-8 md:py-12">

      <div className="max-w-7xl mx-auto">

        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <header className="mb-8">

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">

            <div>

              <p className="text-blue-300 font-semibold tracking-[0.15em] text-sm uppercase">
                Swimingly
              </p>

              <h1 className="text-3xl md:text-5xl font-bold text-white mt-2">
                Coach Dashboard
              </h1>

              <p className="text-gray-300 mt-3">
                {getTodayName()} — here's what you
                have to teach today.
              </p>

            </div>

            <button
              onClick={loadDashboard}
              className="self-start border border-white/20 bg-white/10 hover:bg-white/15 text-white px-5 py-3 rounded-xl font-semibold transition"
            >
              ↻ Refresh
            </button>

          </div>

        </header>

        {/* ================================================= */}
        {/* MESSAGE */}
        {/* ================================================= */}

        {message && (
          <div className="bg-white rounded-2xl p-4 mb-6">

            <p className="text-[#084f70] font-medium">
              {message}
            </p>

          </div>
        )}

        {/* ================================================= */}
        {/* SUMMARY */}
        {/* ================================================= */}

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">

          <div className="bg-white rounded-2xl p-5 shadow-xl">

            <p className="text-sm text-gray-500">
              Today's Classes
            </p>

            <p className="text-3xl font-bold text-[#00102e] mt-1">
              {totalToday}
            </p>

          </div>

          <div className="bg-white rounded-2xl p-5 shadow-xl">

            <p className="text-sm text-gray-500">
              Upcoming
            </p>

            <p className="text-3xl font-bold text-[#084f70] mt-1">
              {totalUpcoming}
            </p>

          </div>

          <div className="bg-white rounded-2xl p-5 shadow-xl">

            <p className="text-sm text-gray-500">
              Active Students
            </p>

            <p className="text-3xl font-bold text-green-600 mt-1">
              {studentsWithRemainingLessons}
            </p>

          </div>

        </div>

        {/* ================================================= */}
        {/* TODAY'S CLASSES */}
        {/* ================================================= */}

        <section className="bg-white rounded-[28px] shadow-xl overflow-hidden mb-6">

          <div className="p-6 md:p-8 border-b border-gray-100">

            <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
              Today
            </p>

            <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
              Today's Classes
            </h2>

            <p className="text-gray-500 mt-2">
              Open a class to prepare the lesson,
              review the student's progress and
              record coaching information.
            </p>

          </div>

          <div className="p-6 md:p-8">

            {todayClasses.length === 0 ? (
              <div className="text-center py-12">

                <div className="text-5xl mb-4">
                  🌊
                </div>

                <h3 className="text-xl font-bold text-[#00102e]">
                  No classes today
                </h3>

                <p className="text-gray-500 mt-2">
                  You don't have any scheduled
                  classes for today.
                </p>

              </div>
            ) : (
              <div className="space-y-4">

                {todayClasses.map(
                  (classItem) => (
                    <div
                      key={classItem._id}
                      className="border border-gray-200 rounded-2xl p-5 md:p-6"
                    >

                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">

                        {/* CLASS INFO */}

                        <div>

                          <div className="flex flex-wrap items-center gap-2">

                            <h3 className="text-xl md:text-2xl font-bold text-[#00102e]">
                              {
                                classItem.student
                                  ?.fullName ||
                                "Student"
                              }
                            </h3>

                            {classItem.booking
                              ?.scheduleType && (
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-bold ${
                                  classItem.booking
                                    .scheduleType ===
                                  "fixed"
                                    ? "bg-blue-50 text-[#084f70]"
                                    : "bg-green-50 text-green-700"
                                }`}
                              >
                                {classItem.booking
                                  .scheduleType ===
                                "fixed"
                                  ? "FIXED"
                                  : "FLEXIBLE"}
                              </span>
                            )}

                          </div>

                          <p className="text-[#084f70] font-semibold mt-2">
                            {formatTime(
                              classItem.startTime
                            )}{" "}
                            –{" "}
                            {formatTime(
                              classItem.endTime
                            )}
                          </p>

                          <p className="text-gray-500 mt-1">
                            {classItem.location}
                          </p>

                        </div>

                        {/* STUDENT PROGRESS */}

                        <div className="flex gap-3">

                          <div className="bg-gray-50 rounded-xl px-4 py-3">

                            <p className="text-xs uppercase font-semibold text-gray-400">
                              Completed
                            </p>

                            <p className="text-xl font-bold text-[#00102e]">
                              {
                                classItem.student
                                  ?.lessonsCompleted ??
                                0
                              }
                            </p>

                          </div>

                          <div className="bg-blue-50 rounded-xl px-4 py-3">

                            <p className="text-xs uppercase font-semibold text-gray-400">
                              Remaining
                            </p>

                            <p className="text-xl font-bold text-[#084f70]">
                              {
                                classItem.student
                                  ?.lessonsRemaining ??
                                0
                              }
                            </p>

                          </div>

                        </div>

                        {/* OPEN */}

                        <button
                          onClick={() => {
                            window.location.href =
                              `/admin/classes/${classItem._id}`;
                          }}
                          className="px-6 py-3 rounded-xl bg-[#084f70] text-white font-semibold hover:bg-[#043e58] transition whitespace-nowrap"
                        >
                          Open Class →
                        </button>

                      </div>

                    </div>
                  )
                )}

              </div>
            )}

          </div>

        </section>

        {/* ================================================= */}
        {/* UPCOMING CLASSES */}
        {/* ================================================= */}

        <section className="bg-white rounded-[28px] shadow-xl overflow-hidden mb-6">

          <div className="p-6 md:p-8 border-b border-gray-100">

            <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
              Coming Up
            </p>

            <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
              Upcoming Classes
            </h2>

          </div>

          <div className="p-6 md:p-8">

            {upcomingClasses.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No upcoming classes.
              </p>
            ) : (
              <div className="space-y-3">

                {upcomingClasses.map(
                  (classItem) => (
                    <div
                      key={classItem._id}
                      className="border border-gray-100 rounded-xl p-4"
                    >

                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

                        <div>

                          <p className="font-bold text-[#00102e]">
                            {
                              classItem.student
                                ?.fullName ||
                              "Student"
                            }
                          </p>

                          <p className="text-sm text-[#084f70] font-semibold mt-1">
                            {formatShortDate(
                              classItem.date
                            )}{" "}
                            •{" "}
                            {formatTime(
                              classItem.startTime
                            )}{" "}
                            –{" "}
                            {formatTime(
                              classItem.endTime
                            )}
                          </p>

                          <p className="text-sm text-gray-500 mt-1">
                            {classItem.location}
                          </p>

                        </div>

                        <button
                          onClick={() => {
                            window.location.href =
                              `/admin/classes/${classItem._id}`;
                          }}
                          className="self-start px-4 py-2 rounded-xl border border-[#084f70]/20 text-[#084f70] font-semibold hover:bg-blue-50 transition"
                        >
                          Open →
                        </button>

                      </div>

                    </div>
                  )
                )}

              </div>
            )}

          </div>

        </section>

        {/* ================================================= */}
        {/* STUDENT SEARCH */}
        {/* ================================================= */}

        <section className="bg-white rounded-[28px] shadow-xl overflow-hidden">

          <div className="p-6 md:p-8 border-b border-gray-100">

            <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
              Students
            </p>

            <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
              Find a Student
            </h2>

            <p className="text-gray-500 mt-2">
              Open any student's coaching workspace,
              even if they don't have a class today.
            </p>

          </div>

          <div className="p-6 md:p-8">

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search by name, email or phone..."
              className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-[#084f70]/20 focus:border-[#084f70]"
            />

            <div className="mt-5 grid md:grid-cols-2 gap-3">

              {filteredStudents.length === 0 ? (
                <div className="md:col-span-2 text-center py-8">
                  <p className="text-gray-500">
                    No students found.
                  </p>
                </div>
              ) : (
                filteredStudents.map(
                  (student) => (
                    <div
                      key={student._id}
                      className="border border-gray-100 rounded-xl p-4"
                    >

                      <div className="flex items-center justify-between gap-4">

                        <div>

                          <p className="font-bold text-[#00102e]">
                            {student.fullName}
                          </p>

                          <p className="text-sm text-gray-500 mt-1">
                            {student.email}
                          </p>

                          <p className="text-sm text-[#084f70] font-semibold mt-2">
                            {student.lessonsCompleted}{" "}
                            completed •{" "}
                            {student.lessonsRemaining}{" "}
                            remaining
                          </p>

                        </div>

                        <button
                          onClick={() => {
                            window.location.href =
                              `/admin/students/${student._id}`;
                          }}
                          className="px-4 py-2 rounded-xl border border-[#084f70]/20 text-[#084f70] font-semibold hover:bg-blue-50 transition whitespace-nowrap"
                        >
                          View →
                        </button>

                      </div>

                    </div>
                  )
                )
              )}

            </div>

          </div>

        </section>

      </div>

    </main>
  );
}