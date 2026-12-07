
"use client";

import { useEffect, useState, FormEvent } from "react";

interface Coach {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  status: "active" | "inactive";
  createdAt?: string;
}

export default function CoachesPage() {
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
  });

  async function fetchCoaches() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/coaches");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Could not load coaches.");
      }

      setCoaches(data.coaches || []);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCoaches();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/coaches", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Could not register coach.");
      }

      setSuccess("Coach registered successfully!");

      setForm({
        fullName: "",
        email: "",
        phone: "",
      });

      await fetchCoaches();
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  const activeCoaches = coaches.filter(
    (coach) => coach.status === "active"
  ).length;

  const inactiveCoaches = coaches.filter(
    (coach) => coach.status === "inactive"
  ).length;

  return (
    <main className="min-h-screen bg-[#00102e] p-5 text-white md:p-10">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium uppercase tracking-widest text-cyan-400">
            Swimingly Administration
          </p>

          <h1 className="text-3xl font-bold md:text-4xl">
            Coach Management
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Register and keep track of your swimming coaches.
          </p>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-sm text-slate-400">Total Coaches</p>
            <p className="mt-2 text-3xl font-bold">{coaches.length}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-sm text-slate-400">Active Coaches</p>
            <p className="mt-2 text-3xl font-bold text-emerald-400">
              {activeCoaches}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-sm text-slate-400">Inactive Coaches</p>
            <p className="mt-2 text-3xl font-bold text-orange-400">
              {inactiveCoaches}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[380px_1fr]">

          {/* Registration Form */}
          <section className="h-fit rounded-2xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-xl font-semibold">
              Register a Coach
            </h2>

            <p className="mb-6 mt-2 text-sm text-slate-400">
              Add a new coach to the Swimingly team.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Full Name
                </label>

                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) =>
                    setForm({ ...form, fullName: e.target.value })
                  }
                  placeholder="Enter coach's full name"
                  className="w-full rounded-xl border border-white/10 bg-[#00102e] px-4 py-3 text-white outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Email Address
                </label>

                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  placeholder="coach@example.com"
                  className="w-full rounded-xl border border-white/10 bg-[#00102e] px-4 py-3 text-white outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Phone Number
                </label>

                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  placeholder="Enter phone number"
                  className="w-full rounded-xl border border-white/10 bg-[#00102e] px-4 py-3 text-white outline-none focus:border-cyan-400"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                  {success}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-[#084f70] px-5 py-3 font-semibold transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Registering..." : "Register Coach"}
              </button>
            </form>
          </section>

          {/* Coaches List */}
          <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">
                  Registered Coaches
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Your current coaching team.
                </p>
              </div>

              <button
                onClick={fetchCoaches}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10"
              >
                Refresh
              </button>
            </div>

            {loading ? (
              <p className="py-10 text-center text-slate-400">
                Loading coaches...
              </p>
            ) : coaches.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
                <p className="text-lg font-medium">
                  No coaches registered yet
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Register your first coach using the form.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {coaches.map((coach) => (
                  <div
                    key={coach._id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#00102e]/70 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <h3 className="font-semibold">
                        {coach.fullName}
                      </h3>

                      <p className="mt-1 text-sm text-slate-400">
                        {coach.email}
                      </p>

                      <p className="mt-1 text-sm text-slate-400">
                        {coach.phone}
                      </p>
                    </div>

                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
                        coach.status === "active"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-orange-500/10 text-orange-400"
                      }`}
                    >
                      {coach.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
