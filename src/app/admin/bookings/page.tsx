"use client";

import { useEffect, useState } from "react";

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

interface Booking {
  _id: string;
  student?: Student;
  timeslot?: Timeslot;

  name: string;
  email: string;
  phone: string;

  date: string;
  dayOfWeek?: number;

  startTime: string;
  endTime: string;

  location: string;

  locationType?: "swimingly_pool" | "private_pool";
  locationAddress?: string;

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

  student?: Student;

  booking?: {
    _id: string;
    scheduleType: "fixed" | "flexible";
    bookingStatus:
      | "pending"
      | "confirmed"
      | "rejected"
      | "cancelled";
    location?: string;
    locationType?:
      | "swimingly_pool"
      | "private_pool";
    locationAddress?: string;
  };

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

  coachReview?: string;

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

export default function AdminBookingsPage() {
  const [bookings, setBookings] =
    useState<Booking[]>([]);

  const [occurrences, setOccurrences] =
    useState<ClassOccurrence[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [processingId, setProcessingId] =
    useState<string | null>(null);

  const [message, setMessage] =
    useState("");

  const [activeSection, setActiveSection] =
    useState<
      "requests" | "today" | "upcoming"
    >("requests");

  useEffect(() => {
    loadAdminData();
  }, []);

  // =========================================
  // LOAD ADMIN DATA
  // =========================================

  async function loadAdminData() {
    try {
      setLoading(true);
      setMessage("");

      const [
        bookingsRes,
        classesRes,
      ] = await Promise.all([
        fetch("/api/admin/bookings"),
        fetch("/api/admin/classes"),
      ]);

      const bookingsData =
        await bookingsRes.json();

      const classesData =
        await classesRes.json();

      if (!bookingsRes.ok) {
        throw new Error(
          bookingsData.error ||
            "Failed to load booking requests."
        );
      }

      if (!classesRes.ok) {
        throw new Error(
          classesData.error ||
            "Failed to load classes."
        );
      }

      setBookings(
        bookingsData.bookings || []
      );

      setOccurrences(
        classesData.occurrences || []
      );
    } catch (error: any) {
      console.error(error);

      setMessage(
        error.message ||
          "Failed to load admin data."
      );
    } finally {
      setLoading(false);
    }
  }

  // =========================================
  // APPROVE / REJECT BOOKING
  // =========================================

  async function processBooking(
    bookingId: string,
    action: "approve" | "reject"
  ) {
    try {
      setProcessingId(bookingId);
      setMessage("");

      const res = await fetch(
        `/api/admin/bookings/${bookingId}`,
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
            "Failed to process booking."
        );
      }

      setBookings((current) =>
        current.filter(
          (booking) =>
            booking._id !== bookingId
        )
      );

      setMessage(
        action === "approve"
          ? "Booking approved successfully."
          : "Booking rejected successfully."
      );

      /*
       * Approval can create ClassOccurrence
       * records, especially for fixed schedules.
       *
       * Reload classes so the admin sees
       * the newly generated occurrences.
       */

      const classesRes = await fetch(
        "/api/admin/classes"
      );

      const classesData =
        await classesRes.json();

      if (classesRes.ok) {
        setOccurrences(
          classesData.occurrences || []
        );
      }
    } catch (error: any) {
      console.error(error);

      setMessage(
        error.message ||
          "Failed to process booking."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // =========================================
  // MARK CLASS HELD / MISSED
  // =========================================

  async function markClass(
    occurrenceId: string,
    action: "held" | "missed"
  ) {
    try {
      setProcessingId(occurrenceId);
      setMessage("");

      const res = await fetch(
        `/api/admin/classes/${occurrenceId}`,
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

      /*
       * Once a class is held or missed,
       * it is no longer a scheduled occurrence.
       */

      setOccurrences((current) =>
        current.filter(
          (occurrence) =>
            occurrence._id !==
            occurrenceId
        )
      );

      setMessage(
        action === "held"
          ? "Class marked as held. One lesson has been deducted."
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

  function getTodayString() {
    const today = new Date();

    const year =
      today.getFullYear();

    const month = String(
      today.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      today.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function formatDate(date: string) {
    if (!date) return "";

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

  function formatShortDate(
    date: string
  ) {
    if (!date) return "";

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
    if (!time) return "";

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
  // CLASS GROUPING
  // =========================================

  const todayString =
    getTodayString();

  const todaysClasses =
    occurrences.filter(
      (occurrence) =>
        occurrence.date ===
        todayString
    );

  const upcomingClasses =
    occurrences.filter(
      (occurrence) =>
        occurrence.date !==
        todayString
    );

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
            Loading your dashboard...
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

        <header className="mb-8">

          <p className="text-blue-300 font-semibold tracking-[0.15em] text-sm uppercase">
            Swimingly Admin
          </p>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mt-2">

            <div>

              <h1 className="text-3xl md:text-5xl font-bold text-white">
                Admin Dashboard
              </h1>

              <p className="text-gray-300 mt-3 max-w-2xl">
                Manage booking requests,
                scheduled classes and student
                lesson progress from one place.
              </p>

            </div>

            <button
              onClick={loadAdminData}
              className="self-start md:self-auto border border-white/20 bg-white/10 hover:bg-white/15 text-white px-5 py-3 rounded-xl font-semibold transition"
            >
              ↻ Refresh
            </button>

          </div>

        </header>

        {/* ================================= */}
        {/* MESSAGE */}
        {/* ================================= */}

        {message && (
          <div className="bg-white rounded-2xl p-4 mb-6 shadow-lg">

            <p className="text-[#084f70] font-medium">
              {message}
            </p>

          </div>
        )}

        {/* ================================= */}
        {/* SUMMARY */}
        {/* ================================= */}

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">

          <button
            onClick={() =>
              setActiveSection("requests")
            }
            className={`text-left rounded-2xl p-5 md:p-6 transition ${
              activeSection === "requests"
                ? "bg-[#084f70] text-white"
                : "bg-white text-[#00102e]"
            }`}
          >

            <p
              className={`text-sm font-medium ${
                activeSection ===
                "requests"
                  ? "text-blue-100"
                  : "text-gray-500"
              }`}
            >
              Pending Requests
            </p>

            <p className="text-3xl md:text-4xl font-bold mt-2">
              {bookings.length}
            </p>

          </button>

          <button
            onClick={() =>
              setActiveSection("today")
            }
            className={`text-left rounded-2xl p-5 md:p-6 transition ${
              activeSection === "today"
                ? "bg-[#084f70] text-white"
                : "bg-white text-[#00102e]"
            }`}
          >

            <p
              className={`text-sm font-medium ${
                activeSection === "today"
                  ? "text-blue-100"
                  : "text-gray-500"
              }`}
            >
              Today's Classes
            </p>

            <p className="text-3xl md:text-4xl font-bold mt-2">
              {todaysClasses.length}
            </p>

          </button>

          <button
            onClick={() =>
              setActiveSection("upcoming")
            }
            className={`col-span-2 lg:col-span-1 text-left rounded-2xl p-5 md:p-6 transition ${
              activeSection === "upcoming"
                ? "bg-[#084f70] text-white"
                : "bg-white text-[#00102e]"
            }`}
          >

            <p
              className={`text-sm font-medium ${
                activeSection ===
                "upcoming"
                  ? "text-blue-100"
                  : "text-gray-500"
              }`}
            >
              Upcoming Classes
            </p>

            <p className="text-3xl md:text-4xl font-bold mt-2">
              {upcomingClasses.length}
            </p>

          </button>

        </div>

        {/* ================================= */}
        {/* CONTENT */}
        {/* ================================= */}

        <div className="bg-white rounded-[28px] overflow-hidden shadow-xl">

          {/* ================================= */}
          {/* REQUESTS */}
          {/* ================================= */}

          {activeSection ===
            "requests" && (
            <section>

              <div className="px-6 md:px-8 py-7 border-b border-gray-100">

                <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                  Booking Management
                </p>

                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">

                  <div>

                    <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                      Pending Requests
                    </h2>

                    <p className="text-gray-500 mt-2">
                      Review each student's
                      requested schedule before
                      approving it.
                    </p>

                  </div>

                  <span className="self-start px-4 py-2 rounded-full bg-yellow-50 text-yellow-700 text-sm font-bold">
                    {bookings.length} pending
                  </span>

                </div>

              </div>

              <div className="p-6 md:p-8">

                {bookings.length === 0 ? (
                  <div className="text-center py-14">

                    <div className="text-5xl mb-4">
                      🎉
                    </div>

                    <h3 className="text-xl font-bold text-[#00102e]">
                      No pending requests
                    </h3>

                    <p className="text-gray-500 mt-2">
                      Everything has been
                      processed.
                    </p>

                  </div>
                ) : (
                  <div className="space-y-6">

                    {bookings.map(
                      (booking) => (
                        <BookingRequestCard
                          key={booking._id}
                          booking={booking}
                          processingId={
                            processingId
                          }
                          onProcess={
                            processBooking
                          }
                          formatDate={
                            formatDate
                          }
                          formatTime={
                            formatTime
                          }
                        />
                      )
                    )}

                  </div>
                )}

              </div>

            </section>
          )}

          {/* ================================= */}
          {/* TODAY */}
          {/* ================================= */}

          {activeSection ===
            "today" && (
            <section>

              <div className="px-6 md:px-8 py-7 border-b border-gray-100">

                <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                  Class Management
                </p>

                <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                  Today's Classes
                </h2>

                <p className="text-gray-500 mt-2">
                  Confirm whether each class
                  actually held.
                </p>

              </div>

              <div className="p-6 md:p-8">

                {todaysClasses.length ===
                0 ? (
                  <EmptyState
                    icon="📅"
                    title="No classes today"
                    description="There are no scheduled classes for today."
                  />
                ) : (
                  <div className="space-y-6">

                    {todaysClasses.map(
                      (occurrence) => (
                        <ClassCard
                          key={
                            occurrence._id
                          }
                          occurrence={
                            occurrence
                          }
                          processingId={
                            processingId
                          }
                          onMarkClass={
                            markClass
                          }
                          formatDate={
                            formatDate
                          }
                          formatTime={
                            formatTime
                          }
                        />
                      )
                    )}

                  </div>
                )}

              </div>

            </section>
          )}

          {/* ================================= */}
          {/* UPCOMING */}
          {/* ================================= */}

          {activeSection ===
            "upcoming" && (
            <section>

              <div className="px-6 md:px-8 py-7 border-b border-gray-100">

                <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                  Schedule
                </p>

                <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                  Upcoming Classes
                </h2>

                <p className="text-gray-500 mt-2">
                  Approved classes waiting to
                  take place.
                </p>

              </div>

              <div className="p-6 md:p-8">

                {upcomingClasses.length ===
                0 ? (
                  <EmptyState
                    icon="🗓️"
                    title="No upcoming classes"
                    description="There are currently no future scheduled classes."
                  />
                ) : (
                  <div className="space-y-6">

                    {upcomingClasses.map(
                      (occurrence) => (
                        <ClassCard
                          key={
                            occurrence._id
                          }
                          occurrence={
                            occurrence
                          }
                          processingId={
                            processingId
                          }
                          onMarkClass={
                            markClass
                          }
                          formatDate={
                            formatDate
                          }
                          formatTime={
                            formatTime
                          }
                        />
                      )
                    )}

                  </div>
                )}

              </div>

            </section>
          )}

        </div>

      </div>

    </main>
  );
}

// =========================================
// BOOKING REQUEST CARD
// =========================================

interface BookingRequestCardProps {
  booking: Booking;

  processingId: string | null;

  onProcess: (
    bookingId: string,
    action: "approve" | "reject"
  ) => void;

  formatDate: (
    date: string
  ) => string;

  formatTime: (
    time: string
  ) => string;
}

function BookingRequestCard({
  booking,
  processingId,
  onProcess,
  formatDate,
  formatTime,
}: BookingRequestCardProps) {
  const student =
    booking.student;

  return (
    <article className="border border-gray-200 rounded-2xl overflow-hidden">

      {/* TOP */}

      <div className="p-6">

        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">

          <div>

            <div className="flex flex-wrap items-center gap-2">

              <h3 className="text-2xl font-bold text-[#00102e]">
                {student?.fullName ||
                  booking.name}
              </h3>

              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  booking.scheduleType ===
                  "fixed"
                    ? "bg-blue-50 text-[#084f70]"
                    : "bg-green-50 text-green-700"
                }`}
              >
                {booking.scheduleType ===
                "fixed"
                  ? "FIXED"
                  : "FLEXIBLE"}
              </span>

              <span className="px-3 py-1 rounded-full bg-yellow-50 text-yellow-700 text-xs font-bold">
                PENDING
              </span>

            </div>

            <p className="text-gray-500 mt-2">
              {booking.email}
            </p>

            <p className="text-gray-500">
              {booking.phone}
            </p>

          </div>

          {/* ACTIONS */}

          <div className="flex gap-3">

            <button
              disabled={
                processingId ===
                booking._id
              }
              onClick={() =>
                onProcess(
                  booking._id,
                  "reject"
                )
              }
              className="flex-1 lg:flex-none px-5 py-3 rounded-xl border border-red-200 text-red-600 font-semibold hover:bg-red-50 disabled:opacity-50 transition"
            >
              Reject
            </button>

            <button
              disabled={
                processingId ===
                booking._id
              }
              onClick={() =>
                onProcess(
                  booking._id,
                  "approve"
                )
              }
              className="flex-1 lg:flex-none px-5 py-3 rounded-xl bg-[#084f70] hover:bg-[#043e58] text-white font-semibold disabled:opacity-50 transition"
            >
              {processingId ===
              booking._id
                ? "Processing..."
                : "Approve"}
            </button>

          </div>

        </div>

      </div>

      {/* DETAILS */}

      <div className="bg-[#f8fafc] border-t border-gray-100 p-6">

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">

          <InfoItem
            label="Schedule"
            value={
              booking.scheduleType ===
              "flexible"
                ? formatDate(
                    booking.date
                  )
                : `${
                    DAYS[
                      booking.dayOfWeek ??
                        0
                    ]
                  } every week`
            }
          />

          <InfoItem
            label="Time"
            value={`${formatTime(
              booking.startTime
            )} – ${formatTime(
              booking.endTime
            )}`}
          />

          <InfoItem
            label="Location"
            value={booking.location}
            extra={
              booking.locationType ===
                "private_pool" &&
              booking.locationAddress
                ? `📍 ${booking.locationAddress}`
                : undefined
            }
          />

          <InfoItem
            label="Lessons Remaining"
            value={
              student?.lessonsRemaining ??
              "—"
            }
          />

        </div>

        {/* SCHEDULE NOTE */}

        {booking.scheduleType ===
          "fixed" && (
          <div className="mt-5 rounded-xl bg-blue-50 border border-blue-100 p-5">

            <p className="font-bold text-[#084f70]">
              🔁 Recurring Weekly Schedule
            </p>

            <p className="text-sm text-[#084f70]/80 mt-1">
              Approving this request
              approves the student's
              recurring schedule. The student
              will not need to request this
              same time every week.
            </p>

          </div>
        )}

        {booking.scheduleType ===
          "flexible" && (
          <div className="mt-5 rounded-xl bg-green-50 border border-green-100 p-5">

            <p className="font-bold text-green-700">
              🔄 Flexible One-Time Request
            </p>

            <p className="text-sm text-green-700/80 mt-1">
              This request applies only to
              the selected date. It will not
              automatically recur next week.
            </p>

          </div>
        )}

        {/* LESSON RULE */}

        <div className="mt-4 rounded-xl bg-white border border-gray-200 p-5">

          <p className="font-semibold text-[#00102e]">
            Lesson counting
          </p>

          <p className="text-sm text-gray-500 mt-1">
            Approval does{" "}
            <strong>not</strong> deduct a
            lesson. The lesson is deducted
            only after the actual class is
            confirmed as{" "}
            <strong>held</strong>.
          </p>

        </div>

      </div>

    </article>
  );
}

// =========================================
// CLASS CARD
// =========================================

interface ClassCardProps {
  occurrence: ClassOccurrence;

  processingId: string | null;

  onMarkClass: (
    id: string,
    action: "held" | "missed"
  ) => void;

  formatDate: (
    date: string
  ) => string;

  formatTime: (
    time: string
  ) => string;
}

function ClassCard({
  occurrence,
  processingId,
  onMarkClass,
  formatDate,
  formatTime,
}: ClassCardProps) {
  const student =
    occurrence.student;

  const scheduleType =
    occurrence.booking?.scheduleType;

  return (
    <article className="border border-gray-200 rounded-2xl overflow-hidden">

      {/* HEADER */}

      <div className="p-6">

        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">

          <div>

            <div className="flex flex-wrap items-center gap-2">

              <h3 className="text-2xl font-bold text-[#00102e]">
                {student?.fullName ||
                  "Unknown Student"}
              </h3>

              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  scheduleType ===
                  "fixed"
                    ? "bg-blue-50 text-[#084f70]"
                    : "bg-green-50 text-green-700"
                }`}
              >
                {scheduleType ===
                "fixed"
                  ? "FIXED"
                  : "FLEXIBLE"}
              </span>

              <span className="px-3 py-1 rounded-full bg-blue-50 text-[#084f70] text-xs font-bold">
                SCHEDULED
              </span>

            </div>

            <p className="text-gray-500 mt-2">
              {student?.email}
            </p>

            <p className="text-gray-500">
              {student?.phone}
            </p>

          </div>

          {/* CLASS ACTIONS */}

          <div className="flex flex-col sm:flex-row gap-3">

            <button
              disabled={
                processingId ===
                occurrence._id
              }
              onClick={() =>
                onMarkClass(
                  occurrence._id,
                  "missed"
                )
              }
              className="px-5 py-3 rounded-xl border border-red-200 text-red-600 font-semibold hover:bg-red-50 disabled:opacity-50 transition"
            >
              Class Missed
            </button>

            <button
              disabled={
                processingId ===
                occurrence._id
              }
              onClick={() =>
                onMarkClass(
                  occurrence._id,
                  "held"
                )
              }
              className="px-5 py-3 rounded-xl bg-[#084f70] hover:bg-[#043e58] text-white font-semibold disabled:opacity-50 transition"
            >
              {processingId ===
              occurrence._id
                ? "Updating..."
                : "Class Held"}
            </button>

          </div>

        </div>

      </div>

      {/* DETAILS */}

      <div className="bg-[#f8fafc] border-t border-gray-100 p-6">

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">

          <InfoItem
            label="Class Date"
            value={formatDate(
              occurrence.date
            )}
          />

          <InfoItem
            label="Time"
            value={`${formatTime(
              occurrence.startTime
            )} – ${formatTime(
              occurrence.endTime
            )}`}
          />

          <InfoItem
            label="Location"
            value={
              occurrence.location
            }
            extra={
              occurrence.locationType ===
                "private_pool" &&
              occurrence.locationAddress
                ? `📍 ${occurrence.locationAddress}`
                : undefined
            }
          />

          <InfoItem
            label="Lessons Remaining"
            value={
              student?.lessonsRemaining ??
              "—"
            }
          />

        </div>

        {/* PROGRESS */}

        <div className="mt-5 bg-white border border-gray-200 rounded-xl p-5">

          <div className="flex items-center justify-between">

            <div>

              <p className="text-sm font-semibold text-gray-500">
                Student Package
              </p>

              <p className="text-lg font-bold text-[#00102e] mt-1">
                {student?.lessonsRemaining ??
                  "—"}{" "}
                lessons remaining
              </p>

            </div>

            <div className="text-right">

              <p className="text-sm text-gray-400">
                Current class
              </p>

              <p className="font-semibold text-[#084f70]">
                Not counted yet
              </p>

            </div>

          </div>

          <div className="mt-4 h-2 bg-gray-100 rounded-full overflow-hidden">

            <div
              className="h-full bg-[#084f70] rounded-full"
              style={{
                width: `${getProgress(
                  student?.package,
                  student?.lessonsRemaining
                )}%`,
              }}
            />

          </div>

          <p className="text-xs text-gray-400 mt-2">
            This lesson will only be
            deducted if the class is marked
            as held.
          </p>

        </div>

      </div>

    </article>
  );
}

// =========================================
// INFO ITEM
// =========================================

interface InfoItemProps {
  label: string;
  value: string | number;
  extra?: string;
}

function InfoItem({
  label,
  value,
  extra,
}: InfoItemProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">

      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
        {label}
      </p>

      <p className="font-semibold text-[#00102e] mt-2">
        {value}
      </p>

      {extra && (
        <p className="text-sm text-gray-500 mt-2">
          {extra}
        </p>
      )}

    </div>
  );
}

// =========================================
// EMPTY STATE
// =========================================

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
}

function EmptyState({
  icon,
  title,
  description,
}: EmptyStateProps) {
  return (
    <div className="text-center py-14">

      <div className="text-5xl mb-4">
        {icon}
      </div>

      <h3 className="text-xl font-bold text-[#00102e]">
        {title}
      </h3>

      <p className="text-gray-500 mt-2">
        {description}
      </p>

    </div>
  );
}

// =========================================
// PROGRESS
// =========================================

function getProgress(
  packageSize?: number,
  lessonsRemaining?: number
) {
  if (
    !packageSize ||
    lessonsRemaining === undefined ||
    packageSize <= 0
  ) {
    return 0;
  }

  const completed =
    packageSize -
    lessonsRemaining;

  const percentage =
    (completed / packageSize) *
    100;

  return Math.max(
    0,
    Math.min(100, percentage)
  );
}