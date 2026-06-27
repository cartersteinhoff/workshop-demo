import {
  ArrowLeft,
  ArrowRight,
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

import { buttonVariants } from "@/components/ui/button";
import { assignmentTitle, formatFileSize } from "@/lib/assignment";
import { submissionsCacheTag } from "@/lib/cache";
import {
  listSubmissionsPage,
  type SubmissionListItem,
  type SubmissionListPage,
  type SubmissionStatus,
} from "@/lib/db";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const pageSize = 10;

type PageState =
  | {
      status: "ready";
      data: SubmissionListPage;
    }
  | {
      status: "error";
      message: string;
    };

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

const getCachedSubmissionsPage = unstable_cache(
  async (page: number) =>
    listSubmissionsPage({
      page,
      pageSize,
    }),
  ["submissions-page"],
  {
    revalidate: 30,
    tags: [submissionsCacheTag],
  },
);

async function getPageState(page: number): Promise<PageState> {
  try {
    const data = await getCachedSubmissionsPage(page);

    return {
      status: "ready",
      data,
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

function parsePage(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const page = Number(rawValue);

  if (!Number.isInteger(page) || page < 1) {
    return 1;
  }

  return page;
}

function formatSubmittedAt(value: string) {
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

function ScorePanel({ submission }: { submission: SubmissionListItem }) {
  if (submission.status === "graded" && submission.score !== null) {
    return (
      <div className="rounded-lg bg-background/80 px-4 py-3 text-left ring-1 ring-primary/20 md:text-right">
        <p className="text-2xl font-semibold leading-none">
          {submission.score}/{submission.maxScore}
        </p>
        <p className="mt-1 text-xs font-medium text-muted-foreground">
          Grade {submission.letterGrade}
        </p>
      </div>
    );
  }

  if (submission.status === "failed") {
    return (
      <div className="rounded-lg bg-destructive/10 px-4 py-3 text-left ring-1 ring-destructive/25 md:text-right">
        <p className="text-sm font-medium text-destructive">Needs attention</p>
        <p className="mt-1 text-xs text-muted-foreground">Grade unavailable</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-background/80 px-4 py-3 text-left ring-1 ring-amber-400/20 md:text-right">
      <p className="text-sm font-medium text-amber-200">In progress</p>
      <p className="mt-1 text-xs text-muted-foreground">Grade pending</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed bg-card/60 p-8 text-center">
      <Database className="mx-auto size-8 text-primary" aria-hidden="true" />
      <h2 className="mt-4 text-lg font-medium">No submissions yet</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        Submitted assignments will appear here after the app saves them in Neon.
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
  const statusMeta = getStatusMeta(submission.status);
  const StatusIcon = statusMeta.icon;

  return (
    <article className="rounded-lg border bg-card/75 shadow-sm shadow-black/20">
      <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-medium">
              {submission.studentName}
            </h2>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium",
                statusMeta.className,
              )}
            >
              <StatusIcon className="size-3" aria-hidden="true" />
              {statusMeta.label}
            </span>
          </div>
          <p className="mt-2 flex items-center gap-2 truncate text-sm text-muted-foreground">
            <FileCode2 className="size-4 shrink-0" aria-hidden="true" />
            {submission.originalFilename}
          </p>
        </div>
        <ScorePanel submission={submission} />
      </div>

      <div className="grid gap-4 border-border/70 border-t p-4 lg:grid-cols-[1fr_auto] lg:items-center">
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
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
              {submission.gradingModel ?? "Queued"}
            </dd>
          </div>
        </dl>

        <Link
          href={`/submissions/${submission.id}`}
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          View details
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function Pagination({ data }: { data: SubmissionListPage }) {
  if (data.totalPages <= 1) {
    return null;
  }

  const previousHref = `/submissions?page=${Math.max(1, data.page - 1)}`;
  const nextHref = `/submissions?page=${Math.min(
    data.totalPages,
    data.page + 1,
  )}`;

  return (
    <nav
      className="flex flex-col gap-3 border-border/70 border-t pt-5 sm:flex-row sm:items-center sm:justify-between"
      aria-label="Submission pages"
    >
      <p className="text-sm text-muted-foreground">
        Page {data.page} of {data.totalPages}
      </p>
      <div className="flex gap-2">
        <Link
          href={previousHref}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            !data.hasPreviousPage && "pointer-events-none opacity-50",
          )}
          aria-disabled={!data.hasPreviousPage}
        >
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Previous
        </Link>
        <Link
          href={nextHref}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            !data.hasNextPage && "pointer-events-none opacity-50",
          )}
          aria-disabled={!data.hasNextPage}
        >
          Next
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Link>
      </div>
    </nav>
  );
}

export default async function SubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const resolvedSearchParams = await searchParams;
  const requestedPage = parsePage(resolvedSearchParams.page);
  const pageState = await getPageState(requestedPage);
  const data =
    pageState.status === "ready"
      ? pageState.data
      : {
          submissions: [],
          page: requestedPage,
          pageSize,
          totalCount: 0,
          gradedCount: 0,
          pendingCount: 0,
          failedCount: 0,
          averageScore: null,
          totalPages: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        };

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
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_28rem] lg:items-end">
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
                  Review saved records for {assignmentTitle}, with compact
                  grading status and detail pages for full rubric feedback.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
              <div className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20">
                <p className="text-sm text-muted-foreground">Total records</p>
                <p className="mt-3 text-2xl font-semibold">{data.totalCount}</p>
              </div>
              <div className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20">
                <p className="text-sm text-muted-foreground">Average score</p>
                <p className="mt-3 text-2xl font-semibold">
                  {data.averageScore ?? "-"}
                  <span className="text-sm text-muted-foreground">/100</span>
                </p>
              </div>
              <div className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20">
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="mt-3 text-2xl font-semibold">
                  {data.pendingCount}
                </p>
              </div>
              <div className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20">
                <p className="text-sm text-muted-foreground">Graded</p>
                <p className="mt-3 text-2xl font-semibold">
                  {data.gradedCount}
                </p>
              </div>
            </div>
          </div>

          {pageState.status === "error" ? (
            <ErrorState message={pageState.message} />
          ) : data.submissions.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-4">
              {data.submissions.map((submission) => (
                <SubmissionCard key={submission.id} submission={submission} />
              ))}
              <Pagination data={data} />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
