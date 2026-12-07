
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface Student {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  package?: number;
  lessonsCompleted?: number;
  lessonsRemaining?: number;
}

interface Booking {
  _id: string;
  scheduleType: "fixed" | "flexible";
  bookingStatus: string;
  location: string;
}

interface Coach {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
}

interface Occurrence {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  locationAddress?: string;
  status: "scheduled" | "held" | "missed" | "cancelled";
  countedAsLesson: boolean;
  classPlanSnapshot?: string | null;
  booking?: string;
}

interface LearningPlan {
  _id: string;
  currentClassNumber?: number;
  currentLevelName?: string;
  currentFocus?: string;
  currentFocusSkillKey?: string;
  currentFocusSkillName?: string;
  nextGoal?: string;
  nextGoalSkillName?: string;
  coachOverride?: string;
  status?: "active" | "completed" | "paused";
  curriculum?: { _id: string; name: string };
  curriculumVersion?: { _id: string; versionNumber?: number };
}

interface SnapshotSkill {
  skillKey: string;
  name: string;
  description?: string;
  coachingCues?: string[];
  achievementStandard?: string[];
}

interface Drill {
  skillKey: string;
  drillKey: string;
  order: number;
  name: string;
  instructions?: string;
  equipment?: {
    name: string;
    placement?: string;
    purpose?: string;
  }[];
  coachingCues?: string[];
  progressionGoal?: string;
  achievementCriteria?: string[];
  notes?: string;
}

interface ClassPlanSnapshot {
  _id: string;
  classNumber: number;
  title: string;
  objective?: string;
  revisionSkillKeys?: string[];
  newSkillKeys?: string[];
  skills?: SnapshotSkill[];
  drills?: Drill[];
  expectedOutcome?: string[];
  coachOverrides?: string;
}

type AssessmentStatus =
  | "not_started"
  | "introduced"
  | "developing"
  | "achieved";

type RecommendedAction =
  | "progress"
  | "repeat"
  | "regress"
  | "maintain";

type OverallProgress =
  | "significant_progress"
  | "good_progress"
  | "steady_progress"
  | "limited_progress"
  | "regression";

interface Assessment {
  _id?: string;
  skillKey: string;
  skillName: string;
  drillKey?: string;
  drillName?: string;
  assessmentType: "skill" | "drill";
  status: AssessmentStatus;
  coachObservation?: string;
  strengths?: string[] | string;
  areasToImprove?: string[] | string;
  recommendedAction: RecommendedAction;
  coachRecommendation?: string;
}

interface AssessmentDraft {
  skillKey: string;
  skillName: string;
  drillKey?: string;
  drillName?: string;
  assessmentType: "skill" | "drill";
  status: AssessmentStatus;
  coachObservation: string;
  strengths: string;
  areasToImprove: string;
  recommendedAction: RecommendedAction;
  coachRecommendation: string;
}

interface EvaluationDraft {
  overallProgress: OverallProgress;
  overallSummary: string;
  strengths: string;
  areasToImprove: string;
  currentFocus: string;
  currentFocusSkillKey: string;
  nextClassFocus: string;
  nextClassObjectives: string;
  recommendation: RecommendedAction;
  recommendationNotes: string;
  studentVisible: boolean;
}

interface Evaluation {
  _id: string;
  overallProgress: OverallProgress;
  overallSummary?: string;
  strengths?: string[] | string;
  areasToImprove?: string[] | string;
  currentFocus?: string;
  currentFocusSkillKey?: string;
  currentFocusSkillName?: string;
  nextClassFocus?: string;
  nextClassObjectives?: string[] | string;
  recommendation: RecommendedAction;
  recommendationNotes?: string;
  studentVisible?: boolean;
}

interface RecentClass {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  status: "scheduled" | "held" | "missed" | "cancelled";
  countedAsLesson: boolean;
  skillFocus?: string;
  coachNotes?: string;
  nextClassFocus?: string;
}

const initialEvaluation: EvaluationDraft = {
  overallProgress: "steady_progress",
  overallSummary: "",
  strengths: "",
  areasToImprove: "",
  currentFocus: "",
  currentFocusSkillKey: "",
  nextClassFocus: "",
  nextClassObjectives: "",
  recommendation: "maintain",
  recommendationNotes: "",
  studentVisible: true,
};

const emptyDraft = (
  skill: SnapshotSkill,
  type: "skill" | "drill",
  drill?: Drill
): AssessmentDraft => ({
  skillKey: skill.skillKey,
  skillName: skill.name,
  drillKey: drill?.drillKey,
  drillName: drill?.name,
  assessmentType: type,
  status: "not_started",
  coachObservation: "",
  strengths: "",
  areasToImprove: "",
  recommendedAction: "maintain",
  coachRecommendation: "",
});

function assessmentKey(
  skillKey: string,
  type: "skill" | "drill",
  drillKey?: string
) {
  return type === "skill"
    ? `skill-${skillKey}`
    : `drill-${skillKey}-${drillKey}`;
}

function toText(value?: string[] | string) {
  if (Array.isArray(value)) return value.join("\n");
  return value || "";
}

function toLines(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

const inputClass =
  "w-full mt-2 border border-gray-200 rounded-xl px-4 py-3 bg-white outline-none focus:border-[#084f70]";

const labelClass = "text-sm font-semibold text-gray-700";

export default function IndividualClassWorkspace() {
  const params = useParams();
  const router = useRouter();
  const occurrenceId = params.id as string;

  const [student, setStudent] = useState<Student | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [occurrence, setOccurrence] = useState<Occurrence | null>(null);
  const [learningPlan, setLearningPlan] = useState<LearningPlan | null>(null);
  const [classPlan, setClassPlan] = useState<ClassPlanSnapshot | null>(null);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [selectedCoach, setSelectedCoach] = useState("");
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [recentClasses, setRecentClasses] = useState<RecentClass[]>([]);

  const [assessmentDrafts, setAssessmentDrafts] = useState<
    Record<string, AssessmentDraft>
  >({});

  const [evaluationDraft, setEvaluationDraft] =
    useState<EvaluationDraft>(initialEvaluation);

  const [loading, setLoading] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [showAssessments, setShowAssessments] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (occurrenceId) loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [occurrenceId]);

  async function loadWorkspace() {
    try {
      setLoading(true);
      setError("");

      const res = await fetch(
        `/api/admin/classes/${occurrenceId}/workspace`
      );
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to load class workspace.");
      }

      setStudent(data.student || null);
      setBooking(data.booking || null);
      setOccurrence(data.occurrence || null);
      setLearningPlan(data.learningPlan || null);
      setClassPlan(data.classPlanSnapshot || null);
      setCoaches(data.coaches || []);
      setAssessments(data.assessments || []);
      setEvaluation(data.evaluation || null);
      setRecentClasses(data.recentClasses || []);

      const existingCoachId =
        data.occurrence?.coach?._id || data.occurrence?.coach || "";

      setSelectedCoach(existingCoachId);

      createAssessmentDrafts(data.assessments || []);

      if (data.evaluation) {
        const saved = data.evaluation;

        setEvaluationDraft({
          overallProgress: saved.overallProgress || "steady_progress",
          overallSummary: saved.overallSummary || "",
          strengths: toText(saved.strengths),
          areasToImprove: toText(saved.areasToImprove),
          currentFocus: saved.currentFocus || "",
          currentFocusSkillKey: saved.currentFocusSkillKey || "",
          nextClassFocus: saved.nextClassFocus || "",
          nextClassObjectives: toText(saved.nextClassObjectives),
          recommendation: saved.recommendation || "maintain",
          recommendationNotes: saved.recommendationNotes || "",
          studentVisible: saved.studentVisible ?? true,
        });
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load class workspace.");
    } finally {
      setLoading(false);
    }
  }

  function createAssessmentDrafts(items: Assessment[]) {
    const drafts: Record<string, AssessmentDraft> = {};

    items.forEach((assessment) => {
      const type = assessment.assessmentType || "drill";
      const key = assessmentKey(
        assessment.skillKey,
        type,
        assessment.drillKey
      );

      drafts[key] = {
        skillKey: assessment.skillKey,
        skillName: assessment.skillName,
        drillKey: assessment.drillKey,
        drillName: assessment.drillName,
        assessmentType: type,
        status: assessment.status,
        coachObservation: assessment.coachObservation || "",
        strengths: toText(assessment.strengths),
        areasToImprove: toText(assessment.areasToImprove),
        recommendedAction: assessment.recommendedAction || "maintain",
        coachRecommendation: assessment.coachRecommendation || "",
      };
    });

    setAssessmentDrafts(drafts);
  }

  function formatDate(date: string) {
    if (!date) return "—";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-NG", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  function formatShortDate(date: string) {
    if (!date) return "—";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-NG", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function formatTime(time: string) {
    if (!time) return "—";

    const [hour, minute] = time.split(":");
    const date = new Date();

    date.setHours(Number(hour), Number(minute));

    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  async function prepareClass() {
    try {
      setPreparing(true);
      setError("");
      setMessage("");

      const res = await fetch(
        `/api/admin/classes/${occurrenceId}/prepare`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to prepare class.");
      }

      setOccurrence(data.occurrence || occurrence);
      setClassPlan(data.snapshot || data.classPlanSnapshot || null);
      setMessage("Class plan prepared successfully.");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to prepare class.");
    } finally {
      setPreparing(false);
    }
  }

  function getSkillName(skillKey: string) {
    return (
      classPlan?.skills?.find((skill) => skill.skillKey === skillKey)?.name ||
      skillKey
    );
  }

  function getDraft(
    skill: SnapshotSkill,
    type: "skill" | "drill",
    drill?: Drill
  ) {
    const key = assessmentKey(skill.skillKey, type, drill?.drillKey);
    return assessmentDrafts[key] || emptyDraft(skill, type, drill);
  }

  function updateAssessment(
    skill: SnapshotSkill,
    type: "skill" | "drill",
    field: keyof AssessmentDraft,
    value: string,
    drill?: Drill
  ) {
    const key = assessmentKey(skill.skillKey, type, drill?.drillKey);

    setAssessmentDrafts((current) => {
      const existing = current[key] || emptyDraft(skill, type, drill);

      return {
        ...current,
        [key]: {
          ...existing,
          [field]: value,
        },
      };
    });
  }

  function updateEvaluation<K extends keyof EvaluationDraft>(
    field: K,
    value: EvaluationDraft[K]
  ) {
    setEvaluationDraft((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function buildAssessmentPayload() {
    const skills = classPlan?.skills || [];
    const drills = classPlan?.drills || [];

    return [
      ...skills.map((skill) => {
        const assessment = getDraft(skill, "skill");

        return {
          assessmentType: "skill",
          skillKey: skill.skillKey,
          status: assessment.status,
          coachObservation: assessment.coachObservation,
          strengths: toLines(assessment.strengths),
          areasToImprove: toLines(assessment.areasToImprove),
          recommendedAction: assessment.recommendedAction,
          coachRecommendation: assessment.coachRecommendation,
        };
      }),

      ...drills.map((drill) => {
        const skill = skills.find(
          (item) => item.skillKey === drill.skillKey
        );

        if (!skill) return null;

        const assessment = getDraft(skill, "drill", drill);

        return {
          assessmentType: "drill",
          skillKey: skill.skillKey,
          drillKey: drill.drillKey,
          status: assessment.status,
          coachObservation: assessment.coachObservation,
          strengths: toLines(assessment.strengths),
          areasToImprove: toLines(assessment.areasToImprove),
          recommendedAction: assessment.recommendedAction,
          coachRecommendation: assessment.coachRecommendation,
        };
      }),
    ].filter(Boolean);
  }

  async function completeClass() {
    if (!classPlan) {
      setError("Prepare the class plan before completing this class.");
      return;
    }

    if (!selectedCoach) {
      setError("Select the coach who conducted this class.");
      return;
    }

    if (!occurrence || occurrence.status !== "scheduled") {
      setError("Only scheduled classes can be completed.");
      return;
    }

    if (occurrence.countedAsLesson) {
      setError("This class has already been counted as a lesson.");
      return;
    }

    if (booking && booking.bookingStatus !== "confirmed") {
      setError("This booking must be confirmed before completing the class.");
      return;
    }

    if (!evaluationDraft.overallSummary.trim()) {
      setError("Enter an overall class summary.");
      return;
    }

    if (!evaluationDraft.currentFocus.trim()) {
      setError("Enter the student's current learning focus.");
      return;
    }

    if (!evaluationDraft.nextClassFocus.trim()) {
      setError("Enter the recommended focus for the next class.");
      return;
    }

    if (!evaluationDraft.overallProgress) {
      setError("Select the student's overall progress.");
      return;
    }

    const skills = classPlan.skills || [];

    if (skills.length === 0) {
      setError("This class plan has no skills to assess.");
      return;
    }

    const assessmentPayload = buildAssessmentPayload();

    if (
      assessmentPayload.some(
        (item: any) => item.status === "not_started"
      )
    ) {
      setError(
        "Complete the assessment status for every skill and drill before completing the class."
      );
      return;
    }

    try {
      setCompleting(true);
      setError("");
      setMessage("");

      const selectedSkill = skills.find(
        (skill) =>
          skill.skillKey === evaluationDraft.currentFocusSkillKey
      );

      const payload = {
        coachId: selectedCoach,
        assessments: assessmentPayload,
        evaluation: {
          overallProgress: evaluationDraft.overallProgress,
          overallSummary: evaluationDraft.overallSummary.trim(),
          strengths: toLines(evaluationDraft.strengths),
          areasToImprove: toLines(evaluationDraft.areasToImprove),
          currentFocus: evaluationDraft.currentFocus.trim(),
          currentFocusSkillKey:
            selectedSkill?.skillKey || undefined,
          currentFocusSkillName:
            selectedSkill?.name || undefined,
          nextClassFocus: evaluationDraft.nextClassFocus.trim(),
          nextClassObjectives: toLines(
            evaluationDraft.nextClassObjectives
          ),
          recommendation: evaluationDraft.recommendation,
          recommendationNotes:
            evaluationDraft.recommendationNotes.trim(),
          studentVisible: evaluationDraft.studentVisible,
        },
      };

      const res = await fetch(
        `/api/admin/classes/${occurrenceId}/complete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to complete class.");
      }

      setMessage(
        data.message ||
          "Class completed successfully. Student lesson balance updated."
      );

      setShowAssessments(false);

      // Reload authoritative server data after successful completion.
      await loadWorkspace();
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to complete class.");
    } finally {
      setCompleting(false);
    }
  }

  function progressLabel(progress: OverallProgress) {
    switch (progress) {
      case "significant_progress":
        return "Significant progress";
      case "good_progress":
        return "Good progress";
      case "steady_progress":
        return "Steady progress";
      case "limited_progress":
        return "Limited progress";
      case "regression":
        return "Regression";
      default:
        return progress;
    }
  }

  function AssessmentFields({
    skill,
    type,
    drill,
  }: {
    skill: SnapshotSkill;
    type: "skill" | "drill";
    drill?: Drill;
  }) {
    const assessment = getDraft(skill, type, drill);

    return (
      <div className="grid md:grid-cols-2 gap-5 mt-5">
        <div>
          <label className={labelClass}>Assessment Status</label>
          <select
            value={assessment.status}
            onChange={(event) =>
              updateAssessment(
                skill,
                type,
                "status",
                event.target.value,
                drill
              )
            }
            className={inputClass}
          >
            <option value="not_started">Not started</option>
            <option value="introduced">Introduced</option>
            <option value="developing">Developing</option>
            <option value="achieved">Achieved</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>Recommended Action</label>
          <select
            value={assessment.recommendedAction}
            onChange={(event) =>
              updateAssessment(
                skill,
                type,
                "recommendedAction",
                event.target.value,
                drill
              )
            }
            className={inputClass}
          >
            <option value="progress">Progress</option>
            <option value="repeat">Repeat</option>
            <option value="regress">Regress</option>
            <option value="maintain">Maintain</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>Coach Observation</label>
          <textarea
            value={assessment.coachObservation}
            onChange={(event) =>
              updateAssessment(
                skill,
                type,
                "coachObservation",
                event.target.value,
                drill
              )
            }
            rows={3}
            placeholder="What did you observe?"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Strengths</label>
          <textarea
            value={assessment.strengths}
            onChange={(event) =>
              updateAssessment(
                skill,
                type,
                "strengths",
                event.target.value,
                drill
              )
            }
            rows={3}
            placeholder="What did the student do well? Use a new line for each point."
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Areas To Improve</label>
          <textarea
            value={assessment.areasToImprove}
            onChange={(event) =>
              updateAssessment(
                skill,
                type,
                "areasToImprove",
                event.target.value,
                drill
              )
            }
            rows={3}
            placeholder="What needs more work? Use a new line for each point."
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Coach Recommendation</label>
          <textarea
            value={assessment.coachRecommendation}
            onChange={(event) =>
              updateAssessment(
                skill,
                type,
                "coachRecommendation",
                event.target.value,
                drill
              )
            }
            rows={3}
            placeholder="What should happen next?"
            className={inputClass}
          />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#00102e] flex items-center justify-center px-6">
        <div className="text-center">
          <div className="text-5xl mb-5">🏊</div>
          <h1 className="text-2xl font-bold text-white">
            Swimingly Coach Workspace
          </h1>
          <p className="text-blue-200 mt-2">Loading class...</p>
        </div>
      </main>
    );
  }

  if (!occurrence || !student) {
    return (
      <main className="min-h-screen bg-[#00102e] px-5 py-12">
        <div className="max-w-xl mx-auto bg-white rounded-2xl p-8 text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-[#00102e]">
            Class not found
          </h1>
          <p className="text-gray-500 mt-2">
            {error || "We couldn't load this class."}
          </p>
          <button
            onClick={() => router.push("/admin/classes")}
            className="mt-6 bg-[#084f70] text-white px-5 py-3 rounded-xl font-semibold"
          >
            Back to Coach Dashboard
          </button>
        </div>
      </main>
    );
  }

  const lessonsCompleted = student.lessonsCompleted ?? 0;
  const lessonsRemaining = student.lessonsRemaining ?? 0;
  const packageSize = student.package ?? 8;

  const progress =
    packageSize > 0
      ? Math.round((lessonsCompleted / packageSize) * 100)
      : 0;

  const skills = classPlan?.skills || [];
  const drills = classPlan?.drills || [];

  const isCompleted =
    occurrence.status === "held" || occurrence.countedAsLesson;

  const canComplete =
    occurrence.status === "scheduled" &&
    !occurrence.countedAsLesson &&
    lessonsRemaining > 0;

  return (
    <main className="min-h-screen bg-[#00102e] px-5 py-8 md:py-12">
      <div className="max-w-7xl mx-auto">
        <button
          onClick={() => router.push("/admin/classes")}
          className="text-blue-200 hover:text-white font-semibold mb-6"
        >
          ← Back to Coach Dashboard
        </button>

        <div className="mb-8">
          <p className="text-blue-300 font-semibold tracking-[0.15em] text-sm uppercase">
            Individual Class Workspace
          </p>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 mt-2">
            <div>
              <h1 className="text-3xl md:text-5xl font-bold text-white">
                {student.fullName}
              </h1>
              <p className="text-gray-300 mt-3">
                Prepare, teach and record this specific class.
              </p>
            </div>

            <button
              onClick={() =>
                router.push(`/admin/students/${student._id}`)
              }
              className="self-start border border-white/20 bg-white/10 hover:bg-white/15 text-white px-5 py-3 rounded-xl font-semibold"
            >
              Open Student Workspace
            </button>
          </div>
        </div>

        {message && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-6">
            <p className="text-green-700 font-semibold">{message}</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6">
            <p className="text-red-700 font-semibold">{error}</p>
          </div>
        )}

        {/* CLASS HEADER */}
        <section className="bg-white rounded-[28px] p-6 md:p-8 shadow-xl mb-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
            <div>
              <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                Today's Class
              </p>
              <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                {formatDate(occurrence.date)}
              </h2>

              <div className="mt-4 space-y-2 text-gray-600">
                <p>
                  🕐 {formatTime(occurrence.startTime)} –{" "}
                  {formatTime(occurrence.endTime)}
                </p>
                <p>📍 {occurrence.location}</p>
                {occurrence.locationAddress && (
                  <p className="text-sm text-gray-500">
                    {occurrence.locationAddress}
                  </p>
                )}
              </div>
            </div>

            <div className="lg:text-right">
              <span
                className={`inline-block px-4 py-2 rounded-full text-sm font-bold ${
                  occurrence.status === "held"
                    ? "bg-green-50 text-green-700"
                    : occurrence.status === "missed"
                    ? "bg-red-50 text-red-600"
                    : "bg-blue-50 text-[#084f70]"
                }`}
              >
                {occurrence.status.toUpperCase()}
              </span>

              <p className="text-sm text-gray-400 mt-4">Schedule</p>
              <p className="font-bold text-[#00102e] mt-1">
                {booking?.scheduleType === "fixed" ? "Fixed" : "Flexible"}
              </p>
            </div>
          </div>
        </section>

        {/* STUDENT SNAPSHOT */}
        <section className="bg-white rounded-[28px] p-6 md:p-8 shadow-xl mb-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">
            <div>
              <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                Student Snapshot
              </p>
              <h2 className="text-2xl font-bold text-[#00102e] mt-1">
                {student.fullName}
              </h2>
              <p className="text-gray-500 mt-2">{student.email}</p>
              <p className="text-gray-500">{student.phone}</p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="bg-blue-50 rounded-2xl p-4 text-center">
                <p className="text-xs text-gray-500">Completed</p>
                <p className="text-2xl font-bold text-[#084f70] mt-1">
                  {lessonsCompleted}
                </p>
              </div>

              <div className="bg-green-50 rounded-2xl p-4 text-center">
                <p className="text-xs text-gray-500">Remaining</p>
                <p className="text-2xl font-bold text-green-700 mt-1">
                  {lessonsRemaining}
                </p>
              </div>

              <div className="bg-gray-50 rounded-2xl p-4 text-center">
                <p className="text-xs text-gray-500">Progress</p>
                <p className="text-2xl font-bold text-[#00102e] mt-1">
                  {progress}%
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#084f70] rounded-full"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
          </div>
        </section>

        {/* LEARNING PLAN */}
        <section className="bg-white rounded-[28px] shadow-xl mb-6 overflow-hidden">
          <div className="p-6 md:p-8 border-b border-gray-100">
            <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
              Learning Plan
            </p>
            <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
              Where This Student Is Now
            </h2>
          </div>

          {learningPlan ? (
            <div className="p-6 md:p-8">
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">
                  <p className="text-xs font-bold text-[#084f70] uppercase">
                    Class
                  </p>
                  <p className="text-2xl font-bold text-[#00102e] mt-2">
                    {learningPlan.currentClassNumber ?? "—"}
                  </p>
                </div>

                <div className="bg-green-50 border border-green-100 rounded-2xl p-5">
                  <p className="text-xs font-bold text-green-700 uppercase">
                    Level
                  </p>
                  <p className="font-bold text-[#00102e] mt-2">
                    {learningPlan.currentLevelName || "Not assigned"}
                  </p>
                </div>

                <div className="border border-gray-200 rounded-2xl p-5">
                  <p className="text-xs font-bold text-gray-400 uppercase">
                    Current Focus
                  </p>
                  <p className="font-bold text-[#00102e] mt-2">
                    {learningPlan.currentFocusSkillName ||
                      learningPlan.currentFocus ||
                      "Not recorded"}
                  </p>
                </div>

                <div className="border border-gray-200 rounded-2xl p-5">
                  <p className="text-xs font-bold text-gray-400 uppercase">
                    Next Goal
                  </p>
                  <p className="font-bold text-[#084f70] mt-2">
                    {learningPlan.nextGoalSkillName ||
                      learningPlan.nextGoal ||
                      "Not assigned"}
                  </p>
                </div>
              </div>

              {learningPlan.coachOverride && (
                <div className="mt-5 bg-yellow-50 border border-yellow-200 rounded-2xl p-5">
                  <p className="text-xs font-bold text-yellow-700 uppercase">
                    Coach Override
                  </p>
                  <p className="text-gray-700 mt-2 whitespace-pre-line">
                    {learningPlan.coachOverride}
                  </p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-3">
                {learningPlan.curriculum && (
                  <span className="px-4 py-2 rounded-full bg-gray-100 text-gray-700 text-sm font-semibold">
                    Curriculum: {learningPlan.curriculum.name}
                  </span>
                )}

                {learningPlan.curriculumVersion && (
                  <span className="px-4 py-2 rounded-full bg-gray-100 text-gray-700 text-sm font-semibold">
                    Version{" "}
                    {learningPlan.curriculumVersion.versionNumber ?? "—"}
                  </span>
                )}

                {learningPlan.status && (
                  <span className="px-4 py-2 rounded-full bg-blue-50 text-[#084f70] text-sm font-semibold">
                    {learningPlan.status}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center">
              <div className="text-4xl mb-3">📋</div>
              <p className="font-bold text-[#00102e]">No learning plan yet</p>
              <p className="text-gray-500 mt-2">
                Set up the student's learning plan before preparing a
                curriculum-based class.
              </p>
              <button
                onClick={() =>
                  router.push(`/admin/students/${student._id}`)
                }
                className="mt-5 px-5 py-3 rounded-xl bg-[#084f70] text-white font-semibold"
              >
                Open Student Workspace
              </button>
            </div>
          )}
        </section>

        {/* CLASS PLAN AND TEACHING GUIDE */}
        <section className="bg-white rounded-[28px] shadow-xl mb-6 overflow-hidden">
          <div className="p-6 md:p-8 border-b border-gray-100">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                  Class Plan
                </p>
                <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                  What To Teach Today
                </h2>
                <p className="text-gray-500 mt-2">
                  The plan is generated from the student's current curriculum
                  position.
                </p>
              </div>

              {!classPlan && (
                <button
                  onClick={prepareClass}
                  disabled={preparing || !learningPlan || isCompleted}
                  className="px-6 py-3 rounded-xl bg-[#084f70] hover:bg-[#043e58] text-white font-semibold disabled:opacity-50"
                >
                  {preparing ? "Preparing..." : "Prepare Class"}
                </button>
              )}
            </div>
          </div>

          {classPlan ? (
            <div className="p-6 md:p-8">
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-[#084f70] uppercase">
                      Class {classPlan.classNumber}
                    </p>
                    <h3 className="text-2xl font-bold text-[#00102e] mt-1">
                      {classPlan.title}
                    </h3>
                  </div>

                  <span className="px-4 py-2 rounded-full bg-white text-[#084f70] text-sm font-bold">
                    Prepared
                  </span>
                </div>

                {classPlan.objective && (
                  <div className="mt-5">
                    <p className="text-xs font-bold text-gray-400 uppercase">
                      Objective
                    </p>
                    <p className="text-gray-700 mt-2 leading-relaxed">
                      {classPlan.objective}
                    </p>
                  </div>
                )}

                {!!classPlan.expectedOutcome?.length && (
                  <div className="mt-5">
                    <p className="text-xs font-bold text-gray-400 uppercase">
                      Expected Outcomes
                    </p>
                    <ul className="mt-2 space-y-2">
                      {classPlan.expectedOutcome.map((outcome, index) => (
                        <li key={index} className="flex gap-2 text-gray-700">
                          <span className="text-green-600">✓</span>
                          {outcome}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {classPlan.coachOverrides && (
                  <div className="mt-5 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                    <p className="text-xs font-bold text-yellow-700 uppercase">
                      Coach Override
                    </p>
                    <p className="text-gray-700 mt-2 whitespace-pre-line">
                      {classPlan.coachOverrides}
                    </p>
                  </div>
                )}
              </div>

              {/* SKILL TEACHING GUIDE */}
              <div className="mt-8">
                <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                  Coach Teaching Guide
                </p>
                <h3 className="text-xl font-bold text-[#00102e] mt-1">
                  Understand the Skills Before Teaching
                </h3>

                {skills.length > 0 ? (
                  <div className="mt-5 space-y-5">
                    {skills.map((skill) => (
                      <div
                        key={skill.skillKey}
                        className="border border-gray-200 rounded-2xl p-5"
                      >
                        <p className="text-xs font-bold text-[#084f70] uppercase">
                          {skill.skillKey}
                        </p>
                        <h4 className="text-xl font-bold text-[#00102e] mt-1">
                          {skill.name}
                        </h4>

                        {skill.description && (
                          <p className="text-gray-600 mt-3 leading-relaxed">
                            {skill.description}
                          </p>
                        )}

                        <div className="grid md:grid-cols-2 gap-5 mt-5">
                          {!!skill.coachingCues?.length && (
                            <div className="bg-blue-50 rounded-xl p-4">
                              <p className="text-xs font-bold text-[#084f70] uppercase">
                                What to Say
                              </p>
                              <ul className="mt-3 space-y-2">
                                {skill.coachingCues.map((cue, index) => (
                                  <li
                                    key={index}
                                    className="text-gray-700 flex gap-2"
                                  >
                                    <span>🗣️</span>
                                    {cue}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {!!skill.achievementStandard?.length && (
                            <div className="bg-green-50 rounded-xl p-4">
                              <p className="text-xs font-bold text-green-700 uppercase">
                                What to Look For
                              </p>
                              <ul className="mt-3 space-y-2">
                                {skill.achievementStandard.map(
                                  (standard, index) => (
                                    <li
                                      key={index}
                                      className="text-gray-700 flex gap-2"
                                    >
                                      <span className="text-green-600">✓</span>
                                      {standard}
                                    </li>
                                  )
                                )}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 bg-yellow-50 border border-yellow-200 rounded-2xl p-5">
                    <p className="font-semibold text-yellow-800">
                      Skill teaching guide is unavailable in this snapshot.
                    </p>
                    <p className="text-sm text-yellow-700 mt-1">
                      This may be an older class snapshot prepared before the
                      teaching guide was added.
                    </p>
                  </div>
                )}
              </div>

              {/* DRILLS */}
              <div className="mt-8">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                      Curriculum Drills
                    </p>
                    <h3 className="text-xl font-bold text-[#00102e] mt-1">
                      Session Activities
                    </h3>
                  </div>
                  <span className="text-sm text-gray-500">
                    {drills.length} drills
                  </span>
                </div>

                {drills.length === 0 ? (
                  <div className="mt-5 bg-gray-50 rounded-2xl p-6 text-center">
                    <p className="font-semibold text-[#00102e]">
                      No drills in this class plan.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    {drills.map((drill, index) => (
                      <div
                        key={`${drill.drillKey}-${index}`}
                        className="border border-gray-200 rounded-2xl overflow-hidden"
                      >
                        <div className="p-5">
                          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <span className="w-9 h-9 rounded-full bg-[#084f70] text-white flex items-center justify-center font-bold">
                                {index + 1}
                              </span>
                              <div>
                                <p className="text-xs text-gray-400 uppercase font-semibold">
                                  {getSkillName(drill.skillKey)}
                                </p>
                                <h4 className="text-lg font-bold text-[#00102e]">
                                  {drill.name}
                                </h4>
                              </div>
                            </div>

                            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-bold">
                              {drill.drillKey}
                            </span>
                          </div>

                          <div className="mt-5 grid md:grid-cols-2 gap-4">
                            {drill.instructions && (
                              <div>
                                <p className="text-xs font-bold text-gray-400 uppercase">
                                  Instructions
                                </p>
                                <p className="text-gray-600 mt-1 whitespace-pre-line">
                                  {drill.instructions}
                                </p>
                              </div>
                            )}

                            {!!drill.coachingCues?.length && (
                              <div>
                                <p className="text-xs font-bold text-gray-400 uppercase">
                                  Drill Coaching Cues
                                </p>
                                <ul className="mt-2 space-y-1">
                                  {drill.coachingCues.map((cue, i) => (
                                    <li key={i} className="text-gray-600">
                                      • {cue}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {!!drill.equipment?.length && (
                              <div>
                                <p className="text-xs font-bold text-gray-400 uppercase">
                                  Equipment
                                </p>
                                <ul className="mt-2 space-y-2">
                                  {drill.equipment.map((item, i) => (
                                    <li key={i} className="text-gray-600">
                                      <strong>{item.name}</strong>
                                      {item.placement && ` — ${item.placement}`}
                                      {item.purpose && (
                                        <p className="text-sm text-gray-500">
                                          {item.purpose}
                                        </p>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {!!drill.achievementCriteria?.length && (
                              <div>
                                <p className="text-xs font-bold text-gray-400 uppercase">
                                  Drill Achievement Criteria
                                </p>
                                <ul className="mt-2 space-y-1">
                                  {drill.achievementCriteria.map(
                                    (criterion, i) => (
                                      <li key={i} className="text-gray-600">
                                        • {criterion}
                                      </li>
                                    )
                                  )}
                                </ul>
                              </div>
                            )}
                          </div>

                          {drill.progressionGoal && (
                            <div className="mt-4 bg-green-50 rounded-xl p-4">
                              <p className="text-xs font-bold text-green-700 uppercase">
                                Progression Goal
                              </p>
                              <p className="text-gray-700 mt-1">
                                {drill.progressionGoal}
                              </p>
                            </div>
                          )}

                          {drill.notes && (
                            <p className="mt-4 text-sm text-gray-500 whitespace-pre-line">
                              {drill.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center">
              <div className="text-5xl mb-4">📝</div>
              <h3 className="text-xl font-bold text-[#00102e]">
                Class plan has not been prepared
              </h3>
              <p className="text-gray-500 mt-2 max-w-xl mx-auto">
                Prepare the class to generate the curriculum-based lesson plan
                for this student.
              </p>
            </div>
          )}
        </section>

        {/* ASSESSMENTS */}
        <section className="bg-white rounded-[28px] shadow-xl mb-6 overflow-hidden">
          <div className="p-6 md:p-8 border-b border-gray-100">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                  Student Assessment
                </p>
                <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                  Record Student Performance
                </h2>
                <p className="text-gray-500 mt-2">
                  Assess the overall skill first, then assess each drill
                  independently.
                </p>
              </div>

              {classPlan && !isCompleted && (
                <button
                  onClick={() =>
                    setShowAssessments((current) => !current)
                  }
                  className="px-5 py-3 rounded-xl bg-[#084f70] text-white font-semibold"
                >
                  {showAssessments ? "Hide Assessment" : "Open Assessment"}
                </button>
              )}
            </div>
          </div>

          {!classPlan ? (
            <div className="p-8 text-center text-gray-500">
              Prepare the class plan first.
            </div>
          ) : isCompleted ? (
            <div className="p-8 text-center">
              <p className="text-green-700 font-bold">
                This class has been completed.
              </p>
              <p className="text-gray-500 mt-2">
                Assessment records are shown in the evaluation and class
                history.
              </p>
            </div>
          ) : !showAssessments ? (
            <div className="p-8 text-center">
              <p className="text-gray-500">
                Assessments are submitted together when you complete the class.
              </p>
              {assessments.length > 0 && (
                <p className="text-green-600 font-semibold mt-2">
                  {assessments.length} previous assessment records found.
                </p>
              )}
            </div>
          ) : skills.length === 0 ? (
            <div className="p-8">
              <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-5">
                <p className="font-semibold text-yellow-800">
                  This snapshot does not contain skill records.
                </p>
                <p className="text-yellow-700 text-sm mt-2">
                  An older snapshot without skill information cannot accept
                  these assessments.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-6 md:p-8">
              <div className="mb-8 bg-blue-50 border border-blue-100 rounded-2xl p-5">
                <h3 className="font-bold text-[#00102e]">How to assess</h3>
                <p className="text-sm text-gray-600 mt-2">
                  The skill assessment represents the student's overall
                  ability in that skill. Drill assessments record performance
                  in individual activities used to develop it. They are
                  separate records and do not have to share the same status.
                </p>
              </div>

              <div className="space-y-8">
                {skills.map((skill, skillIndex) => {
                  const skillDrills = drills.filter(
                    (drill) => drill.skillKey === skill.skillKey
                  );

                  return (
                    <div
                      key={skill.skillKey}
                      className="border border-gray-200 rounded-2xl overflow-hidden"
                    >
                      <div className="bg-[#00102e] p-5 md:p-6">
                        <p className="text-xs font-bold text-blue-300 uppercase tracking-wide">
                          Skill {skillIndex + 1}
                        </p>
                        <h3 className="text-xl md:text-2xl font-bold text-white mt-1">
                          {skill.name}
                        </h3>
                        <p className="text-blue-200 text-sm mt-2">
                          Overall assessment of this skill
                        </p>
                      </div>

                      <div className="p-5 md:p-6">
                        <div className="bg-blue-50 rounded-xl p-4">
                          <p className="text-xs font-bold text-[#084f70] uppercase">
                            Overall Skill Assessment
                          </p>
                          <p className="font-bold text-[#00102e] mt-1">
                            {skill.name}
                          </p>
                          <AssessmentFields skill={skill} type="skill" />
                        </div>

                        <div className="mt-7">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold text-[#084f70] uppercase tracking-wide">
                                Individual Drill Assessments
                              </p>
                              <h4 className="text-lg font-bold text-[#00102e] mt-1">
                                How the student performed in each drill
                              </h4>
                            </div>
                            <span className="text-sm text-gray-500">
                              {skillDrills.length} drills
                            </span>
                          </div>

                          {skillDrills.length === 0 ? (
                            <p className="text-gray-500 text-sm mt-4">
                              No drills are assigned to this skill in this
                              class.
                            </p>
                          ) : (
                            <div className="space-y-5 mt-5">
                              {skillDrills.map((drill, drillIndex) => (
                                <div
                                  key={drill.drillKey}
                                  className="border border-gray-200 rounded-xl p-5"
                                >
                                  <div className="flex items-start gap-3">
                                    <span className="w-8 h-8 rounded-full bg-blue-50 text-[#084f70] flex items-center justify-center font-bold text-sm shrink-0">
                                      {drillIndex + 1}
                                    </span>
                                    <div>
                                      <p className="text-xs text-gray-400 uppercase font-semibold">
                                        Drill Assessment
                                      </p>
                                      <h5 className="text-lg font-bold text-[#00102e]">
                                        {drill.name}
                                      </h5>
                                      <p className="text-xs text-gray-400 mt-1">
                                        {drill.drillKey}
                                      </p>
                                    </div>
                                  </div>

                                  <AssessmentFields
                                    skill={skill}
                                    type="drill"
                                    drill={drill}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* OVERALL COACH EVALUATION */}
        <section className="bg-white rounded-[28px] shadow-xl mb-6 overflow-hidden">
          <div className="p-6 md:p-8 border-b border-gray-100">
            <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
              Coach Evaluation
            </p>
            <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
              Overall Class Evaluation
            </h2>
            <p className="text-gray-500 mt-2">
              Record the student's overall performance and the teaching
              direction for the next class.
            </p>
          </div>

          {isCompleted && evaluation ? (
            <div className="p-6 md:p-8">
              <div className="grid md:grid-cols-2 gap-5">
                <div className="bg-blue-50 rounded-2xl p-5">
                  <p className="text-xs font-bold text-[#084f70] uppercase">
                    Overall Progress
                  </p>
                  <p className="text-xl font-bold text-[#00102e] mt-2">
                    {progressLabel(evaluation.overallProgress)}
                  </p>
                </div>

                <div className="bg-green-50 rounded-2xl p-5">
                  <p className="text-xs font-bold text-green-700 uppercase">
                    Recommendation
                  </p>
                  <p className="text-xl font-bold text-[#00102e] mt-2 capitalize">
                    {evaluation.recommendation}
                  </p>
                </div>
              </div>

              {evaluation.overallSummary && (
                <div className="mt-5">
                  <p className="text-xs font-bold text-gray-400 uppercase">
                    Summary
                  </p>
                  <p className="text-gray-700 mt-2 whitespace-pre-line">
                    {evaluation.overallSummary}
                  </p>
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-5 mt-5">
                {evaluation.strengths && (
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase">
                      Strengths
                    </p>
                    <p className="text-gray-600 mt-2 whitespace-pre-line">
                      {toText(evaluation.strengths)}
                    </p>
                  </div>
                )}

                {evaluation.areasToImprove && (
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase">
                      Areas To Improve
                    </p>
                    <p className="text-gray-600 mt-2 whitespace-pre-line">
                      {toText(evaluation.areasToImprove)}
                    </p>
                  </div>
                )}
              </div>

              {evaluation.nextClassFocus && (
                <div className="mt-5 bg-blue-50 rounded-2xl p-5">
                  <p className="text-xs font-bold text-[#084f70] uppercase">
                    Next Class Focus
                  </p>
                  <p className="font-bold text-[#00102e] mt-2">
                    {evaluation.nextClassFocus}
                  </p>
                  {evaluation.nextClassObjectives && (
                    <p className="text-gray-600 mt-2 whitespace-pre-line">
                      {toText(evaluation.nextClassObjectives)}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : isCompleted ? (
            <div className="p-8 text-center text-gray-500">
              No overall evaluation was returned for this class.
            </div>
          ) : (
            <div className="p-6 md:p-8 space-y-6">
              <div>
                <label className={labelClass}>
                  Coach who conducted this class *
                </label>
                <select
                  value={selectedCoach}
                  onChange={(event) => setSelectedCoach(event.target.value)}
                  className={inputClass}
                  required
                >
                  <option value="">Select an active coach</option>
                  {coaches.map((coach) => (
                    <option key={coach._id} value={coach._id}>
                      {coach.fullName} — {coach.email}
                    </option>
                  ))}
                </select>
                {coaches.length === 0 && (
                  <p className="text-sm text-red-600 mt-2">
                    No active coaches were returned. Check that you have
                    coaches with active status in your database.
                  </p>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Overall Progress *</label>
                  <select
                    value={evaluationDraft.overallProgress}
                    onChange={(event) =>
                      updateEvaluation(
                        "overallProgress",
                        event.target.value as OverallProgress
                      )
                    }
                    className={inputClass}
                  >
                    <option value="significant_progress">
                      Significant progress
                    </option>
                    <option value="good_progress">Good progress</option>
                    <option value="steady_progress">Steady progress</option>
                    <option value="limited_progress">Limited progress</option>
                    <option value="regression">Regression</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Overall Recommendation *</label>
                  <select
                    value={evaluationDraft.recommendation}
                    onChange={(event) =>
                      updateEvaluation(
                        "recommendation",
                        event.target.value as RecommendedAction
                      )
                    }
                    className={inputClass}
                  >
                    <option value="progress">Progress</option>
                    <option value="repeat">Repeat</option>
                    <option value="regress">Regress</option>
                    <option value="maintain">Maintain</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>Overall Class Summary *</label>
                <textarea
                  rows={4}
                  value={evaluationDraft.overallSummary}
                  onChange={(event) =>
                    updateEvaluation("overallSummary", event.target.value)
                  }
                  placeholder="Summarize how the student performed during the class."
                  className={inputClass}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Overall Strengths</label>
                  <textarea
                    rows={4}
                    value={evaluationDraft.strengths}
                    onChange={(event) =>
                      updateEvaluation("strengths", event.target.value)
                    }
                    placeholder="Use a new line for each strength."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Areas To Improve</label>
                  <textarea
                    rows={4}
                    value={evaluationDraft.areasToImprove}
                    onChange={(event) =>
                      updateEvaluation("areasToImprove", event.target.value)
                    }
                    placeholder="Use a new line for each area."
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="border-t border-gray-100 pt-6">
                <h3 className="text-lg font-bold text-[#00102e]">
                  Learning Direction
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  These fields help maintain continuity between lessons.
                </p>
              </div>

              <div>
                <label className={labelClass}>Student's Current Focus *</label>
                <textarea
                  rows={3}
                  value={evaluationDraft.currentFocus}
                  onChange={(event) =>
                    updateEvaluation("currentFocus", event.target.value)
                  }
                  placeholder="What is the student's current learning focus?"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Link Current Focus to a Curriculum Skill
                </label>
                <select
                  value={evaluationDraft.currentFocusSkillKey}
                  onChange={(event) =>
                    updateEvaluation(
                      "currentFocusSkillKey",
                      event.target.value
                    )
                  }
                  className={inputClass}
                >
                  <option value="">No specific skill selected</option>
                  {skills.map((skill) => (
                    <option key={skill.skillKey} value={skill.skillKey}>
                      {skill.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Next Class Focus *</label>
                <textarea
                  rows={3}
                  value={evaluationDraft.nextClassFocus}
                  onChange={(event) =>
                    updateEvaluation("nextClassFocus", event.target.value)
                  }
                  placeholder="What should the next class focus on?"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Next Class Objectives</label>
                <textarea
                  rows={4}
                  value={evaluationDraft.nextClassObjectives}
                  onChange={(event) =>
                    updateEvaluation(
                      "nextClassObjectives",
                      event.target.value
                    )
                  }
                  placeholder="Use a new line for each objective."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Recommendation Notes</label>
                <textarea
                  rows={3}
                  value={evaluationDraft.recommendationNotes}
                  onChange={(event) =>
                    updateEvaluation(
                      "recommendationNotes",
                      event.target.value
                    )
                  }
                  placeholder="Explain why you recommend this next step."
                  className={inputClass}
                />
              </div>

              <label className="flex items-start gap-3 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={evaluationDraft.studentVisible}
                  onChange={(event) =>
                    updateEvaluation("studentVisible", event.target.checked)
                  }
                  className="mt-1"
                />
                <span>
                  Make this overall evaluation visible to the student.
                </span>
              </label>
            </div>
          )}
        </section>

        {/* COMPLETE CLASS */}
        {!isCompleted && (
          <section className="bg-white rounded-[28px] shadow-xl mb-6 overflow-hidden">
            <div className="p-6 md:p-8">
              <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
                Finish Class
              </p>
              <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
                Complete This Class
              </h2>
              <p className="text-gray-500 mt-3 max-w-3xl">
                Completing the class submits the skill assessments, drill
                assessments and coach evaluation together. The student's
                remaining lesson balance will decrease by one only after the
                completion is successfully recorded.
              </p>

              <div className="mt-6 bg-blue-50 border border-blue-100 rounded-2xl p-5">
                <p className="font-bold text-[#00102e]">
                  Before completing, confirm:
                </p>
                <ul className="mt-3 space-y-2 text-sm text-gray-700">
                  <li>✓ The class was actually held.</li>
                  <li>✓ The correct coach has been selected.</li>
                  <li>✓ Every skill and drill has an assessment status.</li>
                  <li>✓ The overall evaluation and next-class focus are complete.</li>
                </ul>
              </div>

              {lessonsRemaining <= 0 && (
                <p className="mt-5 text-red-600 font-semibold">
                  This student has no remaining lessons in the current package.
                  Resolve the package balance before completing this class.
                </p>
              )}

              <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-sm text-gray-500">
                  {skills.length} skills · {drills.length} drills · 1 lesson
                  deduction on successful completion
                </p>

                <button
                  onClick={completeClass}
                  disabled={
                    completing ||
                    !canComplete ||
                    !classPlan ||
                    coaches.length === 0
                  }
                  className="px-8 py-4 rounded-xl bg-green-700 hover:bg-green-800 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {completing ? "Completing Class..." : "Complete Class"}
                </button>
              </div>

              {!classPlan && (
                <p className="text-sm text-red-600 mt-3">
                  Prepare the class plan before completing the class.
                </p>
              )}
            </div>
          </section>
        )}

        {isCompleted && (
          <section className="bg-green-50 border border-green-200 rounded-[28px] p-6 md:p-8 mb-6">
            <p className="text-green-800 font-bold text-xl">
              <span className="mr-2">✓</span>
              Class successfully completed
            </p>
            <p className="text-green-700 mt-2">
              This class has already been counted. The completion action is
              disabled to prevent a second lesson deduction.
            </p>
          </section>
        )}

        {/* RECENT CLASS HISTORY */}
        <section className="bg-white rounded-[28px] shadow-xl overflow-hidden">
          <div className="p-6 md:p-8 border-b border-gray-100">
            <p className="text-sm font-semibold text-[#084f70] uppercase tracking-wide">
              Recent History
            </p>
            <h2 className="text-2xl md:text-3xl font-bold text-[#00102e] mt-1">
              Previous Classes
            </h2>
          </div>

          <div className="p-6 md:p-8">
            {recentClasses.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">
                  No previous classes recorded.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentClasses.map((recentClass) => (
                  <div
                    key={recentClass._id}
                    className="border border-gray-200 rounded-2xl p-5"
                  >
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div>
                        <p className="font-bold text-[#00102e]">
                          {formatShortDate(recentClass.date)}
                        </p>
                        <p className="text-gray-500 mt-1">
                          {formatTime(recentClass.startTime)} –{" "}
                          {formatTime(recentClass.endTime)}
                        </p>
                        <p className="text-gray-500 mt-1">
                          📍 {recentClass.location}
                        </p>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold self-start ${
                          recentClass.status === "held"
                            ? "bg-green-50 text-green-700"
                            : recentClass.status === "missed"
                            ? "bg-red-50 text-red-600"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {recentClass.status.toUpperCase()}
                      </span>
                    </div>

                    {(recentClass.skillFocus ||
                      recentClass.coachNotes ||
                      recentClass.nextClassFocus) && (
                      <div className="mt-5 pt-5 border-t border-gray-100 grid md:grid-cols-3 gap-4">
                        {recentClass.skillFocus && (
                          <div>
                            <p className="text-xs font-bold text-gray-400 uppercase">
                              Skill Focus
                            </p>
                            <p className="font-semibold text-[#00102e] mt-1">
                              {recentClass.skillFocus}
                            </p>
                          </div>
                        )}

                        {recentClass.coachNotes && (
                          <div>
                            <p className="text-xs font-bold text-gray-400 uppercase">
                              Coach Notes
                            </p>
                            <p className="text-sm text-gray-600 mt-1 whitespace-pre-line">
                              {recentClass.coachNotes}
                            </p>
                          </div>
                        )}

                        {recentClass.nextClassFocus && (
                          <div>
                            <p className="text-xs font-bold text-gray-400 uppercase">
                              Next Focus
                            </p>
                            <p className="font-semibold text-[#084f70] mt-1">
                              {recentClass.nextClassFocus}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
