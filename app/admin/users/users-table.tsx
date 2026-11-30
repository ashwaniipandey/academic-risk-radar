"use client";

import * as React from "react";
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
import { sendUserInviteAction, type UserRow } from "@/app/admin/users/actions";
import type { Role } from "@prisma/client";

interface Mentor {
  id: string;
  name: string;
  department: string | null;
}

interface UsersTableProps {
  users: UserRow[];
  mentors: Mentor[];
  currentAdminId: string;
  total: number;
  page: number;
}

const ROLE_COLOURS: Record<Role, string> = {
  STUDENT: "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
  MENTOR: "border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
  HOD: "border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-800 dark:bg-purple-950/60 dark:text-purple-300",
  ADMIN: "border-gray-300 bg-gray-50 text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300",
};

export function UsersTable({
  users,
  mentors,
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
                <TableCell className="font-medium">{u.name}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{u.email}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={ROLE_COLOURS[u.role]}>
                    {u.role}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{u.department ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground">
                  {u.mentor?.name ?? (u.role === "STUDENT" ? (
                    <span className="text-amber-600 dark:text-amber-400">Unassigned</span>
                  ) : "—")}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground font-mono">{u.source}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center gap-1 text-xs font-medium ${u.active ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${u.active ? "bg-emerald-500" : "bg-muted-foreground"}`} aria-hidden="true" />
                    {u.active ? "Active" : "Inactive"}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="inline-flex items-center gap-1">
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
          currentAdminId={currentAdminId}
          open={true}
          onClose={() => setEditingUser(null)}
        />
      )}
    </>
  );
}
