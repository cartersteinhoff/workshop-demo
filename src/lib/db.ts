import { neon } from "@neondatabase/serverless";

import type { GradeResult } from "@/lib/grading";

type SqlClient = ReturnType<typeof neon>;
type SubmissionRow = Record<string, unknown>;

export type SubmissionStatus = "pending" | "grading" | "graded" | "failed";

export type PendingSubmissionRecord = {
  id: string;
  studentName: string;
  assignmentTitle: string;
  originalFilename: string;
  fileSize: number;
  blobUrl: string;
  blobPathname: string;
  blobContentType: string;
  model: string;
};

export type SubmissionListItem = {
  id: string;
  status: SubmissionStatus;
  studentName: string;
  assignmentTitle: string;
  originalFilename: string;
  fileSize: number;
  score: number | null;
  maxScore: number | null;
  letterGrade: string | null;
  passed: boolean | null;
  gradingModel: string | null;
  gradingError: string | null;
  createdAt: string;
  gradedAt: string | null;
};

export type SubmissionDetail = SubmissionListItem & {
  summary: string | null;
  strengths: string[];
  improvements: string[];
  missingRequirements: string[];
  criteria: GradeResult["criteria"];
};

export type SubmissionListPage = {
  submissions: SubmissionListItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  gradedCount: number;
  pendingCount: number;
  failedCount: number;
  averageScore: number | null;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
};

let sqlClient: SqlClient | null = null;
let tableReady = false;
let tableReadyPromise: Promise<void> | null = null;

function getDatabaseUrl() {
  return process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
}

function getSql() {
  if (!sqlClient) {
    const databaseUrl = getDatabaseUrl();

    if (!databaseUrl) {
      throw new Error("DATABASE_URL is not configured.");
    }

    sqlClient = neon(databaseUrl);
  }

  return sqlClient;
}

function toOptionalString(value: unknown) {
  if (value === null || value === undefined) {
    return null;
  }

  return String(value);
}

function toOptionalNumber(value: unknown) {
  if (value === null || value === undefined) {
    return null;
  }

  return Number(value);
}

function toOptionalBoolean(value: unknown) {
  if (value === null || value === undefined) {
    return null;
  }

  return Boolean(value);
}

function toIsoString(value: unknown) {
  if (value instanceof Date) {
    return value.toISOString();
  }

  return String(value);
}

function toOptionalIsoString(value: unknown) {
  if (value === null || value === undefined) {
    return null;
  }

  return toIsoString(value);
}

function toStringArray(value: unknown) {
  return Array.isArray(value) ? value.map(String) : [];
}

function toSubmissionStatus(value: unknown): SubmissionStatus {
  if (
    value === "pending" ||
    value === "grading" ||
    value === "graded" ||
    value === "failed"
  ) {
    return value;
  }

  return "graded";
}

function mapSubmissionListItem(row: SubmissionRow): SubmissionListItem {
  return {
    id: String(row.id),
    status: toSubmissionStatus(row.status),
    studentName: String(row.student_name),
    assignmentTitle: String(row.assignment_title),
    originalFilename: String(row.original_filename),
    fileSize: Number(row.file_size),
    score: toOptionalNumber(row.score),
    maxScore: toOptionalNumber(row.max_score),
    letterGrade: toOptionalString(row.letter_grade),
    passed: toOptionalBoolean(row.passed),
    gradingModel: toOptionalString(row.grading_model),
    gradingError: toOptionalString(row.grading_error),
    createdAt: toIsoString(row.created_at),
    gradedAt: toOptionalIsoString(row.graded_at),
  };
}

function mapSubmissionDetail(row: SubmissionRow): SubmissionDetail {
  return {
    ...mapSubmissionListItem(row),
    summary: toOptionalString(row.summary),
    strengths: toStringArray(row.strengths),
    improvements: toStringArray(row.improvements),
    missingRequirements: toStringArray(row.missing_requirements),
    criteria: Array.isArray(row.criteria)
      ? (row.criteria as GradeResult["criteria"])
      : [],
  };
}

function isIndexRaceError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error.code === "23505" || error.code === "42P07")
  );
}

async function createSubmissionsIndexes(sql: SqlClient) {
  try {
    await sql`
      CREATE INDEX IF NOT EXISTS submissions_created_at_idx
      ON submissions (created_at DESC)
    `;
  } catch (error) {
    if (!isIndexRaceError(error)) {
      throw error;
    }
  }
}

async function runSubmissionsTableMigration() {
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      student_name TEXT NOT NULL,
      assignment_title TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      blob_url TEXT NOT NULL,
      blob_pathname TEXT NOT NULL,
      blob_content_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'graded',
      score INTEGER,
      max_score INTEGER,
      letter_grade TEXT,
      passed BOOLEAN,
      summary TEXT,
      strengths JSONB NOT NULL DEFAULT '[]'::jsonb,
      improvements JSONB NOT NULL DEFAULT '[]'::jsonb,
      missing_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
      criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
      grade_json JSONB,
      grading_model TEXT,
      grading_error TEXT,
      grading_started_at TIMESTAMPTZ,
      graded_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'graded'`;
  await sql`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS grading_error TEXT`;
  await sql`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS grading_started_at TIMESTAMPTZ`;
  await sql`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS graded_at TIMESTAMPTZ`;
  await sql`ALTER TABLE submissions ALTER COLUMN score DROP NOT NULL`;
  await sql`ALTER TABLE submissions ALTER COLUMN max_score DROP NOT NULL`;
  await sql`ALTER TABLE submissions ALTER COLUMN letter_grade DROP NOT NULL`;
  await sql`ALTER TABLE submissions ALTER COLUMN passed DROP NOT NULL`;
  await sql`ALTER TABLE submissions ALTER COLUMN summary DROP NOT NULL`;
  await sql`ALTER TABLE submissions ALTER COLUMN grade_json DROP NOT NULL`;
  await sql`ALTER TABLE submissions ALTER COLUMN grading_model DROP NOT NULL`;
  await sql`ALTER TABLE submissions ALTER COLUMN strengths SET DEFAULT '[]'::jsonb`;
  await sql`ALTER TABLE submissions ALTER COLUMN improvements SET DEFAULT '[]'::jsonb`;
  await sql`ALTER TABLE submissions ALTER COLUMN missing_requirements SET DEFAULT '[]'::jsonb`;
  await sql`ALTER TABLE submissions ALTER COLUMN criteria SET DEFAULT '[]'::jsonb`;
  await sql`
    UPDATE submissions
    SET graded_at = created_at
    WHERE status = 'graded' AND graded_at IS NULL
  `;
  await createSubmissionsIndexes(sql);
}

export async function ensureSubmissionsTable() {
  if (tableReady) {
    return;
  }

  tableReadyPromise ??= runSubmissionsTableMigration()
    .then(() => {
      tableReady = true;
    })
    .finally(() => {
      tableReadyPromise = null;
    });

  await tableReadyPromise;
}

export async function insertPendingSubmission(record: PendingSubmissionRecord) {
  await ensureSubmissionsTable();
  const sql = getSql();

  await sql`
    INSERT INTO submissions (
      id,
      student_name,
      assignment_title,
      original_filename,
      file_size,
      blob_url,
      blob_pathname,
      blob_content_type,
      status,
      grading_model
    )
    VALUES (
      ${record.id},
      ${record.studentName},
      ${record.assignmentTitle},
      ${record.originalFilename},
      ${record.fileSize},
      ${record.blobUrl},
      ${record.blobPathname},
      ${record.blobContentType},
      'pending',
      ${record.model}
    )
  `;
}

export async function markSubmissionGrading(id: string) {
  await ensureSubmissionsTable();
  const sql = getSql();

  await sql`
    UPDATE submissions
    SET
      status = 'grading',
      grading_error = NULL,
      grading_started_at = NOW()
    WHERE id = ${id}
  `;
}

export async function updateSubmissionGrade({
  id,
  grade,
  model,
}: {
  id: string;
  grade: GradeResult;
  model: string;
}) {
  await ensureSubmissionsTable();
  const sql = getSql();

  await sql`
    UPDATE submissions
    SET
      status = 'graded',
      score = ${grade.score},
      max_score = ${grade.maxScore},
      letter_grade = ${grade.letterGrade},
      passed = ${grade.passed},
      summary = ${grade.summary},
      strengths = ${JSON.stringify(grade.strengths)}::jsonb,
      improvements = ${JSON.stringify(grade.improvements)}::jsonb,
      missing_requirements = ${JSON.stringify(grade.missingRequirements)}::jsonb,
      criteria = ${JSON.stringify(grade.criteria)}::jsonb,
      grade_json = ${JSON.stringify(grade)}::jsonb,
      grading_model = ${model},
      grading_error = NULL,
      graded_at = NOW()
    WHERE id = ${id}
  `;
}

export async function markSubmissionFailed({
  id,
  error,
}: {
  id: string;
  error: string;
}) {
  await ensureSubmissionsTable();
  const sql = getSql();

  await sql`
    UPDATE submissions
    SET
      status = 'failed',
      grading_error = ${error.slice(0, 500)},
      graded_at = NOW()
    WHERE id = ${id}
  `;
}

export async function listSubmissionsPage({
  page,
  pageSize,
}: {
  page: number;
  pageSize: number;
}): Promise<SubmissionListPage> {
  await ensureSubmissionsTable();
  const sql = getSql();
  const safePage = Math.max(1, page);
  const safePageSize = Math.min(50, Math.max(1, pageSize));
  const offset = (safePage - 1) * safePageSize;
  const rows = (await sql`
    SELECT
      id,
      status,
      student_name,
      assignment_title,
      original_filename,
      file_size,
      score,
      max_score,
      letter_grade,
      passed,
      grading_model,
      grading_error,
      created_at,
      graded_at
    FROM submissions
    ORDER BY created_at DESC
    LIMIT ${safePageSize}
    OFFSET ${offset}
  `) as SubmissionRow[];
  const statsRows = (await sql`
    SELECT
      COUNT(*)::int AS total_count,
      COUNT(*) FILTER (WHERE status = 'graded')::int AS graded_count,
      COUNT(*) FILTER (WHERE status IN ('pending', 'grading'))::int AS pending_count,
      COUNT(*) FILTER (WHERE status = 'failed')::int AS failed_count,
      ROUND(AVG(score) FILTER (WHERE status = 'graded'))::int AS average_score
    FROM submissions
  `) as SubmissionRow[];
  const stats = statsRows[0] ?? {};
  const totalCount = Number(stats.total_count ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / safePageSize));

  return {
    submissions: rows.map(mapSubmissionListItem),
    page: safePage,
    pageSize: safePageSize,
    totalCount,
    gradedCount: Number(stats.graded_count ?? 0),
    pendingCount: Number(stats.pending_count ?? 0),
    failedCount: Number(stats.failed_count ?? 0),
    averageScore: toOptionalNumber(stats.average_score),
    totalPages,
    hasPreviousPage: safePage > 1,
    hasNextPage: safePage < totalPages,
  };
}

export async function getSubmission(id: string) {
  await ensureSubmissionsTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT
      id,
      status,
      student_name,
      assignment_title,
      original_filename,
      file_size,
      score,
      max_score,
      letter_grade,
      passed,
      summary,
      strengths,
      improvements,
      missing_requirements,
      criteria,
      grading_model,
      grading_error,
      created_at,
      graded_at
    FROM submissions
    WHERE id = ${id}
    LIMIT 1
  `) as SubmissionRow[];
  const row = rows[0];

  return row ? mapSubmissionDetail(row) : null;
}
