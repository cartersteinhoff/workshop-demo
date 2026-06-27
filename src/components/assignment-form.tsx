"use client";

import {
  CheckCircle2,
  CircleAlert,
  FileText,
  LoaderCircle,
  Upload,
  X,
} from "lucide-react";
import { type ChangeEvent, type FormEvent, useId, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  acceptedAssignmentFileInput,
  acceptedAssignmentFileLabel,
  assignmentTitle,
  formatFileSize,
  isAcceptedAssignmentFile,
  maxAssignmentFileSizeBytes,
} from "@/lib/assignment";
import { cn } from "@/lib/utils";

type FormErrors = {
  name?: string;
  assignment?: string;
};

type SubmissionResult = {
  id: string;
  studentName: string;
  assignmentTitle: string;
  fileName: string;
  score: number;
  maxScore: number;
  letterGrade: string;
  passed: boolean;
  summary: string;
  strengths: string[];
  improvements: string[];
  missingRequirements: string[];
  criteria: Array<{
    name: string;
    score: number;
    maxScore: number;
    feedback: string;
    evidence: string;
  }>;
};

function validateName(name: string) {
  const trimmedName = name.trim();

  if (!trimmedName) {
    return "Enter your name.";
  }

  if (trimmedName.length < 2) {
    return "Name must be at least 2 characters.";
  }

  if (trimmedName.length > 80) {
    return "Name must be 80 characters or fewer.";
  }

  return undefined;
}

function validateAssignment(file: File | null) {
  if (!file) {
    return "Upload an HTML assignment file.";
  }

  if (file.size === 0) {
    return "Choose a file that is not empty.";
  }

  if (file.size > maxAssignmentFileSizeBytes) {
    return `File must be ${formatFileSize(maxAssignmentFileSizeBytes)} or smaller.`;
  }

  if (!isAcceptedAssignmentFile(file.name, file.type)) {
    return `File must be an ${acceptedAssignmentFileLabel}.`;
  }

  return undefined;
}

function getDescribedBy(...ids: Array<string | false | undefined>) {
  const describedBy = ids.filter(Boolean).join(" ");

  return describedBy || undefined;
}

function getSubmittedAssignment(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || !value.name) {
    return null;
  }

  return value;
}

function updateFieldError(
  errors: FormErrors,
  field: keyof FormErrors,
  message: string | undefined,
) {
  const nextErrors = { ...errors };

  if (message) {
    nextErrors[field] = message;
  } else {
    delete nextErrors[field];
  }

  return nextErrors;
}

export function AssignmentForm() {
  const formId = useId();
  const [name, setName] = useState("");
  const [assignment, setAssignment] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<SubmissionResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameId = `${formId}-name`;
  const nameHintId = `${formId}-name-hint`;
  const nameErrorId = `${formId}-name-error`;
  const assignmentId = `${formId}-assignment`;
  const assignmentHintId = `${formId}-assignment-hint`;
  const assignmentErrorId = `${formId}-assignment-error`;
  const hasErrors = Object.keys(errors).length > 0;

  function validateForm(nextName = name, nextAssignment = assignment) {
    const nextErrors: FormErrors = {};
    const nameError = validateName(nextName);
    const assignmentError = validateAssignment(nextAssignment);

    if (nameError) {
      nextErrors.name = nameError;
    }

    if (assignmentError) {
      nextErrors.assignment = assignmentError;
    }

    return nextErrors;
  }

  function handleNameChange(event: ChangeEvent<HTMLInputElement>) {
    const nextName = event.target.value;

    setName(nextName);
    setSubmission(null);
    setFormError(null);

    if (errors.name) {
      setErrors((currentErrors) =>
        updateFieldError(currentErrors, "name", validateName(nextName)),
      );
    }
  }

  function handleNameBlur(event: ChangeEvent<HTMLInputElement>) {
    const nextName = event.target.value;

    setName(nextName);
    setErrors((currentErrors) =>
      updateFieldError(currentErrors, "name", validateName(nextName)),
    );
  }

  function handleAssignmentChange(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.target.files?.[0] ?? null;

    setAssignment(nextFile);
    setSubmission(null);
    setFormError(null);
    setErrors((currentErrors) =>
      updateFieldError(
        currentErrors,
        "assignment",
        validateAssignment(nextFile),
      ),
    );
  }

  function clearAssignment() {
    setAssignment(null);
    setFileInputKey((currentKey) => currentKey + 1);
    setSubmission(null);
    setFormError(null);
    setErrors((currentErrors) =>
      updateFieldError(currentErrors, "assignment", undefined),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const submittedName = String(formData.get("name") ?? "");
    const submittedAssignment = getSubmittedAssignment(
      formData.get("assignment"),
    );
    const nextAssignment = submittedAssignment ?? assignment;
    const nextErrors = validateForm(submittedName, nextAssignment);

    setName(submittedName);
    setAssignment(nextAssignment);
    setErrors(nextErrors);
    setSubmission(null);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0 || !nextAssignment) {
      return;
    }

    const body = new FormData();
    body.append("name", submittedName.trim());
    body.append("assignment", nextAssignment);

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        body,
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: FormErrors;
        submission?: SubmissionResult;
      };

      if (!response.ok || !payload.submission) {
        setErrors(payload.fieldErrors ?? {});
        setFormError(
          payload.error ??
            "The submission could not be graded right now. Try again.",
        );
        return;
      }

      setSubmission(payload.submission);
      setName("");
      setAssignment(null);
      setFileInputKey((currentKey) => currentKey + 1);
    } catch {
      setFormError("The network request failed. Check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full border-primary/20 bg-card/90 shadow-2xl shadow-black/30">
      <CardHeader className="border-border/70 border-b">
        <CardTitle className="text-lg">Submit assignment</CardTitle>
        <CardDescription>
          {assignmentTitle}. Upload one {acceptedAssignmentFileLabel}. Maximum
          size: {formatFileSize(maxAssignmentFileSizeBytes)}.
        </CardDescription>
      </CardHeader>
      <form noValidate onSubmit={handleSubmit}>
        <CardContent className="space-y-5">
          {hasErrors || formError ? (
            <Alert
              variant="destructive"
              className="border-destructive/30 bg-destructive/10"
            >
              <CircleAlert data-icon="inline-start" />
              <AlertTitle>Check the submission</AlertTitle>
              <AlertDescription>
                {formError ?? "Fix the highlighted fields before submitting."}
              </AlertDescription>
            </Alert>
          ) : null}

          {submission ? (
            <div
              className="space-y-5 rounded-lg border border-primary/25 bg-primary/10 p-4"
              aria-live="polite"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-primary">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    Submission saved and graded
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {submission.fileName} for {submission.studentName}
                  </p>
                </div>
                <div className="rounded-lg bg-background/80 px-4 py-3 text-right ring-1 ring-primary/20">
                  <p className="text-2xl font-semibold leading-none">
                    {submission.score}/{submission.maxScore}
                  </p>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    Grade {submission.letterGrade}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-6 text-muted-foreground">
                {submission.summary}
              </p>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm font-medium">Strengths</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                    {submission.strengths.map((strength) => (
                      <li key={strength}>{strength}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-sm font-medium">Next steps</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                    {submission.improvements.map((improvement) => (
                      <li key={improvement}>{improvement}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border bg-background/65">
                {submission.criteria.map((criterion) => (
                  <div
                    key={criterion.name}
                    className="grid gap-2 border-border/70 border-t p-3 text-sm first:border-t-0 sm:grid-cols-[1fr_auto]"
                  >
                    <div>
                      <p className="font-medium">{criterion.name}</p>
                      <p className="mt-1 text-muted-foreground">
                        {criterion.feedback}
                      </p>
                    </div>
                    <p className="font-mono text-muted-foreground">
                      {criterion.score}/{criterion.maxScore}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor={nameId}>Name</Label>
            <Input
              id={nameId}
              name="name"
              autoComplete="name"
              value={name}
              disabled={isSubmitting}
              onBlur={handleNameBlur}
              onChange={handleNameChange}
              placeholder="Jane Smith"
              required
              minLength={2}
              maxLength={80}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={getDescribedBy(
                nameHintId,
                errors.name && nameErrorId,
              )}
              className="h-10 bg-background/70"
            />
            <p id={nameHintId} className="text-sm text-muted-foreground">
              Use the name your instructor expects to see.
            </p>
            {errors.name ? (
              <p id={nameErrorId} className="text-sm text-destructive">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor={assignmentId}>Assignment file</Label>
            <Input
              key={fileInputKey}
              id={assignmentId}
              name="assignment"
              type="file"
              accept={acceptedAssignmentFileInput}
              required
              disabled={isSubmitting}
              onChange={handleAssignmentChange}
              aria-invalid={Boolean(errors.assignment)}
              aria-describedby={getDescribedBy(
                assignmentHintId,
                errors.assignment && assignmentErrorId,
              )}
              className={cn(
                "h-12 cursor-pointer bg-background/70 py-2.5 file:mr-3 file:cursor-pointer",
                errors.assignment && "border-destructive",
              )}
            />
            <p id={assignmentHintId} className="text-sm text-muted-foreground">
              {acceptedAssignmentFileLabel};{" "}
              {formatFileSize(maxAssignmentFileSizeBytes)} maximum.
            </p>
            {errors.assignment ? (
              <p id={assignmentErrorId} className="text-sm text-destructive">
                {errors.assignment}
              </p>
            ) : null}

            {assignment ? (
              <div className="flex items-center gap-3 rounded-lg border bg-background/60 p-3">
                <FileText
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {assignment.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(assignment.size)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={clearAssignment}
                  disabled={isSubmitting}
                  aria-label="Remove selected file"
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </div>
        </CardContent>
        <CardFooter className="mt-5 justify-end border-border/70 border-t bg-muted/25">
          <Button
            type="submit"
            className="h-10 w-full sm:w-auto"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <LoaderCircle
                data-icon="inline-start"
                className="animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Upload data-icon="inline-start" aria-hidden="true" />
            )}
            {isSubmitting ? "Grading..." : "Submit assignment"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
