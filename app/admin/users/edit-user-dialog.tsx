"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, X } from "lucide-react";
import {
  editUserAction,
  resetPasswordAction,
  toggleUserActiveAction,
  type SubjectOption,
  type UserRow,
} from "@/app/admin/users/actions";
import type { Role } from "@prisma/client";

interface Mentor {
  id: string;
  name: string;
  department: string | null;
}

interface EditUserDialogProps {
  user: UserRow;
  mentors: Mentor[];
  subjects?: SubjectOption[];
  currentAdminId: string;
  open: boolean;
  onClose: () => void;
}

const ROLES: Role[] = ["STUDENT", "MENTOR", "TEACHER", "HOD", "ADMIN"];

function NativeSelect({
  id,
  name,
  value,
  defaultValue,
  onChange,
  children,
  disabled,
}: {
  id?: string;
  name: string;
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <select
      id={id}
      name={name}
      value={value}
      defaultValue={defaultValue}
      onChange={(e) => onChange?.(e.target.value)}
      disabled={disabled}
      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </select>
  );
}

const BACKDROP_CLS =
  "fixed inset-0 z-50 bg-black/40 backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0";
const POPUP_CLS =
  "fixed left-1/2 top-1/2 z-50 w-full -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-lg data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95";

export function EditUserDialog({
  user,
  mentors,
  subjects = [],
  currentAdminId,
  open,
  onClose,
}: EditUserDialogProps) {
  const [loading, setLoading] = React.useState(false);
  const [pendingAction, setPendingAction] = React.useState<"edit" | "reset" | "toggle" | null>(null);
  const [tempPassword, setTempPassword] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [role, setRole] = React.useState<Role>(user.role);
  const [selectedSubjectIds, setSelectedSubjectIds] = React.useState<string[]>(
    user.teacherSubjectIds ?? []
  );

  const isSelf = currentAdminId === user.id;
  const needsDept = ["STUDENT", "MENTOR", "TEACHER", "HOD"].includes(role);
  const needsMentor = role === "STUDENT";

  const resetState = React.useCallback(() => {
    setTempPassword(null);
    setError(null);
    setLoading(false);
    setPendingAction(null);
    setRole(user.role);
    setSelectedSubjectIds(user.teacherSubjectIds ?? []);
  }, [user.role, user.teacherSubjectIds]);

  const handleClose = React.useCallback(() => {
    resetState();
    onClose();
  }, [resetState, onClose]);

  React.useEffect(() => {
    if (!open) {
      resetState();
    }
  }, [open, resetState]);

  async function handleEditSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true); setError(null); setPendingAction("edit");
    const fd = new FormData(e.currentTarget);
    const result = await editUserAction({
      id: user.id,
      name: fd.get("name"),
      role,
      department: fd.get("department") || undefined,
      mentorId: fd.get("mentorId") || undefined,
      subjectIds: role === "TEACHER" ? selectedSubjectIds : undefined,
    });
    setLoading(false);
    if (!result.ok) { setError(result.error); return; }
    handleClose();
  }

  async function handleReset() {
    setLoading(true); setError(null); setPendingAction("reset");
    const result = await resetPasswordAction(user.id);
    setLoading(false);
    if (!result.ok) { setError(result.error); return; }
    setTempPassword(result.data.tempPassword);
  }

  async function handleToggleActive() {
    setLoading(true); setError(null); setPendingAction("toggle");
    const result = await toggleUserActiveAction(user.id, !user.active);
    setLoading(false);
    if (!result.ok) { setError(result.error); return; }
    handleClose();
  }

  if (tempPassword) {
    return (
      <DialogPrimitive.Root open={open} onOpenChange={(v: boolean) => { if (!v) handleClose(); }}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className={BACKDROP_CLS} />
          <DialogPrimitive.Popup className={`${POPUP_CLS} max-w-sm`}>
            <DialogPrimitive.Close
              className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
              aria-label="Close"
              onClick={handleClose}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogPrimitive.Close>
            <DialogPrimitive.Title className="text-base font-semibold mb-3">
              Password Reset
            </DialogPrimitive.Title>
            <div className="rounded-md border border-emerald-400/30 bg-emerald-500/15 p-3 text-sm text-emerald-300 mb-4">
              <p className="font-medium mb-1">Temporary password (copy now):</p>
              <code className="font-mono text-base">{tempPassword}</code>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleClose}>Done</Button>
            </div>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    );
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v: boolean) => { if (!v) handleClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className={BACKDROP_CLS} />
        <DialogPrimitive.Popup className={`${POPUP_CLS} max-w-md`}>
          <DialogPrimitive.Close
            className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
            aria-label="Close"
            onClick={handleClose}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </DialogPrimitive.Close>
          <DialogPrimitive.Title className="text-base font-semibold mb-1">
            Edit User
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="text-sm text-muted-foreground mb-4">
            {user.email}
          </DialogPrimitive.Description>

          <form onSubmit={handleEditSubmit} className="space-y-4">
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            <div className="space-y-1.5">
              <Label htmlFor="eu-name">Full Name</Label>
              <Input id="eu-name" name="name" defaultValue={user.name} required />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="eu-role">Role</Label>
              <NativeSelect id="eu-role" name="role" value={role} onChange={(v) => setRole(v as Role)} disabled={isSelf}>
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </NativeSelect>
              {isSelf && <p className="text-xs text-muted-foreground">Cannot change own role.</p>}
            </div>

            {needsDept && (
              <div className="space-y-1.5">
                <Label htmlFor="eu-dept">Department</Label>
                <Input id="eu-dept" name="department" defaultValue={user.department ?? ""} />
              </div>
            )}

            {needsMentor && (
              <div className="space-y-1.5">
                <Label htmlFor="eu-mentor">Mentor</Label>
                <NativeSelect id="eu-mentor" name="mentorId" defaultValue={user.mentor?.id ?? ""}>
                  <option value="">Select mentor…</option>
                  {mentors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}{m.department ? ` (${m.department})` : ""}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}

            {role === "TEACHER" && (
              <div className="space-y-1.5">
                <Label>Assigned Subjects</Label>
                {subjects.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No subjects imported yet.</p>
                ) : (
                  <div className="max-h-36 overflow-y-auto rounded-xl border border-white/10 bg-[#09090B] p-2 space-y-1">
                    {subjects.map((sub) => {
                      const checked = selectedSubjectIds.includes(sub.id);
                      return (
                        <label key={sub.id} className="flex items-center gap-2 text-xs py-1 px-1.5 rounded hover:bg-white/5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedSubjectIds((prev) =>
                                checked ? prev.filter((id) => id !== sub.id) : [...prev, sub.id]
                              )
                            }
                          />
                          <span className="font-mono text-[#86EFAC]">{sub.code}</span>
                          <span className="truncate">{sub.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={handleReset} disabled={loading}>
                {loading && pendingAction === "reset" && <Loader2 className="h-3 w-3 animate-spin" />}
                Reset Password
              </Button>
              <Button
                type="button"
                variant={user.active ? "destructive" : "outline"}
                size="sm"
                onClick={handleToggleActive}
                disabled={loading || isSelf}
                title={isSelf ? "Cannot deactivate yourself" : undefined}
              >
                {loading && pendingAction === "toggle" && <Loader2 className="h-3 w-3 animate-spin" />}
                {user.active ? "Deactivate" : "Reactivate"}
              </Button>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleClose} disabled={loading}>Cancel</Button>
              <Button type="submit" disabled={loading}>
                {loading && pendingAction === "edit" && <Loader2 className="h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
          </form>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
