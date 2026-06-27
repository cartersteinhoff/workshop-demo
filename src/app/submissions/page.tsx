import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Database,
  FileCode2,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { assignmentTitle, formatFileSize } from "@/lib/assignment";
import {
  ensureSubmissionsTable,
  listSubmissions,
  type SubmissionListItem,
} from "@/lib/db";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageState =
  | {
      status: "ready";
      submissions: SubmissionListItem[];
    }
  | {
      status: "error";
      message: string;
    };

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

async function getPageState(): Promise<PageState> {
  try {
    await ensureSubmissionsTable();
    const submissions = await listSubmissions();

    return {
      status: "ready",
      submissions,
    };
  } catch (error) {
    console.error(error);

    return {
      status: "error",
      message:
        "Submissions could not be loaded. Check the Neon database environment variables and try again.",
    };
  }
}

function formatSubmittedAt(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return dateFormatter.format(date);
}

function getAverageScore(submissions: SubmissionListItem[]) {
  if (submissions.length === 0) {
    return 0;
  }

  return Math.round(
    submissions.reduce((total, submission) => total + submission.score, 0) /
      submissions.length,
  );
}

function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed bg-card/60 p-8 text-center">
      <Database className="mx-auto size-8 text-primary" aria-hidden="true" />
      <h2 className="mt-4 text-lg font-medium">No submissions yet</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        Submitted assignments will appear here after the grader stores them in
        Neon.
      </p>
      <Link
        href="/"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "mt-5",
        )}
      >
        <ArrowLeft data-icon="inline-start" aria-hidden="true" />
        Back to assignment
      </Link>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-5">
      <div className="flex items-start gap-3">
        <TriangleAlert
          className="mt-0.5 size-5 shrink-0 text-destructive"
          aria-hidden="true"
        />
        <div>
          <h2 className="font-medium text-destructive">Database unavailable</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {message}
          </p>
        </div>
      </div>
    </div>
  );
}

function SubmissionCard({ submission }: { submission: SubmissionListItem }) {
  return (
    <article className="rounded-lg border bg-card/75 shadow-sm shadow-black/20">
      <div className="grid gap-4 border-border/70 border-b p-4 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-medium">
              {submission.studentName}
            </h2>
            <span
              className={cn(
                "rounded-md border px-2 py-1 text-xs font-medium",
                submission.passed
                  ? "border-primary/25 bg-primary/10 text-primary"
                  : "border-destructive/25 bg-destructive/10 text-destructive",
              )}
            >
              {submission.passed ? "Passed" : "Needs review"}
            </span>
          </div>
          <p className="mt-2 flex items-center gap-2 truncate text-sm text-muted-foreground">
            <FileCode2 className="size-4 shrink-0" aria-hidden="true" />
            {submission.originalFilename}
          </p>
        </div>
        <div className="rounded-lg bg-background/80 px-4 py-3 text-left ring-1 ring-primary/20 md:text-right">
          <p className="text-2xl font-semibold leading-none">
            {submission.score}/{submission.maxScore}
          </p>
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            Grade {submission.letterGrade}
          </p>
        </div>
      </div>

      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <p className="text-sm leading-6 text-muted-foreground">
            {submission.summary}
          </p>
          {submission.missingRequirements.length > 0 ? (
            <div className="mt-4 rounded-lg border border-destructive/20 bg-destructive/10 p-3">
              <p className="text-sm font-medium text-destructive">
                Missing requirements
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                {submission.missingRequirements.map((requirement) => (
                  <li key={requirement}>{requirement}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <dl className="grid gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Submitted</dt>
            <dd className="mt-1 flex items-center gap-2 font-medium">
              <Clock3 className="size-4 text-primary" aria-hidden="true" />
              {formatSubmittedAt(submission.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">File size</dt>
            <dd className="mt-1 font-medium">
              {formatFileSize(submission.fileSize)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Model</dt>
            <dd className="mt-1 font-mono text-xs text-foreground">
              {submission.gradingModel}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Record ID</dt>
            <dd className="mt-1 truncate font-mono text-xs text-foreground">
              {submission.id}
            </dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

export default async function SubmissionsPage() {
  const pageState = await getPageState();
  const submissions = pageState.status === "ready" ? pageState.submissions : [];
  const averageScore = getAverageScore(submissions);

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
              <p className="text-xs text-muted-foreground">
                Submission database
              </p>
            </div>
          </div>
          <Link
            href="/"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Assignment
          </Link>
        </header>

        <section className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end">
            <div className="max-w-3xl space-y-4">
              <div className="inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                Live Neon records
              </div>
              <div className="space-y-3">
                <h1 className="text-4xl font-semibold tracking-normal text-foreground sm:text-5xl">
                  Submissions
                </h1>
                <p className="max-w-2xl text-base leading-7 text-muted-foreground">
                  Review every saved submission for {assignmentTitle}, including
                  rubric score, grading summary, source filename, and stored
                  record metadata.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20">
                <p className="text-sm text-muted-foreground">Total records</p>
                <p className="mt-3 text-2xl font-semibold">
                  {submissions.length}
                </p>
              </div>
              <div className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20">
                <p className="text-sm text-muted-foreground">Average score</p>
                <p className="mt-3 text-2xl font-semibold">
                  {averageScore}
                  <span className="text-sm text-muted-foreground">/100</span>
                </p>
              </div>
            </div>
          </div>

          {pageState.status === "error" ? (
            <ErrorState message={pageState.message} />
          ) : submissions.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <SubmissionCard key={submission.id} submission={submission} />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
