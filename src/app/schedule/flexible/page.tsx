"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { format, addDays } from "date-fns";

interface Student {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  package: number;
  lessonsRemaining: number;
}

interface Timeslot {
  _id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location: string;
  isAvailable: boolean;
}

interface SelectedLesson {
  date: Date;
  slot: Timeslot;
}

const LOCATIONS = [
  "Godaif Village",
  "Eko Club",
];

function FlexibleScheduleContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const studentId = searchParams.get("id");

  const [student, setStudent] =
    useState<Student | null>(null);

  const [slots, setSlots] =
    useState<Timeslot[]>([]);

  const [location, setLocation] =
    useState("");

  const [selectedLessons, setSelectedLessons] =
    useState<SelectedLesson[]>([]);

  const [activeDate, setActiveDate] =
    useState<Date | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [message, setMessage] =
    useState("");

  // Next 14 days
  const days = Array.from(
    { length: 14 },
    (_, index) =>
      addDays(new Date(), index)
  );

  useEffect(() => {
    if (!studentId) {
      setMessage(
        "Student information is missing."
      );
      setLoading(false);
      return;
    }

    loadData();
  }, [studentId]);

  async function loadData() {
    try {
      setLoading(true);

      const [
        studentRes,
        slotsRes,
      ] = await Promise.all([
        fetch(
          `/api/students/${studentId}`
        ),
        fetch("/api/timeslots"),
      ]);

      const studentData =
        await studentRes.json();

      const slotsData =
        await slotsRes.json();

      if (!studentRes.ok) {
        throw new Error(
          studentData.message ||
            "Failed to load student"
        );
      }

      if (!slotsRes.ok) {
        throw new Error(
          slotsData.error ||
            "Failed to load timeslots"
        );
      }

      setStudent(
        studentData.student
      );

      setSlots(
        slotsData.slots || []
      );
    } catch (error: any) {
      console.error(error);

      setMessage(
        error.message ||
          "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  function getSlotsForDay(day: Date) {
    const dayOfWeek =
      day.getDay();

    return slots.filter(
      (slot) =>
        slot.dayOfWeek === dayOfWeek &&
        slot.location === location &&
        slot.isAvailable
    );
  }

  function isDateSelected(day: Date) {
    return (
      activeDate?.toDateString() ===
        day.toDateString() ||
      selectedLessons.some(
        (lesson) =>
          lesson.date.toDateString() ===
          day.toDateString()
      )
    );
  }

  function isSlotSelected(
    day: Date,
    slot: Timeslot
  ) {
    return selectedLessons.some(
      (lesson) =>
        lesson.date.toDateString() ===
          day.toDateString() &&
        lesson.slot._id === slot._id
    );
  }

  function selectDate(day: Date) {
    setActiveDate(day);
    setMessage("");
  }

  function selectSlot(slot: Timeslot) {
    if (!activeDate) {
      setMessage(
        "Please select a date first."
      );
      return;
    }

    const alreadySelected =
      isSlotSelected(
        activeDate,
        slot
      );

    // ---------------------------------
    // REMOVE SELECTED LESSON
    // ---------------------------------

    if (alreadySelected) {
      setSelectedLessons(
        selectedLessons.filter(
          (lesson) =>
            !(
              lesson.date.toDateString() ===
                activeDate.toDateString() &&
              lesson.slot._id === slot._id
            )
        )
      );

      setMessage("");
      return;
    }

    // ---------------------------------
    // ONLY ONE LESSON PER DAY
    // ---------------------------------

    const alreadySelectedThatDay =
      selectedLessons.some(
        (lesson) =>
          lesson.date.toDateString() ===
          activeDate.toDateString()
      );

    if (alreadySelectedThatDay) {
      setMessage(
        "You can select only one flexible lesson per day."
      );
      return;
    }

    // ---------------------------------
    // CANNOT EXCEED LESSONS REMAINING
    // ---------------------------------

    if (
      student &&
      selectedLessons.length >=
        student.lessonsRemaining
    ) {
      setMessage(
        `You only have ${
          student.lessonsRemaining
        } lesson${
          student.lessonsRemaining === 1
            ? ""
            : "s"
        } remaining.`
      );
      return;
    }

    // ---------------------------------
    // ADD LESSON
    // ---------------------------------

    setSelectedLessons([
      ...selectedLessons,
      {
        date: activeDate,
        slot,
      },
    ]);

    setMessage("");
  }

  function removeLesson(index: number) {
    setSelectedLessons(
      selectedLessons.filter(
        (_, lessonIndex) =>
          lessonIndex !== index
      )
    );

    setMessage("");
  }

  async function submitRequests() {
    if (!studentId) {
      setMessage(
        "Student information is missing."
      );
      return;
    }

    if (!student) {
      setMessage(
        "Student information is unavailable."
      );
      return;
    }

    if (student.lessonsRemaining <= 0) {
      setMessage(
        "You have no lessons remaining. Please purchase another package."
      );
      return;
    }

    if (!location) {
      setMessage(
        "Please select a location."
      );
      return;
    }

    if (selectedLessons.length < 1) {
      setMessage(
        "Please select at least one lesson."
      );
      return;
    }

    // ---------------------------------
    // CANNOT EXCEED LESSONS REMAINING
    // ---------------------------------

    if (
      selectedLessons.length >
      student.lessonsRemaining
    ) {
      setMessage(
        `You only have ${
          student.lessonsRemaining
        } lesson${
          student.lessonsRemaining === 1
            ? ""
            : "s"
        } remaining.`
      );
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const requests =
        selectedLessons.map(
          (lesson) => ({
            studentId,
            location,
            date: format(
              lesson.date,
              "yyyy-MM-dd"
            ),
            timeslotId:
              lesson.slot._id,
          })
        );

      const res = await fetch(
        `/api/students/${studentId}/schedule/flexible-schedule`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            studentId,
            location,
            requests,
          }),
        }
      );

      const responseText =
        await res.text();

      console.log(
        "FLEXIBLE SCHEDULE RESPONSE:",
        {
          status: res.status,
          statusText: res.statusText,
          body: responseText,
        }
      );

      let data: any = {};

      try {
        data = responseText
          ? JSON.parse(responseText)
          : {};
      } catch (parseError) {
        console.error(
          "Could not parse server response:",
          parseError
        );

        throw new Error(
          `Server returned an invalid response (${res.status}).`
        );
      }

      if (!res.ok) {
        throw new Error(
          data.error ||
            data.message ||
            "Failed to submit schedule requests"
        );
      }

      router.push(
        `/welcome?id=${studentId}&schedule=flexible`
      );
    } catch (error: any) {
      console.error(error);

      setMessage(
        error.message ||
          "Failed to submit schedule requests."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#00102e] flex items-center justify-center">
        <p className="text-white text-xl">
          Loading your schedule...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#00102e] px-5 py-12">
      <div className="max-w-6xl mx-auto">

        {/* HEADER */}

        <div className="text-center mb-12">
          <p className="text-blue-300 font-semibold tracking-wide">
            FLEXIBLE SCHEDULE
          </p>

          <h1 className="text-4xl md:text-5xl font-bold text-white mt-3">
            Choose Your Lessons
          </h1>

          <p className="text-gray-300 mt-4 max-w-2xl mx-auto">
            Choose the lessons that work best
            for your schedule. You can request
            as many lessons as you have
            remaining. Each request must be
            approved by the Swimingly team.
          </p>
        </div>

        {/* STUDENT */}

        {student && (
          <div className="bg-white rounded-2xl p-6 mb-8">
            <p className="text-sm text-gray-500">
              Student
            </p>

            <h2 className="text-2xl font-bold text-[#00102e] mt-1">
              {student.fullName}
            </h2>

            <p className="text-gray-500 mt-1">
              {student.lessonsRemaining}{" "}
              lesson
              {student.lessonsRemaining ===
              1
                ? ""
                : "s"}{" "}
              remaining
            </p>
          </div>
        )}

        {/* LOCATION */}

        <div className="bg-white rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-bold text-[#00102e]">
            1. Choose your location
          </h2>

          <div className="grid md:grid-cols-2 gap-4 mt-5">
            {LOCATIONS.map(
              (option) => (
                <button
                  key={option}
                  onClick={() => {
                    setLocation(
                      option
                    );

                    setActiveDate(
                      null
                    );

                    setSelectedLessons(
                      []
                    );

                    setMessage("");
                  }}
                  className={`p-5 rounded-xl border-2 text-left transition ${
                    location === option
                      ? "border-[#084f70] bg-[#084f70] text-white"
                      : "border-gray-200 hover:border-[#084f70]"
                  }`}
                >
                  <p className="font-bold text-lg">
                    {option}
                  </p>

                  <p
                    className={`text-sm mt-2 ${
                      location === option
                        ? "text-blue-100"
                        : "text-gray-500"
                    }`}
                  >
                    Choose from available
                    swimming times
                  </p>
                </button>
              )
            )}
          </div>
        </div>

        {location && (
          <>
            {/* DATE */}

            <div className="bg-white rounded-2xl p-6 mb-8">
              <h2 className="text-xl font-bold text-[#00102e]">
                2. Choose your dates
              </h2>

              <p className="text-gray-500 mt-2">
                Choose the days that work
                best for you. You can select
                as many lessons as you have
                remaining, with a maximum of
                one lesson per day.
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mt-6">
                {days.map((day) => {
                  const available =
                    getSlotsForDay(day)
                      .length > 0;

                  const selected =
                    isDateSelected(day);

                  return (
                    <button
                      key={day.toISOString()}
                      disabled={!available}
                      onClick={() =>
                        selectDate(day)
                      }
                      className={`p-4 rounded-xl border-2 transition ${
                        selected
                          ? "bg-[#084f70] border-[#084f70] text-white"
                          : available
                          ? "border-gray-200 hover:border-[#084f70]"
                          : "border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed"
                      }`}
                    >
                      <p className="font-semibold">
                        {format(
                          day,
                          "EEE"
                        )}
                      </p>

                      <p className="text-sm mt-1">
                        {format(
                          day,
                          "MMM d"
                        )}
                      </p>

                      {selected && (
                        <p className="text-xs mt-2 text-blue-100">
                          Selected
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TIME */}

            {activeDate && (
              <div className="bg-white rounded-2xl p-6 mb-8">
                <h2 className="text-xl font-bold text-[#00102e]">
                  3. Choose your time
                </h2>

                <p className="text-gray-500 mt-2">
                  {format(
                    activeDate,
                    "EEEE, MMMM d, yyyy"
                  )}
                </p>

                <div className="grid md:grid-cols-3 gap-4 mt-6">
                  {getSlotsForDay(
                    activeDate
                  ).map((slot) => {
                    const selected =
                      isSlotSelected(
                        activeDate,
                        slot
                      );

                    return (
                      <button
                        key={slot._id}
                        onClick={() =>
                          selectSlot(
                            slot
                          )
                        }
                        className={`p-5 rounded-xl border-2 text-left transition ${
                          selected
                            ? "bg-[#084f70] border-[#084f70] text-white"
                            : "border-gray-200 hover:border-[#084f70]"
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-bold">
                              {
                                slot.startTime
                              }{" "}
                              –{" "}
                              {
                                slot.endTime
                              }
                            </p>

                            <p
                              className={`text-sm mt-2 ${
                                selected
                                  ? "text-blue-100"
                                  : "text-gray-500"
                              }`}
                            >
                              {location}
                            </p>
                          </div>

                          {selected && (
                            <span className="text-xl">
                              ✓
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SELECTED LESSONS */}

            <div className="bg-white rounded-2xl p-6 mb-8">
              <div className="flex justify-between items-center gap-4">
                <h2 className="text-xl font-bold text-[#00102e]">
                  4. Your selected lessons
                </h2>

                <span className="text-sm font-semibold text-gray-500 whitespace-nowrap">
                  {selectedLessons.length}{" "}
                  selected
                  {" • "}
                  {student?.lessonsRemaining ??
                    0}{" "}
                  remaining
                </span>
              </div>

              {selectedLessons.length ===
              0 ? (
                <p className="text-gray-500 mt-4">
                  No lessons selected yet.
                </p>
              ) : (
                <div className="space-y-3 mt-5">
                  {selectedLessons
                    .slice()
                    .sort(
                      (a, b) =>
                        a.date.getTime() -
                        b.date.getTime()
                    )
                    .map(
                      (
                        lesson,
                        index
                      ) => (
                        <div
                          key={`${lesson.slot._id}-${lesson.date.toISOString()}`}
                          className="flex items-center justify-between bg-gray-100 rounded-xl p-4 gap-4"
                        >
                          <div>
                            <p className="font-semibold text-[#00102e]">
                              {format(
                                lesson.date,
                                "EEEE, MMMM d"
                              )}
                            </p>

                            <p className="text-sm text-gray-500 mt-1">
                              {
                                lesson
                                  .slot
                                  .startTime
                              }{" "}
                              –{" "}
                              {
                                lesson
                                  .slot
                                  .endTime
                              }
                              {" • "}
                              {location}
                            </p>
                          </div>

                          <button
                            onClick={() =>
                              removeLesson(
                                index
                              )
                            }
                            className="text-red-500 hover:text-red-700 font-semibold"
                          >
                            Remove
                          </button>
                        </div>
                      )
                    )}
                </div>
              )}
            </div>

            {/* RECOMMENDATION */}

            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 mb-8">
              <p className="font-semibold text-[#084f70]">
                💡 Recommended: 2 lessons
                per week
              </p>

              <p className="text-sm text-gray-600 mt-1">
                Twice-weekly lessons are
                recommended for consistency
                and steady progress. This is
                only a recommendation — you
                can request more or fewer
                lessons based on your
                availability and remaining
                package.
              </p>
            </div>

            {/* MESSAGE */}

            {message && (
              <p className="text-center text-red-500 mt-5 mb-5">
                {message}
              </p>
            )}

            {/* SUBMIT */}

            <button
              onClick={submitRequests}
              disabled={
                saving ||
                selectedLessons.length <
                  1
              }
              className="w-full bg-[#084f70] hover:bg-[#04344b] disabled:bg-gray-400 text-white py-4 rounded-xl font-semibold text-lg transition"
            >
              {saving
                ? "Submitting Requests..."
                : `Request ${
                    selectedLessons.length ===
                    1
                      ? "Lesson"
                      : "Lessons"
                  } →`}
            </button>
          </>
        )}
      </div>
    </main>
  );
}

export default function FlexibleSchedulePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#00102e] flex items-center justify-center">
          <p className="text-white text-xl">
            Loading...
          </p>
        </main>
      }
    >
      <FlexibleScheduleContent />
    </Suspense>
  );
}