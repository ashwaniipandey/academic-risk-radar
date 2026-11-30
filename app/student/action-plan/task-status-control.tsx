"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { updateMyTaskStatusAction } from "@/app/student/actions";

type TaskStatusValue = "PENDING" | "IN_PROGRESS" | "COMPLETED";

const STATUS_OPTIONS: { value: TaskStatusValue; label: string; activeClass: string }[] = [
  {
    value: "PENDING",
    label: "Pending",
    activeClass: "border-[#ECF59B]/60 bg-[#ECF59B]/15 text-[#ECF59B]",
  },
  {
    value: "IN_PROGRESS",
    label: "In Progress",
    activeClass: "border-[#C4E1F9]/60 bg-[#C4E1F9]/15 text-[#C4E1F9]",
  },
  {
    value: "COMPLETED",
    label: "Completed",
    activeClass: "border-emerald-500/60 bg-emerald-500/15 text-emerald-300",
  },
];

export function TaskStatusControl({
  taskId,
  initialStatus,
}: {
  taskId: string;
  initialStatus: TaskStatusValue;
}) {
  const router = useRouter();
  const [status, setStatus] = React.useState<TaskStatusValue>(initialStatus);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  async function handleSelect(nextStatus: TaskStatusValue) {
    if (nextStatus === status || saving) return;
    const prev = status;
    setStatus(nextStatus);
    setSaving(true);
    setError("");

    const res = await updateMyTaskStatusAction({ taskId, status: nextStatus });
    setSaving(false);

    if (res.ok) {
      router.refresh();
    } else {
      setStatus(prev);
      setError(res.error);
    }
  }

  return (
    <div className="space-y-1.5">
      <div
        className="inline-flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label="Update task status"
      >
        {STATUS_OPTIONS.map((opt) => {
          const active = status === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={saving}
              aria-pressed={active}
              onClick={() => handleSelect(opt.value)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-60 ${
                active
                  ? opt.activeClass
                  : "border-white/12 bg-[#0B0B10] text-white/60 hover:border-white/25 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-[11px] text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
