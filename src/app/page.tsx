import {
  BookOpenCheck,
  FileCode2,
  ListChecks,
  Sparkles,
} from "lucide-react";
import { AssignmentForm } from "@/components/assignment-form";
import { SiteHeader } from "@/components/site-header";
import {
  assignmentInstructions,
  assignmentRequirements,
  assignmentTitle,
  rubricCriteria,
  rubricTotal,
} from "@/lib/assignment";

const assignmentFacts = [
  {
    label: "Format",
    value: "HTML only",
    icon: FileCode2,
  },
  {
    label: "Topic",
    value: "Favorite place",
    icon: Sparkles,
  },
  {
    label: "Rubric",
    value: `${rubricTotal} pts`,
    icon: BookOpenCheck,
  },
];

export default function Home() {
  return (
    <main className="flex min-h-full flex-1 flex-col bg-background text-foreground">
      <SiteHeader />
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_28rem] lg:items-start">
          <div className="space-y-8">
            <div className="max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
                <FileCode2 className="size-4" aria-hidden="true" />
                Beginner HTML
              </div>
              <div className="space-y-4">
                <h1 className="max-w-3xl text-4xl font-semibold tracking-normal text-foreground sm:text-5xl">
                  {assignmentTitle}
                </h1>
                <p className="max-w-2xl text-base leading-7 text-muted-foreground">
                  Create one well-structured HTML page about a favorite place,
                  then submit the file for an automated rubric grade and saved
                  record.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {assignmentFacts.map((fact) => {
                const Icon = fact.icon;

                return (
                  <div
                    key={fact.label}
                    className="rounded-lg border bg-card/75 p-4 shadow-sm shadow-black/20"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm text-muted-foreground">
                        {fact.label}
                      </p>
                      <Icon
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-3 text-lg font-medium text-foreground">
                      {fact.value}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <BookOpenCheck
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-medium">Instructions</h2>
                </div>
                <ol className="space-y-3 text-sm leading-6 text-muted-foreground">
                  {assignmentInstructions.map((instruction, index) => (
                    <li key={instruction} className="flex gap-3">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-md border bg-card font-mono text-xs text-foreground">
                        {index + 1}
                      </span>
                      <span>{instruction}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <ListChecks
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-medium">Requirements</h2>
                </div>
                <ul className="space-y-2 text-sm leading-6 text-muted-foreground">
                  {assignmentRequirements.map((requirement) => (
                    <li key={requirement} className="flex gap-3">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                      <span>{requirement}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <section className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <BookOpenCheck
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-medium">Rubric</h2>
                </div>
                <p className="font-mono text-sm text-muted-foreground">
                  {rubricTotal} points
                </p>
              </div>
              <div className="overflow-hidden rounded-lg border bg-card/75 shadow-sm shadow-black/20">
                {rubricCriteria.map((criterion, index) => (
                  <div
                    key={criterion.name}
                    className="grid gap-3 border-border/70 border-t p-4 text-sm first:border-t-0 sm:grid-cols-[1fr_auto]"
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {criterion.name}
                      </p>
                      <p className="mt-1 leading-6 text-muted-foreground">
                        {criterion.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-muted-foreground">
                      <span className="hidden text-xs sm:inline">
                        {(index + 1).toString().padStart(2, "0")}
                      </span>
                      <span>{criterion.maxScore} pts</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-6">
            <AssignmentForm />
          </aside>
        </section>
      </div>
    </main>
  );
}
