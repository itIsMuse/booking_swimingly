"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

// ============================================================
// TYPES
// ============================================================

interface Student {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  package: number;
  lessonsRemaining: number;
  lessonsCompleted?: number;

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

type SkillStatus =
  | "not_started"
  | "introduced"
  | "developing"
  | "achieved";

interface LearningPlanSkill {
  skillKey: string;
  skillName: string;
  status: SkillStatus;
  lastAssessedAt?: string;
  coachNote?: string;
  assessmentCount?: number;
}

interface CurriculumSkill {
  skillKey: string;
  name: string;
  description?: string;
  achievementStandard?: string;
}

interface CurriculumLevel {
  levelKey: string;
  order?: number;
  name: string;
  objective?: string;
  achievementCriteria?: string;
  skills: CurriculumSkill[];
}

interface CurriculumClassPlan {
  classNumber: number;
  title?: string;
  objective?: string;
}

interface Curriculum {
  _id: string;
  name: string;
  slug: string;
  pathway: string;
  description?: string;
  status?: string;
  activeVersion?: string | null;
  activeVersionId?: string | null;
  versions?: CurriculumVersion[];
}

interface CurriculumVersion {
  _id: string;
  versionNumber: number;
  status: string;
  title?: string;
  description?: string;
  levels?: CurriculumLevel[];
  classPlans?: CurriculumClassPlan[];
}

interface LearningPlan {
  _id: string;

  curriculum?: Curriculum;

  curriculumVersion?: CurriculumVersion;

  currentClassNumber: number;

  currentLevelKey?: string;
  currentLevelName?: string;

  currentFocus?: string;
  currentFocusSkillKey?: string;
  currentFocusSkillName?: string;

  nextGoal?: string;
  nextGoalSkillKey?: string;
  nextGoalSkillName?: string;

  skills: LearningPlanSkill[];

  coachOverride?: string;

  status: "active" | "completed" | "paused";

  lastReviewedAt?: string;

  lastReviewedBy?: {
    _id: string;
    fullName: string;
    email: string;
  };
}

interface SkillAssessment {
  _id: string;

  classOccurrence?: {
    _id: string;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
    status: string;
  };

  skillKey: string;
  skillName: string;

  drillKey?: string;
  drillName?: string;

  status: SkillStatus;

  coachObservation?: string;
  strengths?: string;
  areasToImprove?: string;

  recommendedAction?:
    | "progress"
    | "repeat"
    | "regress"
    | "maintain";

  coachRecommendation?: string;

  assessedBy?: {
    _id: string;
    fullName: string;
    email: string;
  };

  assessedAt?: string;
}

interface CoachEvaluation {
  _id: string;

  classOccurrence?: {
    _id: string;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
    status: string;
  };

  coach?: {
    _id: string;
    fullName: string;
    email: string;
  };

  overallProgress:
    | "significant_progress"
    | "good_progress"
    | "steady_progress"
    | "limited_progress"
    | "regression";

  overallSummary?: string;

  strengths?: string;

  areasToImprove?: string;

  currentFocus?: string;
  currentFocusSkillKey?: string;
  currentFocusSkillName?: string;

  nextClassFocus?: string;

  nextClassObjectives?: string;

  recommendation?:
    | "progress"
    | "repeat"
    | "regress"
    | "maintain";

  recommendationNotes?: string;

  studentVisible: boolean;

  evaluatedAt?: string;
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

  coachReview?: string;

  coachNotes?: string;

  nextClassFocus?: string;

  nextClassObjectives?: string;

  suggestedDrills?: string[];
}

// ============================================================
// CONSTANTS
// ============================================================

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// ============================================================
// PAGE
// ============================================================

export default function StudentDetailPage() {
  const params = useParams();
  const router = useRouter();

  const studentId = params.id as string;

  // ==========================================================
  // MAIN DATA
  // ==========================================================

  const [student, setStudent] =
    useState<Student | null>(null);

  const [learningPlanData, setLearningPlanData] =
    useState<LearningPlan | null>(null);

  const [assessments, setAssessments] =
    useState<SkillAssessment[]>([]);

  const [evaluations, setEvaluations] =
    useState<CoachEvaluation[]>([]);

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

  // ==========================================================
  // CURRICULUM DATA FOR CREATE/EDIT
  // ==========================================================

  const [curricula, setCurricula] =
    useState<Curriculum[]>([]);

  const [loadingCurricula, setLoadingCurricula] =
    useState(false);

  // ==========================================================
  // LEARNING PLAN EDITOR STATE
  // ==========================================================

  const [editingLearningPlan, setEditingLearningPlan] =
    useState(false);

  const [savingLearningPlan, setSavingLearningPlan] =
    useState(false);

  const [editCurriculumId, setEditCurriculumId] =
    useState("");

  const [editCurriculumVersionId, setEditCurriculumVersionId] =
    useState("");

  const [editCurrentClassNumber, setEditCurrentClassNumber] =
    useState(1);

  const [editCurrentFocus, setEditCurrentFocus] =
    useState("");

  const [editCurrentFocusSkillKey, setEditCurrentFocusSkillKey] =
    useState("");

  const [editNextGoal, setEditNextGoal] =
    useState("");

  const [editNextGoalSkillKey, setEditNextGoalSkillKey] =
    useState("");

  const [editCoachOverride, setEditCoachOverride] =
    useState("");

  const [editPlanStatus, setEditPlanStatus] =
    useState<
      "active" | "completed" | "paused"
    >("active");

  // ==========================================================
  // REVIEW STATE
  // ==========================================================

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

  // ==========================================================
  // LOAD STUDENT
  // ==========================================================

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
        data.latestCompletedClass || null
      );

      setLearningPlanData(
        data.learningPlan || null
      );

      setAssessments(
        data.assessments || []
      );

      setEvaluations(
        data.evaluations || []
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

  // ==========================================================
  // LOAD CURRICULA
  // ==========================================================

  async function loadCurricula() {
    try {
      setLoadingCurricula(true);

      const res = await fetch(
        "/api/admin/curriculums",
        {
          cache: "no-store",
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            "Failed to load curricula."
        );
      }

      setCurricula(
        data.curricula || []
      );
    } catch (error: any) {
      console.error(error);

      setMessage(
        error.message ||
          "Failed to load curricula."
      );
    } finally {
      setLoadingCurricula(false);
    }
  }

  // ==========================================================
  // SELECTED CURRICULUM
  // ==========================================================

  const selectedCurriculum =
    useMemo(() => {
      return curricula.find(
        (curriculum) =>
          curriculum._id ===
          editCurriculumId
      );
    }, [
      curricula,
      editCurriculumId,
    ]);

  // ==========================================================
  // SELECTED CURRICULUM VERSION
  // ==========================================================

  const selectedCurriculumVersion =
    useMemo(() => {
      if (!selectedCurriculum) {
        return undefined;
      }

      return selectedCurriculum.versions?.find(
        (version) =>
          version._id ===
          editCurriculumVersionId
      );
    }, [
      selectedCurriculum,
      editCurriculumVersionId,
    ]);

  // ==========================================================
  // CURRENT CURRICULUM LEVELS
  // ==========================================================

  const curriculumLevels =
    selectedCurriculumVersion?.levels ||
    learningPlanData?.curriculumVersion?.levels ||
    [];

  // ==========================================================
  // FLATTEN CURRICULUM SKILLS
  // ==========================================================

  const curriculumSkills =
    useMemo(() => {
      const skills: {
        skillKey: string;
        skillName: string;
        levelKey: string;
        levelName: string;
      }[] = [];

      curriculumLevels.forEach(
        (level) => {
          level.skills?.forEach(
            (skill) => {
              skills.push({
                skillKey:
                  skill.skillKey,
                skillName:
                  skill.name,
                levelKey:
                  level.levelKey,
                levelName:
                  level.name,
              });
            }
          );
        }
      );

      return skills;
    }, [curriculumLevels]);

  // ==========================================================
  // SELECTED CURRENT SKILL
  // ==========================================================

  const selectedCurrentSkill =
    curriculumSkills.find(
      (skill) =>
        skill.skillKey ===
        editCurrentFocusSkillKey
    );

  // ==========================================================
  // SELECTED NEXT SKILL
  // ==========================================================

  const selectedNextSkill =
    curriculumSkills.find(
      (skill) =>
        skill.skillKey ===
        editNextGoalSkillKey
    );

  // ==========================================================
  // OPEN LEARNING PLAN
  // ==========================================================

  async function openLearningPlan() {
    setMessage("");

    /*
     * Always load curricula when opening the editor.
     *
     * This is important for both:
     * - creating a new learning plan
     * - editing an existing learning plan
     */

    await loadCurricula();

    if (learningPlanData) {
      setEditCurriculumId(
        learningPlanData.curriculum?._id ||
          ""
      );

      setEditCurriculumVersionId(
        learningPlanData.curriculumVersion?._id ||
          ""
      );

      setEditCurrentClassNumber(
        learningPlanData.currentClassNumber ||
          1
      );

      setEditCurrentFocus(
        learningPlanData.currentFocus ||
          ""
      );

      setEditCurrentFocusSkillKey(
        learningPlanData.currentFocusSkillKey ||
          ""
      );

      setEditNextGoal(
        learningPlanData.nextGoal ||
          ""
      );

      setEditNextGoalSkillKey(
        learningPlanData.nextGoalSkillKey ||
          ""
      );

      setEditCoachOverride(
        learningPlanData.coachOverride ||
          ""
      );

      setEditPlanStatus(
        learningPlanData.status ||
          "active"
      );
    } else {
      /*
       * NEW PLAN
       *
       * Reset the editor so we do not accidentally
       * carry another student's values.
       */

      setEditCurriculumId("");

      setEditCurriculumVersionId("");

      setEditCurrentClassNumber(1);

      setEditCurrentFocus("");

      setEditCurrentFocusSkillKey("");

      setEditNextGoal("");

      setEditNextGoalSkillKey("");

      setEditCoachOverride("");

      setEditPlanStatus("active");
    }

    setEditingLearningPlan(true);
  }

  // ==========================================================
  // CLOSE LEARNING PLAN
  // ==========================================================

  function closeLearningPlan() {
    if (savingLearningPlan) return;

    setEditingLearningPlan(false);
  }

  // ==========================================================
  // HANDLE CURRICULUM CHANGE
  // ==========================================================

  function handleCurriculumChange(
    curriculumId: string
  ) {
    setEditCurriculumId(
      curriculumId
    );

    /*
     * A curriculum version belongs to a specific
     * curriculum, so changing curriculum must
     * clear the currently selected version.
     */

    setEditCurriculumVersionId("");

    /*
     * Skills also belong to the selected version.
     * Clear them until the admin chooses a version.
     */

    setEditCurrentFocusSkillKey("");

    setEditNextGoalSkillKey("");
  }

  // ==========================================================
  // HANDLE VERSION CHANGE
  // ==========================================================

  function handleVersionChange(
    versionId: string
  ) {
    setEditCurriculumVersionId(
      versionId
    );

    /*
     * Skills come from the selected version.
     * Clear old skill selections because they may
     * not exist in the newly selected version.
     */

    setEditCurrentFocusSkillKey("");

    setEditNextGoalSkillKey("");
  }

  // ==========================================================
  // SAVE LEARNING PLAN
  // ==========================================================

  async function saveLearningPlan() {
    if (!student) return;

    if (!editCurriculumId) {
      setMessage(
        "Please select a curriculum."
      );

      return;
    }

    if (!editCurriculumVersionId) {
      setMessage(
        "Please select a published curriculum version."
      );

      return;
    }

    try {
      setSavingLearningPlan(true);
      setMessage("");

      const currentSkillName =
        selectedCurrentSkill?.skillName ||
        "";

      const nextSkillName =
        selectedNextSkill?.skillName ||
        "";

      const res = await fetch(
        `/api/admin/students/${studentId}/learning-plan`,
        {
          method: "PATCH",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            curriculumId:
              editCurriculumId,

            curriculumVersionId:
              editCurriculumVersionId,

            currentClassNumber:
              editCurrentClassNumber,

            currentFocus:
              editCurrentFocus,

            currentFocusSkillKey:
              editCurrentFocusSkillKey,

            currentFocusSkillName:
              currentSkillName,

            nextGoal:
              editNextGoal,

            nextGoalSkillKey:
              editNextGoalSkillKey,

            nextGoalSkillName:
              nextSkillName,

            coachOverride:
              editCoachOverride,

            status:
              editPlanStatus,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            "Failed to save learning plan."
        );
      }

      /*
       * Reload the student.
       *
       * The PATCH response does not necessarily
       * contain populated curriculum/version
       * objects, while the student GET does.
       */

      await loadStudent();

      setEditingLearningPlan(false);

      setMessage(
        learningPlanData
          ? "Learning plan updated successfully."
          : "Learning plan created successfully."
      );
    } catch (error: any) {
      console.error(error);

      setMessage(
        error.message ||
          "Failed to save learning plan."
      );
    } finally {
      setSavingLearningPlan(false);
    }
  }

  // ==========================================================
  // FORMATTERS
  // ==========================================================

  function getSkillStatusLabel(
    status: SkillStatus
  ) {
    switch (status) {
      case "achieved":
        return "Achieved";

      case "developing":
        return "Developing";

      case "introduced":
        return "Introduced";

      default:
        return "Not Started";
    }
  }

  function getSkillStatusClass(
    status: SkillStatus
  ) {
    switch (status) {
      case "achieved":
        return "bg-green-50 text-green-700";

      case "developing":
        return "bg-yellow-50 text-yellow-700";

      case "introduced":
        return "bg-blue-50 text-[#084f70]";

      default:
        return "bg-gray-100 text-gray-500";
    }
  }

  function getProgressLabel(
    progress:
      | CoachEvaluation["overallProgress"]
      | undefined
  ) {
    switch (progress) {
      case "significant_progress":
        return "Significant Progress";

      case "good_progress":
        return "Good Progress";

      case "steady_progress":
        return "Steady Progress";

      case "limited_progress":
        return "Limited Progress";

      case "regression":
        return "Needs Attention";

      default:
        return "Not Evaluated";
    }
  }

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

  // ==========================================================
  // OPEN REVIEW
  // ==========================================================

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
      occurrence.nextClassObjectives || ""
    );

    setMessage("");
  }

  // ==========================================================
  // CLOSE REVIEW
  // ==========================================================

  function closeReview() {
    setReviewingClassId(null);

    setSkillFocus("");
    setCoachNotes("");
    setNextClassFocus("");
    setNextClassObjectives("");
  }

  // ==========================================================
  // SAVE REVIEW
  // ==========================================================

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

      setClassOccurrences(
        (current) =>
          current.map(
            (occurrence) =>
              occurrence._id ===
              occurrenceId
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

      if (
        nextClass &&
        nextClass._id ===
          occurrenceId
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

  // ==========================================================
  // LOADING
  // ==========================================================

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

  // ==========================================================
  // ERROR
  // ==========================================================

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

  // ==========================================================
  // PROGRESS
  // ==========================================================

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

  // ==========================================================
  // PAGE
  // ==========================================================

  return (
    <main className="min-h-screen bg-[#00102e] px-5 py-8 md:py-12">
      <div className="max-w-7xl mx-auto">

        {/* ================================================= */}
        {/* BACK */}
        {/* ================================================= */}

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

        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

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
        {/* PROFILE */}
        {/* ================================================= */}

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

        {/* ================================================= */}
        {/* PACKAGE */}
        {/* ================================================= */}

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

        {/* ================================================= */}
        {/* LEARNING PLAN */}
        {/* ================================================= */}

        <section className="bg-white rounded-[28px] shadow-xl mb-6 overflow-hidden">

          {/* HEADER */}

          <div className="p-6 md:p-8 border-b border-gray-100">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

              <div>
                <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                  Coaching
                </p>

                <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                  Learning Plan
                </h2>

                <p className="text-gray-500 mt-2">
                  Track this swimmer's curriculum,
                  current level, skills and next goal.
                </p>
              </div>

              <div className="flex items-center gap-3">

                {learningPlanData && (
                  <span
                    className={`px-4 py-2 rounded-full text-sm font-bold ${
                      learningPlanData.status ===
                      "active"
                        ? "bg-green-50 text-green-700"
                        : learningPlanData.status ===
                          "completed"
                        ? "bg-blue-50 text-[#084f70]"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {learningPlanData.status.toUpperCase()}
                  </span>
                )}

                {!editingLearningPlan && (
                  <button
                    onClick={openLearningPlan}
                    className="px-5 py-3 rounded-xl bg-[#084f70] text-white font-semibold hover:bg-[#043e58] transition"
                  >
                    {learningPlanData
                      ? "Edit Learning Plan"
                      : "Create Learning Plan"}
                  </button>
                )}

              </div>
            </div>
          </div>

          {/* ================================================= */}
          {/* DISPLAY MODE */}
          {/* ================================================= */}

          {!editingLearningPlan ? (

            <div className="p-6 md:p-8">

              {!learningPlanData ? (

                <div className="bg-gray-50 rounded-2xl p-8 text-center">
                  <div className="text-4xl mb-3">
                    🏊
                  </div>

                  <h3 className="text-xl font-bold text-[#00102e]">
                    No learning plan yet
                  </h3>

                  <p className="text-gray-500 mt-2 max-w-xl mx-auto">
                    Create a learning plan for this
                    swimmer to start tracking their
                    progression.
                  </p>

                  <button
                    onClick={openLearningPlan}
                    className="mt-5 px-5 py-3 rounded-xl bg-[#084f70] text-white font-semibold hover:bg-[#043e58] transition"
                  >
                    Create Learning Plan
                  </button>
                </div>

              ) : (

                <>
                  {/* CURRICULUM OVERVIEW */}

                  <div className="grid md:grid-cols-3 gap-4">

                    <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">
                      <p className="text-xs font-bold text-[#084f70] uppercase tracking-wide">
                        Curriculum
                      </p>

                      <p className="text-lg font-bold text-[#00102e] mt-2">
                        {learningPlanData.curriculum?.name ||
                          "Not assigned"}
                      </p>

                      {learningPlanData.curriculum?.pathway && (
                        <p className="text-sm text-gray-500 mt-1">
                          {
                            learningPlanData
                              .curriculum
                              .pathway
                          }
                        </p>
                      )}
                    </div>

                    <div className="bg-purple-50 border border-purple-100 rounded-2xl p-5">
                      <p className="text-xs font-bold text-purple-700 uppercase tracking-wide">
                        Current Level
                      </p>

                      <p className="text-lg font-bold text-[#00102e] mt-2">
                        {learningPlanData.currentLevelName ||
                          "Not assigned"}
                      </p>
                    </div>

                    <div className="bg-green-50 border border-green-100 rounded-2xl p-5">
                      <p className="text-xs font-bold text-green-700 uppercase tracking-wide">
                        Current Class
                      </p>

                      <p className="text-3xl font-bold text-[#00102e] mt-1">
                        {learningPlanData.currentClassNumber ||
                          1}
                      </p>

                      <p className="text-sm text-gray-500">
                        curriculum class
                      </p>
                    </div>

                  </div>

                  {/* CURRENT FOCUS / NEXT GOAL */}

                  <div className="grid md:grid-cols-2 gap-5 mt-5">

                    <div className="border border-gray-200 rounded-2xl p-5">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
                        Current Focus
                      </p>

                      <p className="text-lg font-bold text-[#00102e] mt-2">
                        {learningPlanData.currentFocus ||
                          "No current focus recorded"}
                      </p>

                      {learningPlanData.currentFocusSkillName && (
                        <p className="text-sm text-[#084f70] mt-2 font-semibold">
                          Skill:{" "}
                          {
                            learningPlanData.currentFocusSkillName
                          }
                        </p>
                      )}
                    </div>

                    <div className="border border-gray-200 rounded-2xl p-5">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
                        Next Goal
                      </p>

                      <p className="text-lg font-bold text-[#00102e] mt-2">
                        {learningPlanData.nextGoal ||
                          "No next goal recorded"}
                      </p>

                      {learningPlanData.nextGoalSkillName && (
                        <p className="text-sm text-[#084f70] mt-2 font-semibold">
                          Skill:{" "}
                          {
                            learningPlanData.nextGoalSkillName
                          }
                        </p>
                      )}
                    </div>

                  </div>

                  {/* SKILLS */}

                  <div className="mt-8">

                    <div className="flex items-center justify-between gap-4">

                      <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
                          Skill Progress
                        </p>

                        <h3 className="text-xl font-bold text-[#00102e] mt-1">
                          Swimming Skills
                        </h3>
                      </div>

                      <p className="text-sm text-gray-500">
                        {
                          learningPlanData.skills?.filter(
                            (skill) =>
                              skill.status ===
                              "achieved"
                          ).length || 0
                        }{" "}
                        achieved
                      </p>

                    </div>

                    {learningPlanData.skills?.length ? (

                      <div className="mt-4 grid md:grid-cols-2 gap-3">

                        {learningPlanData.skills.map(
                          (skill) => (
                            <div
                              key={skill.skillKey}
                              className="border border-gray-200 rounded-2xl p-4"
                            >
                              <div className="flex items-start justify-between gap-4">

                                <div>
                                  <p className="font-semibold text-[#00102e]">
                                    {skill.skillName}
                                  </p>

                                  {skill.coachNote && (
                                    <p className="text-sm text-gray-500 mt-2">
                                      {
                                        skill.coachNote
                                      }
                                    </p>
                                  )}

                                  {skill.assessmentCount !==
                                    undefined && (
                                    <p className="text-xs text-gray-400 mt-2">
                                      {
                                        skill.assessmentCount
                                      }{" "}
                                      assessment
                                      {skill.assessmentCount ===
                                      1
                                        ? ""
                                        : "s"}
                                    </p>
                                  )}
                                </div>

                                <span
                                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold ${getSkillStatusClass(
                                    skill.status
                                  )}`}
                                >
                                  {getSkillStatusLabel(
                                    skill.status
                                  )}
                                </span>

                              </div>
                            </div>
                          )
                        )}

                      </div>

                    ) : (

                      <div className="mt-4 bg-gray-50 rounded-2xl p-5 text-gray-500">
                        No skills have been added to this
                        learning plan yet.
                      </div>

                    )}

                  </div>

                  {/* COACH OVERRIDE */}

                  {learningPlanData.coachOverride && (
                    <div className="mt-6 bg-yellow-50 border border-yellow-100 rounded-2xl p-5">

                      <p className="text-xs font-bold text-yellow-700 uppercase tracking-wide">
                        Coach Override
                      </p>

                      <p className="text-gray-700 mt-2 whitespace-pre-line">
                        {
                          learningPlanData.coachOverride
                        }
                      </p>

                    </div>
                  )}

                </>

              )}

            </div>

          ) : (

            /* =================================================
               LEARNING PLAN EDITOR
               ================================================= */

            <div className="p-6 md:p-8 bg-[#f8fafc]">

              {/* ================================================= */}
              {/* CURRICULUM ASSIGNMENT */}
              {/* ================================================= */}

              <div className="mb-6">

                <div className="mb-5">
                  <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                    Curriculum Assignment
                  </p>

                  <p className="text-gray-500 text-sm mt-1">
                    {learningPlanData
                      ? "Update the student's curriculum settings and progression."
                      : "Choose the curriculum and published version that will guide this student's swimming progression."}
                  </p>
                </div>

                {loadingCurricula ? (

                  <div className="bg-white border border-gray-200 rounded-xl p-5">
                    <p className="text-gray-500">
                      Loading curricula...
                    </p>
                  </div>

                ) : (

                  <div className="grid md:grid-cols-2 gap-5">

                    {/* CURRICULUM */}

                    <div>
                      <label className="text-sm font-semibold text-gray-700">
                        Curriculum
                      </label>

                      <select
                        value={
                          editCurriculumId
                        }
                        onChange={(event) =>
                          handleCurriculumChange(
                            event.target.value
                          )
                        }
                        className="w-full mt-2 border border-gray-200 bg-white rounded-xl px-4 py-3 outline-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                      >
                        <option value="">
                          Select curriculum
                        </option>

                        {curricula.map(
                          (curriculum) => (
                            <option
                              key={
                                curriculum._id
                              }
                              value={
                                curriculum._id
                              }
                            >
                              {
                                curriculum.name
                              }
                            </option>
                          )
                        )}
                      </select>

                      {selectedCurriculum?.pathway && (
                        <p className="text-xs text-[#084f70] mt-2">
                          Pathway:{" "}
                          {
                            selectedCurriculum.pathway
                          }
                        </p>
                      )}

                      {selectedCurriculum?.description && (
                        <p className="text-xs text-gray-400 mt-2">
                          {
                            selectedCurriculum.description
                          }
                        </p>
                      )}
                    </div>

                    {/* VERSION */}

                    <div>
                      <label className="text-sm font-semibold text-gray-700">
                        Published Curriculum Version
                      </label>

                      <select
                        value={
                          editCurriculumVersionId
                        }
                        onChange={(event) =>
                          handleVersionChange(
                            event.target.value
                          )
                        }
                        disabled={
                          !editCurriculumId
                        }
                        className="w-full mt-2 border border-gray-200 bg-white rounded-xl px-4 py-3 outline-none disabled:bg-gray-100 disabled:text-gray-400 focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                      >
                        <option value="">
                          {!editCurriculumId
                            ? "Select curriculum first"
                            : "Select published version"}
                        </option>

                        {selectedCurriculum?.versions?.map(
                          (version) => (
                            <option
                              key={
                                version._id
                              }
                              value={
                                version._id
                              }
                            >
                              Version{" "}
                              {
                                version.versionNumber
                              }
                              {version.title
                                ? ` — ${version.title}`
                                : ""}
                            </option>
                          )
                        )}
                      </select>

                      {editCurriculumId &&
                        selectedCurriculum?.versions
                          ?.length === 0 && (
                          <p className="text-xs text-red-500 mt-2">
                            No published versions are
                            available for this curriculum.
                          </p>
                        )}

                      {selectedCurriculumVersion?.description && (
                        <p className="text-xs text-gray-400 mt-2">
                          {
                            selectedCurriculumVersion.description
                          }
                        </p>
                      )}
                    </div>

                  </div>

                )}

              </div>

              {/* ================================================= */}
              {/* CURRENT CLASS */}
              {/* ================================================= */}

              <div className="mb-6">

                <label className="text-sm font-semibold text-gray-700">
                  Current Curriculum Class
                </label>

                <input
                  type="number"
                  min={1}
                  value={
                    editCurrentClassNumber
                  }
                  onChange={(event) =>
                    setEditCurrentClassNumber(
                      Math.max(
                        1,
                        Number(
                          event.target.value
                        ) || 1
                      )
                    )
                  }
                  className="w-full md:w-1/2 mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                />

                {selectedCurriculumVersion?.classPlans &&
                  selectedCurriculumVersion
                    .classPlans.length > 0 && (
                    <p className="text-xs text-gray-400 mt-2">
                      This curriculum contains{" "}
                      {
                        selectedCurriculumVersion
                          .classPlans.length
                      }{" "}
                      planned classes.
                    </p>
                  )}

                <p className="text-xs text-gray-400 mt-2">
                  This is the student's current class
                  position in the curriculum, not their
                  package lesson count.
                </p>
              </div>

              {/* ================================================= */}
              {/* CURRENT FOCUS */}
              {/* ================================================= */}

              <div className="grid md:grid-cols-2 gap-5">

                <div>
                  <label className="text-sm font-semibold text-gray-700">
                    Current Focus
                  </label>

                  <textarea
                    value={
                      editCurrentFocus
                    }
                    onChange={(event) =>
                      setEditCurrentFocus(
                        event.target.value
                      )
                    }
                    rows={5}
                    placeholder="What are we currently trying to improve?"
                    className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none resize-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-700">
                    Current Focus Skill
                  </label>

                  <select
                    value={
                      editCurrentFocusSkillKey
                    }
                    onChange={(event) =>
                      setEditCurrentFocusSkillKey(
                        event.target.value
                      )
                    }
                    disabled={
                      !editCurriculumVersionId
                    }
                    className="w-full mt-2 border border-gray-200 bg-white rounded-xl px-4 py-3 outline-none disabled:bg-gray-100 disabled:text-gray-400 focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                  >
                    <option value="">
                      {!editCurriculumVersionId
                        ? "Select curriculum version first"
                        : "Select current skill"}
                    </option>

                    {curriculumLevels.map(
                      (level) => (
                        <optgroup
                          key={
                            level.levelKey
                          }
                          label={level.name}
                        >
                          {level.skills?.map(
                            (skill) => (
                              <option
                                key={
                                  skill.skillKey
                                }
                                value={
                                  skill.skillKey
                                }
                              >
                                {skill.name}
                              </option>
                            )
                          )}
                        </optgroup>
                      )
                    )}
                  </select>

                  {selectedCurrentSkill && (
                    <p className="text-xs text-[#084f70] mt-2">
                      Level:{" "}
                      {
                        selectedCurrentSkill.levelName
                      }
                    </p>
                  )}
                </div>

              </div>

              {/* ================================================= */}
              {/* NEXT GOAL */}
              {/* ================================================= */}

              <div className="grid md:grid-cols-2 gap-5 mt-5">

                <div>
                  <label className="text-sm font-semibold text-gray-700">
                    Next Goal
                  </label>

                  <textarea
                    value={
                      editNextGoal
                    }
                    onChange={(event) =>
                      setEditNextGoal(
                        event.target.value
                      )
                    }
                    rows={5}
                    placeholder="What should the student work toward next?"
                    className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none resize-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-700">
                    Next Goal Skill
                  </label>

                  <select
                    value={
                      editNextGoalSkillKey
                    }
                    onChange={(event) =>
                      setEditNextGoalSkillKey(
                        event.target.value
                      )
                    }
                    disabled={
                      !editCurriculumVersionId
                    }
                    className="w-full mt-2 border border-gray-200 bg-white rounded-xl px-4 py-3 outline-none disabled:bg-gray-100 disabled:text-gray-400 focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                  >
                    <option value="">
                      {!editCurriculumVersionId
                        ? "Select curriculum version first"
                        : "Select next goal skill"}
                    </option>

                    {curriculumLevels.map(
                      (level) => (
                        <optgroup
                          key={
                            level.levelKey
                          }
                          label={level.name}
                        >
                          {level.skills?.map(
                            (skill) => (
                              <option
                                key={
                                  skill.skillKey
                                }
                                value={
                                  skill.skillKey
                                }
                              >
                                {skill.name}
                              </option>
                            )
                          )}
                        </optgroup>
                      )
                    )}
                  </select>

                  {selectedNextSkill && (
                    <p className="text-xs text-[#084f70] mt-2">
                      Level:{" "}
                      {
                        selectedNextSkill.levelName
                      }
                    </p>
                  )}
                </div>

              </div>

              {/* ================================================= */}
              {/* COACH OVERRIDE */}
              {/* ================================================= */}

              <div className="mt-5">

                <label className="text-sm font-semibold text-gray-700">
                  Coach Override
                </label>

                <textarea
                  value={
                    editCoachOverride
                  }
                  onChange={(event) =>
                    setEditCoachOverride(
                      event.target.value
                    )
                  }
                  rows={5}
                  placeholder="Use this when the coach needs to temporarily override the curriculum progression."
                  className="w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 outline-none resize-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                />

                <p className="text-xs text-gray-400 mt-2">
                  Leave blank when the normal curriculum
                  progression should be followed.
                </p>

              </div>

              {/* ================================================= */}
              {/* STATUS */}
              {/* ================================================= */}

              <div className="mt-5">

                <label className="text-sm font-semibold text-gray-700">
                  Learning Plan Status
                </label>

                <select
                  value={
                    editPlanStatus
                  }
                  onChange={(event) =>
                    setEditPlanStatus(
                      event.target.value as
                        | "active"
                        | "completed"
                        | "paused"
                    )
                  }
                  className="w-full md:w-1/2 mt-2 border border-gray-200 bg-white rounded-xl px-4 py-3 outline-none focus:border-[#084f70] focus:ring-2 focus:ring-[#084f70]/10"
                >
                  <option value="active">
                    Active
                  </option>

                  <option value="paused">
                    Paused
                  </option>

                  <option value="completed">
                    Completed
                  </option>
                </select>

              </div>

              {/* ================================================= */}
              {/* PLAN PREVIEW */}
              {/* ================================================= */}

              {selectedCurriculumVersion && (
                <div className="mt-6 bg-white border border-gray-200 rounded-2xl p-5">

                  <p className="text-xs font-bold text-[#084f70] uppercase tracking-wide">
                    Selected Curriculum
                  </p>

                  <div className="grid md:grid-cols-3 gap-4 mt-4">

                    <div>
                      <p className="text-xs text-gray-400">
                        Curriculum
                      </p>

                      <p className="font-semibold text-[#00102e] mt-1">
                        {
                          selectedCurriculum?.name
                        }
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-400">
                        Version
                      </p>

                      <p className="font-semibold text-[#00102e] mt-1">
                        Version{" "}
                        {
                          selectedCurriculumVersion.versionNumber
                        }
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-400">
                        Available Levels
                      </p>

                      <p className="font-semibold text-[#00102e] mt-1">
                        {
                          selectedCurriculumVersion
                            .levels?.length || 0
                        }
                      </p>
                    </div>

                  </div>

                </div>
              )}

              {/* ================================================= */}
              {/* ACTIONS */}
              {/* ================================================= */}

              <div className="flex flex-col sm:flex-row justify-end gap-3 mt-6">

                <button
                  onClick={
                    closeLearningPlan
                  }
                  disabled={
                    savingLearningPlan
                  }
                  className="px-5 py-3 rounded-xl border border-gray-200 bg-white text-gray-600 font-semibold hover:bg-gray-50 transition disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  onClick={
                    saveLearningPlan
                  }
                  disabled={
                    savingLearningPlan ||
                    !editCurriculumId ||
                    !editCurriculumVersionId
                  }
                  className="px-6 py-3 rounded-xl bg-[#084f70] hover:bg-[#043e58] text-white font-semibold disabled:opacity-50 transition"
                >
                  {savingLearningPlan
                    ? "Saving..."
                    : learningPlanData
                    ? "Save Learning Plan"
                    : "Create Learning Plan"}
                </button>

              </div>

            </div>

          )}

        </section>

        {/* ================================================= */}
        {/* NEXT CLASS / LATEST REVIEW */}
        {/* ================================================= */}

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

        {/* ================================================= */}
        {/* CLASS HISTORY */}
        {/* ================================================= */}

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

            {classOccurrences.length === 0 ? (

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

        {/* ================================================= */}
        {/* BOOKING HISTORY */}
        {/* ================================================= */}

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