import { Resend } from "resend";

let resend: Resend | null = null;

function getResend() {
  if (!resend) {
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured.");
    }

    resend = new Resend(process.env.RESEND_API_KEY);
  }

  return resend;
}

function getNotificationEmail() {
  if (!process.env.SUBMISSION_NOTIFICATION_EMAIL) {
    throw new Error("SUBMISSION_NOTIFICATION_EMAIL is not configured.");
  }

  return process.env.SUBMISSION_NOTIFICATION_EMAIL;
}

function getFromEmail() {
  return (
    process.env.RESEND_FROM_EMAIL ?? "Workshop Demo <onboarding@resend.dev>"
  );
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendSubmissionNotification({
  submissionId,
  studentName,
  fileName,
  submissionUrl,
}: {
  submissionId: string;
  studentName: string;
  fileName: string;
  submissionUrl: string;
}) {
  const safeStudentName = escapeHtml(studentName);
  const safeFileName = escapeHtml(fileName);
  const safeSubmissionUrl = escapeHtml(submissionUrl);
  const safeSubmissionId = escapeHtml(submissionId);
  const { error } = await getResend().emails.send(
    {
      from: getFromEmail(),
      to: getNotificationEmail(),
      subject: `New assignment submission from ${studentName}`,
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111827">
          <h1 style="font-size:20px;margin:0 0 16px">New assignment submission</h1>
          <p><strong>Student:</strong> ${safeStudentName}</p>
          <p><strong>File:</strong> ${safeFileName}</p>
          <p><strong>Status:</strong> Saved. Grading is running in the background.</p>
          <p><strong>Submission ID:</strong> <code>${safeSubmissionId}</code></p>
          <p>
            <a href="${safeSubmissionUrl}" style="color:#0f766e">View submission details</a>
          </p>
        </div>
      `,
      text: [
        "New assignment submission",
        `Student: ${studentName}`,
        `File: ${fileName}`,
        "Status: Saved. Grading is running in the background.",
        `Submission ID: ${submissionId}`,
        `View submission details: ${submissionUrl}`,
      ].join("\n"),
    },
    {
      headers: {
        "Idempotency-Key": `submission-notification-${submissionId}`,
      },
    },
  );

  if (error) {
    throw new Error(
      typeof error.message === "string"
        ? error.message
        : "Resend failed to send the notification email.",
    );
  }
}
