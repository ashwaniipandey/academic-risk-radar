"use client";

import * as React from "react";
import Link from "next/link";
import type { AttendanceHeatmapData, HeatmapCell } from "@/lib/hod/calculations";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function cellColorClass(belowPct: number | null): string {
  if (belowPct === null) {
    return "bg-muted/40 text-muted-foreground border-border";
  }
  if (belowPct >= 35) {
    return "bg-risk-high/15 text-risk-high border-risk-high/30";
  }
  if (belowPct >= 15) {
    return "bg-risk-medium/15 text-risk-medium border-risk-medium/30";
  }
  return "bg-risk-low/15 text-risk-low border-risk-low/30";
}

export function HeatmapGrid({
  heatmap,
  attendanceLimit,
}: {
  heatmap: AttendanceHeatmapData;
  attendanceLimit: number;
}) {
  const [selectedCell, setSelectedCell] = React.useState<HeatmapCell | null>(null);

  if (heatmap.semesters.length === 0 || heatmap.subjects.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No enrollment or attendance records found for this department.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Attendance Risk Heatmap (Below {attendanceLimit}%)
          </CardTitle>
          <CardDescription>
            Percentage of enrolled students in each semester × subject below {attendanceLimit}% attendance. Click any cell to inspect students.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="border border-border bg-muted/50 px-3 py-2 text-left font-medium">
                  Semester
                </th>
                {heatmap.subjects.map((subj) => (
                  <th
                    key={subj.id}
                    className="border border-border bg-muted/50 px-3 py-2 text-center font-medium"
                    title={subj.name}
                  >
                    <span className="block">{subj.code}</span>
                    <span className="block text-[11px] font-normal text-muted-foreground truncate max-w-[120px] mx-auto">
                      {subj.name}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmap.semesters.map((sem) => (
                <tr key={sem}>
                  <td className="border border-border px-3 py-2 font-medium whitespace-nowrap">
                    {sem}
                  </td>
                  {heatmap.subjects.map((subj) => {
                    const cell = heatmap.cells[`${sem}::${subj.id}`] ?? null;
                    const pct = cell?.belowPct ?? null;
                    const isSelected =
                      selectedCell?.semester === sem &&
                      selectedCell?.subjectId === subj.id;
                    return (
                      <td key={subj.id} className="border border-border p-1 text-center">
                        {cell ? (
                          <button
                            type="button"
                            onClick={() => setSelectedCell(cell)}
                            className={`w-full rounded border px-2 py-2 text-xs font-semibold transition-all ${cellColorClass(
                              pct
                            )} ${isSelected ? "ring-2 ring-primary" : "hover:opacity-85"}`}
                            aria-label={`${sem} ${subj.code}: ${pct ?? 0}% below threshold`}
                          >
                            {pct !== null ? `${pct}%` : "—"}
                            <span className="block text-[10px] font-normal opacity-80">
                              {cell.belowCount}/{cell.totalStudents}
                            </span>
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {selectedCell && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {selectedCell.semester} · {selectedCell.subjectCode} ({selectedCell.subjectName})
            </CardTitle>
            <CardDescription>
              {selectedCell.belowCount} of {selectedCell.totalStudents} students below {attendanceLimit}% attendance
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {selectedCell.belowStudents.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                No students are below {attendanceLimit}% attendance in this cell.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead className="text-right">Attendance</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedCell.belowStudents.map((st) => (
                    <TableRow key={st.id}>
                      <TableCell className="font-medium">{st.name}</TableCell>
                      <TableCell className="text-right text-red-700 dark:text-red-400 font-semibold">
                        {st.attendancePct.toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={`/hod/students/${st.id}`}
                          className="text-xs underline text-primary"
                        >
                          View summary →
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
