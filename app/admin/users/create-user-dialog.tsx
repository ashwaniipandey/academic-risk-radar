"use client";

import * as React from "react";
import {
  DialogContent as DialogPopup,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogPortal,
  DialogOverlay,
} from "@/components/ui/dialog";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, PlusCircle, X } from "lucide-react";
import { createUserAction } from "@/app/admin/users/actions";
import type { Role, DataSource } from "@prisma/client";

interface Mentor {
  id: string;
  name: string;
  department: string | null;
}

interface CreateUserDialogProps {
  mentors: Mentor[];
}

const ROLES: Role[] = ["STUDENT", "MENTOR", "HOD", "ADMIN"];
const SOURCES: DataSource[] = ["DEMO", "UCI", "LPU"];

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

export function CreateUserDialog({ mentors }: CreateUserDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [tempPassword, setTempPassword] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [role, setRole] = React.useState<Role>("STUDENT");
  const [formKey, setFormKey] = React.useState(0);

  const needsDept = ["STUDENT", "MENTOR", "HOD"].includes(role);
  const needsMentor = role === "STUDENT";

  const resetForm = React.useCallback(() => {
    setRole("STUDENT");
    setFieldErrors({});
    setError(null);
    setTempPassword(null);
    setLoading(false);
    setFormKey((k) => k + 1);
  }, []);

  const handleClose = React.useCallback(() => {
    setOpen(false);
    resetForm();
  }, [resetForm]);

  const handleOpen = React.useCallback(() => {
    resetForm();
    setOpen(true);
  }, [resetForm]);

  React.useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open, resetForm]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    const fd = new FormData(e.currentTarget);
    const result = await createUserAction({
      name: fd.get("name"),
      email: fd.get("email"),
      role,
      department: fd.get("department") || undefined,
      source: fd.get("source"),
      mentorId: fd.get("mentorId") || undefined,
    });

    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      if (result.fieldErrors) setFieldErrors(result.fieldErrors);
      return;
    }
    setTempPassword(result.data.tempPassword);
  }

  return (
    <>
      <Button size="sm" onClick={handleOpen}>
        <PlusCircle className="h-4 w-4" aria-hidden="true" />
        Create User
      </Button>

      <DialogPrimitive.Root
        open={open}
        onOpenChange={(v: boolean) => {
          setOpen(v);
          if (!v) resetForm();
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
          <DialogPrimitive.Popup className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-6 shadow-lg data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            <DialogPrimitive.Close
              className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
              aria-label="Close"
              onClick={handleClose}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogPrimitive.Close>
            <DialogPrimitive.Title className="text-base font-semibold mb-1">
              Create User
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="text-sm text-muted-foreground mb-4">
              A temporary password will be generated and shown once.
            </DialogPrimitive.Description>

            {tempPassword ? (
              <div className="space-y-3">
                <div className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                  <p className="font-medium mb-1">User created successfully.</p>
                  <p>Temporary password (copy now — shown once):</p>
                  <code className="mt-1 block font-mono text-base">{tempPassword}</code>
                </div>
                <div className="flex justify-end">
                  <Button onClick={handleClose}>Done</Button>
                </div>
              </div>
            ) : (
              <form key={formKey} onSubmit={handleSubmit} className="space-y-4">
                {error && !Object.keys(fieldErrors).length && (
                  <p role="alert" className="text-sm text-destructive">{error}</p>
                )}

                <FieldRow label="Full Name" id="cu-name" error={fieldErrors.name?.[0]}>
                  <Input id="cu-name" name="name" required placeholder="Jane Doe" />
                </FieldRow>

                <FieldRow label="Email" id="cu-email" error={fieldErrors.email?.[0]}>
                  <Input id="cu-email" name="email" type="email" required placeholder="jane@university.edu" />
                </FieldRow>

                <div className="space-y-1.5">
                  <Label htmlFor="cu-role">Role</Label>
                  <NativeSelect id="cu-role" name="role" value={role} onChange={(v) => setRole(v as Role)}>
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </NativeSelect>
                </div>

                {needsDept && (
                  <FieldRow label="Department" id="cu-dept" error={fieldErrors.department?.[0]}>
                    <Input id="cu-dept" name="department" placeholder="e.g. Computer Science" />
                  </FieldRow>
                )}

                {needsMentor && (
                  <div className="space-y-1.5">
                    <Label htmlFor="cu-mentor">
                      Mentor <span className="text-muted-foreground text-xs">(required)</span>
                    </Label>
                    {mentors.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No active mentors found.</p>
                    ) : (
                      <NativeSelect id="cu-mentor" name="mentorId">
                        <option value="">Select mentor…</option>
                        {mentors.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}{m.department ? ` (${m.department})` : ""}
                          </option>
                        ))}
                      </NativeSelect>
                    )}
                    {fieldErrors.mentorId && (
                      <p className="text-xs text-destructive">{fieldErrors.mentorId[0]}</p>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="cu-source">Source</Label>
                  <NativeSelect id="cu-source" name="source" defaultValue="DEMO">
                    {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </NativeSelect>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={handleClose} disabled={loading}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    {loading ? "Creating…" : "Create"}
                  </Button>
                </div>
              </form>
            )}
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}

function FieldRow({
  label, id, error, children,
}: {
  label: string; id: string; error?: string; children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

// Re-export unused imports to satisfy bundler tree-shaking (they are used in other dialog files)
export { DialogPopup, DialogDescription, DialogHeader, DialogTitle, DialogPortal, DialogOverlay };
