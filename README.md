# Workshop Demo

A Next.js workshop app for submitting a beginner HTML assignment, storing the upload, grading it with the OpenAI API, and reviewing saved submissions from Neon.

Live app: [workshop-demo-sage.vercel.app](https://workshop-demo-sage.vercel.app)

## Features

- Dark mode assignment workspace built with Next.js App Router and shadcn/ui primitives.
- Frontend and backend validation for student name and `.html` / `.htm` uploads.
- Vercel Blob storage for private assignment files.
- Neon Postgres storage for submission records, grading status, scores, and rubric feedback.
- Async grading flow: submissions are saved as `pending`, the API returns quickly, and grading runs after the response.
- OpenAI Responses API grading with structured rubric output.
- Compact submissions dashboard with pagination, 30-second cache revalidation, and detail pages for full feedback.
- Resend email notification after each saved submission.

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- shadcn/ui
- OpenAI API
- Vercel Blob
- Neon Postgres
- Resend
- Biome

## Getting Started

Install dependencies:

```bash
npm install
```

Create a local env file:

```bash
cp .env.example .env.local
```

Fill in the required values in `.env.local`.

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | Server-side OpenAI API key used by the grader. |
| `OPENAI_GRADING_MODEL` | Yes | Model used for rubric grading. Defaults in examples to `gpt-5.4-mini`. |
| `BLOB_READ_WRITE_TOKEN` | Yes | Vercel Blob token for storing uploaded HTML files. |
| `DATABASE_URL` | Yes | Neon Postgres connection string. |
| `RESEND_API_KEY` | Yes | Resend API key for submission notifications. |
| `SUBMISSION_NOTIFICATION_EMAIL` | Yes | Email address that receives submission notifications. |
| `RESEND_FROM_EMAIL` | Yes | Sender address. Use `onboarding@resend.dev` for Resend testing or a verified domain sender for production. |

Do not commit `.env`, `.env.local`, or any real secret values.

## Assignment Flow

1. The student enters their name and uploads an HTML file.
2. The API validates the form payload and source file.
3. The file is uploaded privately to Vercel Blob.
4. A `pending` submission record is inserted into Neon.
5. The API responds immediately with a submission detail URL.
6. A background task sends the notification email and grades the HTML source with OpenAI.
7. The submission row is updated to `graded` or `failed`.

## Routes

- `/` - assignment instructions and submission form.
- `/api/submissions` - multipart form submission endpoint.
- `/submissions` - paginated submission dashboard.
- `/submissions/[id]` - full submission detail and rubric feedback.

## Database Notes

The app creates or updates the `submissions` table at runtime for workshop convenience. The table includes:

- Blob metadata for the uploaded file.
- `status` values: `pending`, `grading`, `graded`, `failed`.
- Nullable grade fields so pending submissions can be saved before grading.
- JSONB columns for strengths, improvements, missing requirements, rubric criteria, and raw grade output.
- `submissions_created_at_idx` on `created_at DESC` for the dashboard query.

For a long-lived production app, move this schema setup into explicit migrations.

## Scripts

```bash
npm run dev      # Start local development
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run Biome checks
npm run format   # Format files with Biome
```

## Deployment

The project is configured for Vercel. Set all required environment variables in Vercel for Production, Preview, and Development, then deploy:

```bash
vercel deploy --prod
```

Uploads are stored in Vercel Blob, records are stored in Neon, and email is sent through Resend.
