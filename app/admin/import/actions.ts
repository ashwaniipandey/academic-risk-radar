"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { DataSource, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole, type SessionUser } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { dryRunImport, executeImport, deleteSourceData } from "@/lib/import/execute";
import type { DryRunPreview, ImportType, MappingTemplate } from "@/lib/import/types";
import { consumeRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

const MAPPING_TEMPLATES_KEY = "import_mapping_templates";

const ImportTypeSchema = z.enum([
  "STUDENTS",
  "SUBJECTS",
  "ENROLLMENTS",
  "ACADEMIC_RECORDS",
  "OUTCOMES",
  "STUDENT_PROFILES",
  "SEMESTER_RESULTS",
]);

const DataSourceSchema = z.enum(["DEMO", "UCI", "LPU"]);

export type ImportActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function dryRunImportAction(raw: {
  type: ImportType;
  rows: Record<string, string>[];
  mapping: Record<string, string>;
}): Promise<ImportActionResult<DryRunPreview>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const rl = await consumeRateLimit({
    key: `import:${actor.id}`,
    ...RATE_LIMITS.importUpload,
  });
  if (!rl.allowed) {
    return {
      ok: false,
      error: "Too many import requests (429). Please wait a few minutes and try again.",
    };
  }

  const typeParsed = ImportTypeSchema.safeParse(raw.type);
  if (!typeParsed.success) return { ok: false, error: "Invalid import type" };

  const preview = await dryRunImport(typeParsed.data, raw.rows, raw.mapping);
  return { ok: true, data: preview };
}

export async function executeImportAction(raw: {
  type: ImportType;
  source: DataSource;
  rows: Record<string, string>[];
  mapping: Record<string, string>;
}): Promise<ImportActionResult<{ jobId: string; importedCount: number; errorCount: number }>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const rl = await consumeRateLimit({
    key: `import:${actor.id}`,
    ...RATE_LIMITS.importUpload,
  });
  if (!rl.allowed) {
    return {
      ok: false,
      error: "Too many import requests (429). Please wait a few minutes and try again.",
    };
  }

  const typeParsed = ImportTypeSchema.safeParse(raw.type);
  const sourceParsed = DataSourceSchema.safeParse(raw.source);
  if (!typeParsed.success || !sourceParsed.success) {
    return { ok: false, error: "Invalid import type or source" };
  }

  const result = await executeImport({
    actorId: actor.id,
    type: typeParsed.data,
    source: sourceParsed.data,
    rawRows: raw.rows,
    mapping: raw.mapping,
  });

  revalidatePath("/admin/import");
  revalidatePath("/admin/import/jobs");
  revalidatePath("/admin/users");
  return { ok: true, data: result };
}

export async function saveMappingTemplateAction(raw: {
  name: string;
  type: ImportType;
  mapping: Record<string, string>;
}): Promise<ImportActionResult<MappingTemplate[]>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const name = raw.name.trim();
  if (!name) return { ok: false, error: "Template name is required" };

  const setting = await prisma.setting.findUnique({
    where: { key: MAPPING_TEMPLATES_KEY },
  });
  const current = Array.isArray(setting?.value)
    ? (setting.value as unknown as MappingTemplate[])
    : [];

  const filtered = current.filter(
    (t) => !(t.name.toLowerCase() === name.toLowerCase() && t.type === raw.type)
  );
  const updated: MappingTemplate[] = [
    ...filtered,
    { name, type: raw.type, mapping: raw.mapping },
  ];

  await prisma.setting.upsert({
    where: { key: MAPPING_TEMPLATES_KEY },
    update: { value: updated as unknown as Prisma.InputJsonValue },
    create: {
      key: MAPPING_TEMPLATES_KEY,
      value: updated as unknown as Prisma.InputJsonValue,
    },
  });

  await logAudit({
    actorId: actor.id,
    action: "MAPPING_TEMPLATE_SAVED",
    entity: "Setting",
    entityId: MAPPING_TEMPLATES_KEY,
    metadata: { name, type: raw.type },
  });

  return { ok: true, data: updated };
}

export async function fetchMappingTemplates(): Promise<MappingTemplate[]> {
  await requireRole("ADMIN");
  const setting = await prisma.setting.findUnique({
    where: { key: MAPPING_TEMPLATES_KEY },
  });
  return Array.isArray(setting?.value)
    ? (setting.value as unknown as MappingTemplate[])
    : [];
}

export async function deleteBySourceAction(raw: {
  source: DataSource;
  confirmation: string;
}): Promise<
  ImportActionResult<{
    academicRecords: number;
    enrollments: number;
    subjects: number;
    users: number;
    importJobs: number;
  }>
> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const sourceParsed = DataSourceSchema.safeParse(raw.source);
  if (!sourceParsed.success) return { ok: false, error: "Invalid source" };

  if (raw.confirmation.trim() !== sourceParsed.data) {
    return {
      ok: false,
      error: `Type "${sourceParsed.data}" exactly to confirm deletion`,
    };
  }

  const counts = await deleteSourceData({
    actorId: actor.id,
    source: sourceParsed.data,
  });

  revalidatePath("/admin/import");
  revalidatePath("/admin/import/jobs");
  revalidatePath("/admin/users");
  return { ok: true, data: counts };
}
