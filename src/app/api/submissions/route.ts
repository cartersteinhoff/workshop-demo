import { del, put } from "@vercel/blob";
import { NextResponse } from "next/server";

import {
  acceptedAssignmentFileLabel,
  assignmentTitle,
  isAcceptedAssignmentFile,
  maxAssignmentFileSizeBytes,
} from "@/lib/assignment";
import { ensureSubmissionsTable, insertSubmission } from "@/lib/db";
import { gradeHtmlAssignment } from "@/lib/grading";

export const runtime = "nodejs";
export const maxDuration = 60;

type FieldErrors = {
  name?: string;
  assignment?: string;
};

function validateName(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return "Enter your name.";
  }

  const name = value.trim();

  if (!name) {
    return "Enter your name.";
  }

  if (name.length < 2) {
    return "Name must be at least 2 characters.";
  }

  if (name.length > 80) {
    return "Name must be 80 characters or fewer.";
  }

  return undefined;
}

function validateAssignment(value: FormDataEntryValue | null) {
  if (!(value instanceof File)) {
    return "Upload an HTML assignment file.";
  }

  if (value.size === 0) {
    return "Choose a file that is not empty.";
  }

  if (value.size > maxAssignmentFileSizeBytes) {
    return "File must be 512 KB or smaller.";
  }

  if (!isAcceptedAssignmentFile(value.name, value.type)) {
    return `File must be an ${acceptedAssignmentFileLabel}.`;
  }

  return undefined;
}

function sanitizeFileName(fileName: string) {
  const sanitized = fileName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return sanitized || "assignment.html";
}

function errorResponse({
  error,
  fieldErrors,
  status,
}: {
  error: string;
  fieldErrors?: FieldErrors;
  status: number;
}) {
  return NextResponse.json({ error, fieldErrors }, { status });
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const nameValue = formData.get("name");
    const assignmentValue = formData.get("assignment");
    const fieldErrors: FieldErrors = {};
    const nameError = validateName(nameValue);
    const assignmentError = validateAssignment(assignmentValue);

    if (nameError) {
      fieldErrors.name = nameError;
    }

    if (assignmentError) {
      fieldErrors.assignment = assignmentError;
    }

    if (Object.keys(fieldErrors).length > 0) {
      return errorResponse({
        error: "Fix the highlighted fields before submitting.",
        fieldErrors,
        status: 400,
      });
    }

    const studentName = (nameValue as string).trim();
    const assignment = assignmentValue as File;
    const htmlSource = await assignment.text();

    if (!htmlSource.trim()) {
      return errorResponse({
        error: "Fix the highlighted fields before submitting.",
        fieldErrors: {
          assignment: "Choose a file that contains HTML source.",
        },
        status: 400,
      });
    }

    if (!/<[a-z][\s\S]*>/i.test(htmlSource)) {
      return errorResponse({
        error: "Fix the highlighted fields before submitting.",
        fieldErrors: {
          assignment: "The file does not appear to contain HTML markup.",
        },
        status: 400,
      });
    }

    const grade = await gradeHtmlAssignment({
      studentName,
      htmlSource,
    });
    const submissionId = crypto.randomUUID();
    const blob = await put(
      `assignments/${submissionId}/${sanitizeFileName(assignment.name)}`,
      assignment,
      {
        access: "private",
        contentType: assignment.type || "text/html",
      },
    );

    try {
      await ensureSubmissionsTable();
      await insertSubmission({
        id: submissionId,
        studentName,
        assignmentTitle,
        originalFilename: assignment.name,
        fileSize: assignment.size,
        blobUrl: blob.url,
        blobPathname: blob.pathname,
        blobContentType: blob.contentType,
        grade,
        model: process.env.OPENAI_GRADING_MODEL ?? "gpt-5.4-mini",
      });
    } catch (databaseError) {
      await del(blob.url).catch(() => undefined);
      throw databaseError;
    }

    return NextResponse.json({
      submission: {
        id: submissionId,
        studentName,
        assignmentTitle,
        fileName: assignment.name,
        score: grade.score,
        maxScore: grade.maxScore,
        letterGrade: grade.letterGrade,
        passed: grade.passed,
        summary: grade.summary,
        strengths: grade.strengths,
        improvements: grade.improvements,
        missingRequirements: grade.missingRequirements,
        criteria: grade.criteria,
      },
    });
  } catch (error) {
    console.error(error);

    return errorResponse({
      error:
        "The submission could not be graded right now. Check the server configuration and try again.",
      status: 500,
    });
  }
}
