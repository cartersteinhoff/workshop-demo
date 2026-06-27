import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Database,
  FileCode2,
  Hourglass,
  TriangleAlert,
} from "lucide-react";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { assignmentTitle, formatFileSize } from "@/lib/assignment";
import { submissionsCacheTag } from "@/lib/cache";
import {
  getSubmission,
  type SubmissionDetail,
  type SubmissionStatus,
} from "@/lib/db";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

const getCachedSubmission = unstable_cache(
  async (id: string) => getSubmission(id),
  ["submission-detail"],
  {
    revalidate: 30,
    tags: [submissionsCacheTag],
  },
);

function formatSubmittedAt(value: string | null) {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return dateFormatter.format(date);
}

function getStatusMeta(status: SubmissionStatus) {
  if (status === "graded") {
    return {
      label: "Graded",
      icon: CheckCircle2,
      className: "border-primary/25 bg-primary/10 text-primary",
    };
  }

  if (status === "failed") {
    return {
      label: "Failed",
      icon: CircleAlert,
      className: "border-destructive/25 bg-destructive/10 text-destructive",
    };
  }

  return {
    label: status === "grading" ? "Grading" : "Pending",
    icon: Hourglass,
    className: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  };
}

function ScoreBlock({ submission }: { submission: SubmissionDetail }) {
  if (submission.status !== "graded" || submission.score === null) {
    return (
      <div className="rounded-lg border bg-card/75 p-5 shadow-sm shadow-black/20">
        <p className="text-sm text-muted-foreground">Grade status</p>
        <p className="mt-3 text-2xl font-semibold">
          {submission.status === "failed" ? "Failed" : "Pending"}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card/75 p-5 shadow-sm shadow-black/20">
      <p className="text-sm text-muted-foreground">Score</p>
      <p className="mt-3 text-3xl font-semibold">
        {submission.score}/{submission.maxScore}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Grade {submission.letterGrade}
      </p>
    </div>
  );
}

function StatusPanel({ submission }: { submission: SubmissionDetail }) {
  if (submission.status === "graded") {
    return null;
  }

  if (submission.status === "failed") {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-5">
        <div className="flex items-start gap-3">
          <TriangleAlert
            className="mt-0.5 size-5 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-medium text-destructive">Grading failed</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {submission.gradingError ??
                "The background grading job did not complete."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-amber-400/25 bg-amber-400/10 p-5">
      <div className="flex items-start gap-3">
        <Hourglass
          className="mt-0.5 size-5 shrink-0 text-amber-200"
          aria-hidden="true"
        />
        <div>
          <h2 className="font-medium text-amber-200">Grade in progress</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            The file has been saved and the background grader is processing the
            rubric.
          </p>
        </div>
      </div>
    </div>
  );
}

function FeedbackSection({ submission }: { submission: SubmissionDetail }) {
  if (submission.status !== "graded") {
    return null;
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="space-y-5">
        <div className="rounded-lg border bg-card/75 p-5 shadow-sm shadow-black/20">
          <h2 className="text-base font-medium">Summary</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {submission.summary}
          </p>
        </div>

        <div className="overflow-hidden rounded-lg border bg-card/75 shadow-sm shadow-black/20">
          <div className="border-border/70 border-b p-4">
            <h2 className="text-base font-medium">Rubric detail</h2>
          </div>
          {submission.criteria.map((criterion) => (
            <div
              key={criterion.name}
              className="grid gap-3 border-border/70 border-t p-4 text-sm first:border-t-0 sm:grid-cols-[minmax(0,1fr)_auto]"
            >
              <div>
                <p className="font-medium">{criterion.name}</p>
                <p className="mt-1 leading-6 text-muted-foreground">
                  {criterion.feedback}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Evidence: {criterion.evidence}
                </p>
              </div>
              <p className="font-mono text-muted-foreground">
                {criterion.score}/{criterion.maxScore}
              </p>
            </div>
          ))}
        </div>
      </section>

      <aside className="space-y-5">
        <div className="rounded-lg border bg-card/75 p-5 shadow-sm shadow-black/20">
          <h2 className="text-base font-medium">Strengths</h2>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-6 text-muted-foreground">
            {submission.strengths.map((strength) => (
              <li key={strength}>{strength}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border bg-card/75 p-5 shadow-sm shadow-black/20">
          <h2 className="text-base font-medium">Next steps</h2>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-6 text-muted-foreground">
            {submission.improvements.map((improvement) => (
              <li key={improvement}>{improvement}</li>
            ))}
          </ul>
        </div>

        {submission.missingRequirements.length > 0 ? (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-5">
            <h2 className="text-base font-medium text-destructive">
              Missing requirements
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-6 text-muted-foreground">
              {submission.missingRequirements.map((requirement) => (
                <li key={requirement}>{requirement}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

export default async function SubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const submission = await getCachedSubmission(id);

  if (!submission) {
    notFound();
  }

  const statusMeta = getStatusMeta(submission.status);
  const StatusIcon = statusMeta.icon;

  return (
    <main className="min-h-full bg-background text-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col gap-5 border-border/70 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Database className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                Workshop Demo
              </p>
              <p className="text-xs text-muted-foreground">Submission detail</p>
            </div>
          </div>
          <Link
            href="/submissions"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Submissions
          </Link>
        </header>

        <section className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
            <div className="max-w-3xl space-y-4">
              <div
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium",
                  statusMeta.className,
                )}
              >
                <StatusIcon className="size-4" aria-hidden="true" />
                {statusMeta.label}
              </div>
              <div className="space-y-3">
                <h1 className="text-4xl font-semibold tracking-normal text-foreground sm:text-5xl">
                  {submission.studentName}
                </h1>
                <p className="max-w-2xl text-base leading-7 text-muted-foreground">
                  {assignmentTitle}
                </p>
              </div>
            </div>

            <ScoreBlock submission={submission} />
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            <div className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20">
              <p className="text-sm text-muted-foreground">File</p>
              <p className="mt-3 flex items-center gap-2 truncate text-sm font-medium">
                <FileCode2 className="size-4 text-primary" aria-hidden="true" />
                {submission.originalFilename}
              </p>
            </div>
            <div className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20">
              <p className="text-sm text-muted-foreground">Submitted</p>
              <p className="mt-3 flex items-center gap-2 text-sm font-medium">
                <Clock3 className="size-4 text-primary" aria-hidden="true" />
                {formatSubmittedAt(submission.createdAt)}
              </p>
            </div>
            <div className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20">
              <p className="text-sm text-muted-foreground">File size</p>
              <p className="mt-3 text-sm font-medium">
                {formatFileSize(submission.fileSize)}
              </p>
            </div>
            <div className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20">
              <p className="text-sm text-muted-foreground">Model</p>
              <p className="mt-3 truncate font-mono text-xs">
                {submission.gradingModel ?? "Queued"}
              </p>
            </div>
          </div>

          <StatusPanel submission={submission} />
          <FeedbackSection submission={submission} />
        </section>
      </div>
    </main>
  );
}
