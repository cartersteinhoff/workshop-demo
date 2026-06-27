import { revalidateTag } from "next/cache";

import { submissionsCacheTag } from "@/lib/cache";
import {
  markSubmissionFailed,
  markSubmissionGrading,
  updateSubmissionGrade,
} from "@/lib/db";
import { gradeHtmlAssignment } from "@/lib/grading";

function getGradingModel() {
  return process.env.OPENAI_GRADING_MODEL ?? "gpt-5.4-mini";
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "The grading job failed.";
}

export function revalidateSubmissionViews() {
  revalidateTag(submissionsCacheTag, { expire: 0 });
}

export async function gradeSavedSubmission({
  submissionId,
  studentName,
  htmlSource,
}: {
  submissionId: string;
  studentName: string;
  htmlSource: string;
}) {
  try {
    await markSubmissionGrading(submissionId);
    revalidateSubmissionViews();

    const grade = await gradeHtmlAssignment({
      studentName,
      htmlSource,
    });

    await updateSubmissionGrade({
      id: submissionId,
      grade,
      model: getGradingModel(),
    });
  } catch (error) {
    console.error(error);
    await markSubmissionFailed({
      id: submissionId,
      error: getErrorMessage(error),
    }).catch((databaseError) => {
      console.error(databaseError);
    });
  } finally {
    revalidateSubmissionViews();
  }
}
