"use client";

import * as React from "react";
import { toggleMyActionItemAction } from "@/app/student/actions";

interface ActionItem {
  id: string;
  title: string;
  dueDate: string;
  done: boolean;
  interventionType: string;
}

export function ActionItemToggle({ item }: { item: ActionItem }) {
  const [done, setDone] = React.useState(item.done);
  const [pending, setPending] = React.useState(false);

  async function toggle() {
    setPending(true);
    const next = !done;
    setDone(next); // optimistic
    const result = await toggleMyActionItemAction(item.id, next);
    if (!result.ok) {
      setDone(!next); // revert
    }
    setPending(false);
  }

  return (
    <label className="flex items-start gap-3 cursor-pointer group">
      <input
        type="checkbox"
        checked={done}
        disabled={pending}
        onChange={toggle}
        className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-primary"
        aria-label={`Mark "${item.title}" as ${done ? "not done" : "done"}`}
      />
      <div className="flex-1 min-w-0">
        <span className={`text-sm ${done ? "line-through text-muted-foreground" : "text-foreground"}`}>
          {item.title}
        </span>
        <div className="text-xs text-muted-foreground mt-0.5">
          Due: {new Date(item.dueDate).toLocaleDateString()} · {item.interventionType.replace(/_/g, " ")}
        </div>
      </div>
    </label>
  );
}
