"use client";

import * as React from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mail, Pencil } from "lucide-react";
import { EditUserDialog } from "@/app/admin/users/edit-user-dialog";
import {
  sendUserInviteAction,
  type SubjectOption,
  type UserRow,
} from "@/app/admin/users/actions";
import type { Role } from "@prisma/client";

interface Mentor {
  id: string;
  name: string;
  department: string | null;
}

interface UsersTableProps {
  users: UserRow[];
  mentors: Mentor[];
  subjects?: SubjectOption[];
  currentAdminId: string;
  total: number;
  page: number;
}

const ROLE_COLOURS: Record<Role, string> = {
  STUDENT: "border-[#ECF59B]/35 bg-[#ECF59B]/15 text-[#ECF59B]",
  MENTOR: "border-[#C8B6FF]/35 bg-[#C8B6FF]/15 text-[#C8B6FF]",
  TEACHER: "border-[#86EFAC]/35 bg-[#86EFAC]/15 text-[#86EFAC]",
  HOD: "border-[#FDE68A]/35 bg-[#FDE68A]/15 text-[#FDE68A]",
  ADMIN: "border-[#FFD6EE]/35 bg-[#FFD6EE]/15 text-[#FFD6EE]",
};

export function UsersTable({
  users,
  mentors,
  subjects = [],
  currentAdminId,
  total,
  page,
}: UsersTableProps) {
  const [editingUser, setEditingUser] = React.useState<UserRow | null>(null);
  const PAGE_SIZE = 20;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (users.length === 0) {
    return (
      <div className="rounded-md border border-border py-16 text-center text-sm text-muted-foreground">
        No users match the current filters.
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Mentor</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium">
                  {u.role === "STUDENT" ? (
                    <Link
                      href={`/admin/students/${u.id}`}
                      className="text-primary hover:underline"
                    >
                      {u.name}
                    </Link>
                  ) : (
                    u.name
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">{u.email}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={ROLE_COLOURS[u.role]}>
                    {u.role}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{u.department ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground">
                  {u.mentor?.name ?? (u.role === "STUDENT" ? (
                    <span className="text-amber-300">Unassigned</span>
                  ) : "—")}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground font-mono">{u.source}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center gap-1 text-xs font-medium ${u.active ? "text-emerald-400" : "text-muted-foreground"}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${u.active ? "bg-emerald-500" : "bg-muted-foreground"}`} aria-hidden="true" />
                    {u.active ? "Active" : "Inactive"}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="inline-flex items-center gap-1">
                    {u.role === "STUDENT" && (
                      <Link
                        href={`/admin/students/${u.id}`}
                        className="rounded-full border border-[#ECF59B]/35 bg-[#ECF59B]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#ECF59B] hover:bg-[#ECF59B]/20 transition-colors"
                        aria-label={`View 360 profile of ${u.name}`}
                      >
                        360°
                      </Link>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setEditingUser(u)}
                      aria-label={`Edit ${u.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={!u.active}
                      onClick={async () => {
                        const res = await sendUserInviteAction(u.id);
                        alert(res.ok ? `Invite sent to ${u.email}` : res.error);
                      }}
                      title="Send set-password invite"
                      aria-label={`Send invite to ${u.name}`}
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{total} user(s) total</span>
        {totalPages > 1 && (
          <span>Page {page} of {totalPages}</span>
        )}
      </div>

      {editingUser && (
        <EditUserDialog
          user={editingUser}
          mentors={mentors}
          subjects={subjects}
          currentAdminId={currentAdminId}
          open={true}
          onClose={() => setEditingUser(null)}
        />
      )}
    </>
  );
}
