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
  scheduleType?: "fixed" | "flexible";
  preferredLocation?: string;
}

export default function AdminStudentsPage() {
  const router = useRouter();

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadStudents();
  }, []);

  async function loadStudents() {
    try {
      setLoading(true);
      setMessage("");

      const res = await fetch("/api/admin/students");
      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || "Failed to load students."
        );
      }

      setStudents(data.students || []);
    } catch (error: any) {
      console.error(error);
      setMessage(
        error.message || "Failed to load students."
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredStudents = students.filter((student) => {
    const term = search.toLowerCase().trim();

    if (!term) return true;

    return (
      student.fullName.toLowerCase().includes(term) ||
      student.email.toLowerCase().includes(term) ||
      student.phone.toLowerCase().includes(term)
    );
  });

  if (loading) {
    return (
      <main className="min-h-screen bg-[#00102e] flex items-center justify-center px-6">
        <div className="text-center">
          <div className="text-5xl mb-5">🏊</div>

          <h1 className="text-2xl font-bold text-white">
            Swimingly Admin
          </h1>

          <p className="text-blue-200 mt-2">
            Loading students...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#00102e] px-5 py-8 md:py-12">
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-8">
          <div>
            <p className="text-blue-300 font-semibold tracking-[0.15em] text-sm uppercase">
              Swimingly Admin
            </p>

            <h1 className="text-3xl md:text-5xl font-bold text-white mt-2">
              Students
            </h1>

            <p className="text-gray-300 mt-3 max-w-2xl">
              View student profiles, lesson progress
              and class history.
            </p>
          </div>

          <button
            onClick={loadStudents}
            className="self-start md:self-auto border border-white/20 bg-white/10 hover:bg-white/15 text-white px-5 py-3 rounded-xl font-semibold transition"
          >
            ↻ Refresh
          </button>
        </div>

        {/* MAIN CARD */}
        <div className="bg-white rounded-[28px] overflow-hidden shadow-xl">

          <div className="p-6 md:p-8 border-b border-gray-100">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

              <div>
                <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                  Student Management
                </p>

                <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                  All Students
                </h2>

                <p className="text-gray-500 mt-2">
                  {students.length}{" "}
                  {students.length === 1
                    ? "student"
                    : "students"}{" "}
                  registered
                </p>
              </div>

              <div className="w-full md:w-80">
                <label className="text-sm font-semibold text-gray-600">
                  Search students
                </label>

                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Name, email or phone..."
                  className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                />
              </div>

            </div>
          </div>

          {/* MESSAGE */}
          {message && (
            <div className="mx-6 md:mx-8 mt-6 bg-red-50 border border-red-100 rounded-xl p-4">
              <p className="text-red-600 font-medium">
                {message}
              </p>
            </div>
          )}

          {/* STUDENTS */}
          <div className="p-6 md:p-8">

            {filteredStudents.length === 0 ? (
              <div className="text-center py-14">
                <div className="text-5xl mb-4">👤</div>

                <h3 className="text-xl font-bold text-[#00102e]">
                  {students.length === 0
                    ? "No students yet"
                    : "No students found"}
                </h3>

                <p className="text-gray-500 mt-2">
                  {students.length === 0
                    ? "Registered students will appear here."
                    : "Try a different search."}
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">

                {filteredStudents.map((student) => {
                  const completed = Math.max(
                    0,
                    student.package -
                      student.lessonsRemaining
                  );

                  const progress =
                    student.package > 0
                      ? Math.min(
                          100,
                          Math.max(
                            0,
                            (completed /
                              student.package) *
                              100
                          )
                        )
                      : 0;

                  return (
                    <button
                      key={student._id}
                      onClick={() =>
                        router.push(
                          `/admin/students/${student._id}`
                        )
                      }
                      className="text-left border border-gray-200 rounded-2xl p-6 hover:border-[#084f70] hover:shadow-md transition"
                    >

                      {/* STUDENT */}
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-xl font-bold text-[#00102e]">
                            {student.fullName}
                          </h3>

                          <p className="text-sm text-gray-500 mt-1">
                            {student.email}
                          </p>

                          <p className="text-sm text-gray-500">
                            {student.phone}
                          </p>
                        </div>

                        <span className="text-[#084f70] text-xl">
                          →
                        </span>
                      </div>

                      {/* SCHEDULE */}
                      <div className="flex flex-wrap gap-2 mt-5">

                        {student.scheduleType && (
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                              student.scheduleType ===
                              "fixed"
                                ? "bg-blue-50 text-[#084f70]"
                                : "bg-green-50 text-green-700"
                            }`}
                          >
                            {student.scheduleType ===
                            "fixed"
                              ? "FIXED"
                              : "FLEXIBLE"}
                          </span>
                        )}

                        {student.preferredLocation && (
                          <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold">
                            📍{" "}
                            {student.preferredLocation}
                          </span>
                        )}

                      </div>

                      {/* PROGRESS */}
                      <div className="mt-6">

                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold text-gray-500">
                            Package Progress
                          </p>

                          <p className="text-sm font-bold text-[#084f70]">
                            {completed}/{student.package}
                          </p>
                        </div>

                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden mt-2">
                          <div
                            className="h-full bg-[#084f70] rounded-full transition-all"
                            style={{
                              width: `${progress}%`,
                            }}
                          />
                        </div>

                        <p className="text-xs text-gray-400 mt-2">
                          {student.lessonsRemaining}{" "}
                          lessons remaining
                        </p>

                      </div>

                    </button>
                  );
                })}

              </div>
            )}

          </div>
        </div>
      </div>
    </main>
  );
}