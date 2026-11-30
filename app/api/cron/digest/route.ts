import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTemplatedEmail } from "@/lib/email";
import { isFollowUpOverdue } from "@/lib/mentor/flags";
import { captureException } from "@/lib/sentry";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const cronHeader = req.headers.get("x-cron-secret");

  const provided = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : cronHeader;

  if (!secret || provided !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const jobRun = await prisma.jobRun.create({
    data: { name: "weekly-digest", status: "RUNNING" },
  });

  try {
    const now = new Date();
    const mentors = await prisma.user.findMany({
      where: { role: "MENTOR", active: true },
      select: {
        id: true,
        name: true,
        email: true,
        mentees: {
          where: { active: true },
          select: {
            id: true,
            name: true,
            riskScores: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { level: true },
            },
          },
        },
        mentorInterventions: {
          where: { status: { not: "RESOLVED" } },
          select: { followUpDate: true, status: true },
        },
      },
    });

    let sent = 0;
    let failed = 0;
    const dateLabel = now.toISOString().slice(0, 10);

    for (const m of mentors) {
      const highRiskStudents = m.mentees.filter(
        (st) => st.riskScores[0]?.level === "HIGH"
      );
      const overdueCount = m.mentorInterventions.filter((iv) =>
        isFollowUpOverdue(iv.followUpDate, iv.status, now)
      ).length;

      // Counts and names only — never include private notes
      const studentNames =
        highRiskStudents.length > 0
          ? highRiskStudents.map((s) => s.name).join(", ")
          : "None";

      const res = await sendTemplatedEmail({
        to: m.email,
        toUserId: m.id,
        templateKey: "weekly_digest",
        variables: {
          mentorName: m.name,
          date: dateLabel,
          highRiskCount: highRiskStudents.length,
          overdueCount,
          studentNames,
        },
      });
      if (res.ok) sent += 1;
      else failed += 1;
    }

    await prisma.jobRun.update({
      where: { id: jobRun.id },
      data: {
        status: "COMPLETED",
        finishedAt: new Date(),
        processed: sent,
        failed,
      },
    });

    return NextResponse.json({ status: "COMPLETED", sent, failed });
  } catch (err) {
    await captureException(err, { route: "/api/cron/digest" });
    const msg = err instanceof Error ? err.message : "Weekly digest failed";
    await prisma.jobRun.update({
      where: { id: jobRun.id },
      data: {
        status: "FAILED",
        finishedAt: new Date(),
        error: msg,
      },
    });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
