import { neon } from "@neondatabase/serverless";

import type { GradeResult } from "@/lib/grading";

type SqlClient = ReturnType<typeof neon>;

type SubmissionRow = Record<string, unknown>;

export type SubmissionRecord = {
  id: string;
  studentName: string;
  assignmentTitle: string;
  originalFilename: string;
  fileSize: number;
  blobUrl: string;
  blobPathname: string;
  blobContentType: string;
  grade: GradeResult;
  model: string;
};

export type SubmissionListItem = {
  id: string;
  studentName: string;
  assignmentTitle: string;
  originalFilename: string;
  fileSize: number;
  score: number;
  maxScore: number;
  letterGrade: string;
  passed: boolean;
  summary: string;
  strengths: string[];
  improvements: string[];
  missingRequirements: string[];
  gradingModel: string;
  createdAt: string;
};

let sqlClient: SqlClient | null = null;
let tableReady = false;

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

export async function ensureSubmissionsTable() {
  if (tableReady) {
    return;
  }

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
      score INTEGER NOT NULL,
      max_score INTEGER NOT NULL,
      letter_grade TEXT NOT NULL,
      passed BOOLEAN NOT NULL,
      summary TEXT NOT NULL,
      strengths JSONB NOT NULL,
      improvements JSONB NOT NULL,
      missing_requirements JSONB NOT NULL,
      criteria JSONB NOT NULL,
      grade_json JSONB NOT NULL,
      grading_model TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  tableReady = true;
}

export async function insertSubmission(record: SubmissionRecord) {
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
      score,
      max_score,
      letter_grade,
      passed,
      summary,
      strengths,
      improvements,
      missing_requirements,
      criteria,
      grade_json,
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
      ${record.grade.score},
      ${record.grade.maxScore},
      ${record.grade.letterGrade},
      ${record.grade.passed},
      ${record.grade.summary},
      ${JSON.stringify(record.grade.strengths)}::jsonb,
      ${JSON.stringify(record.grade.improvements)}::jsonb,
      ${JSON.stringify(record.grade.missingRequirements)}::jsonb,
      ${JSON.stringify(record.grade.criteria)}::jsonb,
      ${JSON.stringify(record.grade)}::jsonb,
      ${record.model}
    )
  `;
}

export async function listSubmissions(
  limit?: number,
): Promise<SubmissionListItem[]> {
  const sql = getSql();
  let rows: SubmissionRow[];

  if (typeof limit === "number") {
    rows = (await sql`
      SELECT
        id,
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
        grading_model,
        created_at
      FROM submissions
      ORDER BY created_at DESC
      LIMIT ${limit}
    `) as SubmissionRow[];
  } else {
    rows = (await sql`
      SELECT
        id,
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
        grading_model,
        created_at
      FROM submissions
      ORDER BY created_at DESC
    `) as SubmissionRow[];
  }

  return rows.map((row) => ({
    id: String(row.id),
    studentName: String(row.student_name),
    assignmentTitle: String(row.assignment_title),
    originalFilename: String(row.original_filename),
    fileSize: Number(row.file_size),
    score: Number(row.score),
    maxScore: Number(row.max_score),
    letterGrade: String(row.letter_grade),
    passed: Boolean(row.passed),
    summary: String(row.summary),
    strengths: Array.isArray(row.strengths) ? row.strengths.map(String) : [],
    improvements: Array.isArray(row.improvements)
      ? row.improvements.map(String)
      : [],
    missingRequirements: Array.isArray(row.missing_requirements)
      ? row.missing_requirements.map(String)
      : [],
    gradingModel: String(row.grading_model),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  }));
}
