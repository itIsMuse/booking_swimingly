"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

interface Student {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  package: number;
  lessonsRemaining: number;
  scheduleType: string | null;
  preferredLocation: string;
}

interface Timeslot {
  _id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location: string;
 isAvailable: boolean;
}

const DAYS = [
  { dayOfWeek: 1, name: "Monday" },
  { dayOfWeek: 2, name: "Tuesday" },
  { dayOfWeek: 3, name: "Wednesday" },
  { dayOfWeek: 4, name: "Thursday" },
  { dayOfWeek: 5, name: "Friday" },
  { dayOfWeek: 6, name: "Saturday" },
  { dayOfWeek: 0, name: "Sunday" },
];

const LOCATIONS = [
  "Godaif Village",
  "Eko Club",
  "Private Pool",
];

function formatTime(time: string) {
  const [hourString, minute] = time.split(":");
  const hour = Number(hourString);

  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;

  return `${displayHour}:${minute} ${suffix}`;
}

function FixedScheduleContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const studentId = searchParams.get("id");

  const [student, setStudent] = useState<Student | null>(null);
  const [slots, setSlots] = useState<Timeslot[]>([]);
  const [selectedSlots, setSelectedSlots] = useState<Timeslot[]>([]);
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!studentId) {
      setMessage("Student information is missing.");
      setLoading(false);
      return;
    }

    loadData();
  }, [studentId]);

  async function loadData() {
    try {
      setLoading(true);

      const [studentRes, slotsRes] = await Promise.all([
        fetch(`/api/students/${studentId}`),
        fetch("/api/timeslots"),
      ]);

      const studentData = await studentRes.json();
      const slotsData = await slotsRes.json();

      if (!studentRes.ok) {
        throw new Error(
          studentData.message || "Failed to load student"
        );
      }

      if (!slotsRes.ok) {
        throw new Error(
          slotsData.error || "Failed to load timeslots"
        );
      }

      setStudent(studentData.student);
      setSlots(slotsData.slots || []);
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function getSlotsForDay(dayOfWeek: number) {
    return slots.filter(
      (slot) =>
        slot.dayOfWeek === dayOfWeek &&
        slot.location === location &&
        slot.isAvailable
    );
  }

  function selectSlot(slot: Timeslot) {
    const alreadySelected = selectedSlots.some(
      (selected) => selected._id === slot._id
    );

    if (alreadySelected) {
      setSelectedSlots(
        selectedSlots.filter(
          (selected) => selected._id !== slot._id
        )
      );
      setMessage("");
      return;
    }

    // Maximum 4 lessons per week
    if (selectedSlots.length >= 4) {
      setMessage(
        "You can select a maximum of 4 lessons per week."
      );
      return;
    }

    // Same location
    if (
      selectedSlots.length > 0 &&
      selectedSlots[0].location !== slot.location
    ) {
      setMessage(
        "Your fixed schedule must use the same location."
      );
      return;
    }

    setMessage("");
    setSelectedSlots([...selectedSlots, slot]);
  }

  async function saveSchedule() {
    if (!studentId) {
      setMessage("Student information is missing.");
      return;
    }

    if (!location) {
      setMessage("Please select a location.");
      return;
    }

    if (selectedSlots.length < 1) {
      setMessage(
        "Please select at least one weekly lesson."
      );
      return;
    }

    if (selectedSlots.length > 4) {
      setMessage(
        "You can select a maximum of 4 weekly lessons."
      );
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const res = await fetch(`/api/students/${studentId}/schedule`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    studentId,
    scheduleType: "fixed",
    location,
    timeslotIds: selectedSlots.map((slot) => slot._id),
  }),
});

      const responseText = await res.text();

console.log("FIXED SCHEDULE RESPONSE:", {
  status: res.status,
  statusText: res.statusText,
  body: responseText,
});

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
      "Failed to save schedule"
  );
}

      router.push(
        `/welcome?id=${studentId}&schedule=fixed`
      );
    } catch (error: any) {
      console.error(error);
      setMessage(
        error.message || "Failed to save schedule."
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
            FIXED SCHEDULE
          </p>

          <h1 className="text-4xl md:text-5xl font-bold text-white mt-3">
            Choose Your Weekly Schedule
          </h1>

          <p className="text-gray-300 mt-4 max-w-2xl mx-auto">
            Choose the days and times that work best for you.
            Your selected lessons will repeat every week.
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
              {student.lessonsRemaining} lessons remaining
            </p>
          </div>
        )}

        {/* LOCATION */}
        <div className="bg-white rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-bold text-[#00102e]">
            1. Choose your location
          </h2>

          <div className="grid md:grid-cols-3 gap-4 mt-5">
            {LOCATIONS.map((option) => (
              <button
                key={option}
                onClick={() => {
                  setLocation(option);
                  setSelectedSlots([]);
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
                  {option === "Private Pool"
                    ? "Request a custom time at your home or private pool"
                    : "Choose from available recurring slots"}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* PRIVATE POOL */}
        {location === "Private Pool" && (
          <div className="bg-white rounded-2xl p-8 text-center">
            <div className="text-4xl mb-4">🏊</div>

            <h2 className="text-2xl font-bold text-[#00102e]">
              Custom Private Pool Schedule
            </h2>

            <p className="text-gray-600 mt-3 max-w-xl mx-auto">
              Private pool lessons require a custom schedule.
              Tell us your preferred days and times and our
              admin will review your request.
            </p>

            <button
              onClick={() =>
                router.push(
                  `/schedule/custom?id=${studentId}`
                )
              }
              className="mt-6 bg-[#084f70] hover:bg-[#04344b] text-white px-8 py-4 rounded-xl font-semibold"
            >
              Request Custom Schedule →
            </button>
          </div>
        )}

        {/* RECURRING SLOTS */}
        {location &&
          location !== "Private Pool" && (
            <div className="bg-white rounded-2xl p-6">

              <h2 className="text-xl font-bold text-[#00102e]">
                2. Choose your weekly lessons
              </h2>

              <p className="text-gray-500 mt-2">
                Select at least 1 and up to 4 recurring
                weekly lessons.
              </p>

              {/* RECOMMENDATION */}
              <div className="mt-4 bg-blue-50 border border-blue-100 rounded-xl p-4">
                <p className="font-semibold text-[#084f70]">
                  💡 Recommended: 2 lessons per week
                </p>

                <p className="text-sm text-gray-600 mt-1">
                  Twice-weekly lessons are recommended for
                  better consistency and progress, but you
                  can choose a schedule that fits your
                  availability.
                </p>
              </div>

              {/* DAYS */}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">

                {DAYS.map((day) => {
                  const daySlots = getSlotsForDay(
                    day.dayOfWeek
                  );

                  return (
                    <div
                      key={day.dayOfWeek}
                      className="border rounded-xl overflow-hidden"
                    >
                      {/* DAY HEADER */}
                      <div className="bg-[#00102e] text-white p-4">
                        <p className="font-bold text-lg">
                          {day.name}
                        </p>

                        <p className="text-sm text-gray-300">
                          Weekly recurring availability
                        </p>
                      </div>

                      {/* TIMES */}
                      <div className="p-4 space-y-3">

                        {daySlots.length === 0 ? (
                          <p className="text-sm text-gray-400 text-center py-4">
                            No available slots
                          </p>
                        ) : (
                          daySlots.map((slot) => {

                            const selected =
                              selectedSlots.some(
                                (selectedSlot) =>
                                  selectedSlot._id ===
                                  slot._id
                              );

                            return (
                              <button
                                key={slot._id}
                                onClick={() =>
                                  selectSlot(slot)
                                }
                                className={`w-full p-4 rounded-lg border text-left transition ${
                                  selected
                                    ? "bg-[#084f70] border-[#084f70] text-white"
                                    : "bg-gray-50 border-gray-200 hover:border-[#084f70]"
                                }`}
                              >
                                <div className="flex justify-between items-center">

                                  <div>
                                    <p className="font-semibold">
                                      {formatTime(
                                        slot.startTime
                                      )}{" "}
                                      –{" "}
                                      {formatTime(
                                        slot.endTime
                                      )}
                                    </p>

                                    <p
                                      className={`text-xs mt-1 ${
                                        selected
                                          ? "text-blue-100"
                                          : "text-gray-500"
                                      }`}
                                    >
                                      {slot.location}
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
                          })
                        )}

                      </div>
                    </div>
                  );
                })}

              </div>

              {/* SELECTED */}
              <div className="mt-8 bg-gray-100 rounded-xl p-5">

                <div className="flex justify-between items-center">
                  <p className="font-semibold text-[#00102e]">
                    Selected weekly schedule
                  </p>

                  <span className="text-sm font-medium text-gray-500">
                    {selectedSlots.length}/4 selected
                  </span>
                </div>

                {selectedSlots.length === 0 ? (
                  <p className="text-gray-500 mt-2">
                    No lessons selected yet.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">

                    {selectedSlots
                      .slice()
                      .sort(
                        (a, b) => {
                          if (
                            a.dayOfWeek !==
                            b.dayOfWeek
                          ) {
                            return (
                              a.dayOfWeek -
                              b.dayOfWeek
                            );
                          }

                          return a.startTime.localeCompare(
                            b.startTime
                          );
                        }
                      )
                      .map((slot) => {

                        const dayName =
                          DAYS.find(
                            (day) =>
                              day.dayOfWeek ===
                              slot.dayOfWeek
                          )?.name;

                        return (
                          <div
                            key={slot._id}
                            className="flex justify-between items-center bg-white p-3 rounded-lg"
                          >
                            <div>
                              <span className="font-medium">
                                {dayName}
                              </span>

                              <span className="block text-sm text-gray-500">
                                {formatTime(
                                  slot.startTime
                                )}{" "}
                                –{" "}
                                {formatTime(
                                  slot.endTime
                                )}
                              </span>
                            </div>

                            <button
                              onClick={() =>
                                selectSlot(slot)
                              }
                              className="text-red-500 text-sm font-medium"
                            >
                              Remove
                            </button>
                          </div>
                        );
                      })}

                  </div>
                )}
              </div>

              {/* MESSAGE */}
              {message && (
                <p className="text-center text-red-500 mt-5">
                  {message}
                </p>
              )}

              {/* CONFIRM */}
              <button
                onClick={saveSchedule}
                disabled={
                  saving ||
                  selectedSlots.length < 1
                }
                className="w-full mt-6 bg-[#084f70] hover:bg-[#04344b] disabled:bg-gray-400 text-white py-4 rounded-xl font-semibold text-lg transition"
              >
                {saving
                  ? "Saving Schedule..."
                  : "Confirm Fixed Schedule →"}
              </button>

            </div>
          )}

      </div>
    </main>
  );
}

export default function FixedSchedulePage() {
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
      <FixedScheduleContent />
    </Suspense>
  );
}