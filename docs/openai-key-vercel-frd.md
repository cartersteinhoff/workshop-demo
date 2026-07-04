# FRD: OpenAI Key Configuration Remediation

## Summary

Ensure the Workshop Demo application has a valid server-side OpenAI API key available in local development and Vercel deployments without exposing or committing secret values.

## Background

The application grades submitted HTML assignments through the OpenAI Responses API. Local search found OpenAI configuration references in the project and real environment values in ignored env files. The project is also linked to Vercel, so deployment behavior depends on Vercel environment variables as well as local `.env*` files.

## Goals

- Confirm where `OPENAI_API_KEY` and `OPENAI_GRADING_MODEL` are configured locally.
- Confirm whether Vercel has the required OpenAI variables for Production, Preview, and Development.
- Confirm whether the project already has a suitable GitHub repository, or create and connect a new one.
- Keep real secret values out of git, logs, terminal output, documentation, and final reporting.
- Make the minimum configuration changes needed for local and deployed grading to work.
- Leave a repeatable verification path for future workshop setup.

## Non-Goals

- Rotate the OpenAI API key unless the current key is missing, invalid, or exposed in a tracked file.
- Replace the OpenAI Responses API implementation.
- Change the grading rubric or model selection behavior beyond environment configuration.
- Rework unrelated Vercel, Neon, Blob, or Resend configuration.

## Users

- Workshop maintainer who configures the project locally and on Vercel.
- Workshop participant or reviewer who submits HTML assignments and expects grading to complete.
- Developer running the app locally for demos or debugging.

## Functional Requirements

1. The project must define `OPENAI_API_KEY` only in ignored local files or Vercel-managed environment variables.
2. The project must continue to expose `OPENAI_API_KEY=` as an empty placeholder in `.env.example`.
3. The project must define `OPENAI_GRADING_MODEL` locally and in Vercel, or rely on the existing server-side default where appropriate.
4. The deployed Vercel project must have `OPENAI_API_KEY` available to Production deployments.
5. Preview and Development Vercel environments must be checked and configured if workshop preview deployments or `vercel dev` are expected to grade submissions.
6. Verification must confirm that no tracked file contains a real OpenAI key-shaped value.
7. Verification must confirm that the app code reads the key only from `process.env.OPENAI_API_KEY`.
8. Any CLI output or documentation must mask the API key value.

## Vercel CLI Requirements

1. Use the linked project in `.vercel/project.json` unless inspection shows it targets the wrong Vercel project.
2. Use `vercel env ls` to inspect whether required OpenAI variables exist before adding or changing them.
3. Use `vercel env add OPENAI_API_KEY --sensitive` or the safest available equivalent when creating the secret.
4. Avoid `vercel env pull .env.local --yes` unless overwriting local env values is intentional, because it replaces the entire file.
5. If pulling env vars is needed, preserve any local-only values before the pull and restore them afterward.

## GitHub Repository Requirements

1. Inspect the local git remotes before creating a repository.
2. If no suitable remote repository exists, create a new GitHub repository for the project.
3. If creating an additional repository, preserve any existing `origin` remote and add the new repository as a separate named remote unless the maintainer explicitly requests replacing `origin`.
4. Do not push ignored env files or secret values to the repository.
5. If a suitable repository already exists, document its owner, name, visibility, and remote URL instead of creating a duplicate.

## Acceptance Criteria

- `OPENAI_API_KEY` is present in local ignored env configuration or documented as intentionally absent.
- Vercel has `OPENAI_API_KEY` configured for the required deployment targets.
- The project is connected to the intended GitHub repository, or the required new repository name/owner is identified as a blocking decision.
- `.env.example` contains only placeholders and no real secret.
- A repository search excluding dependencies and build output finds no tracked OpenAI key value.
- `npm run lint` and `npm run build` pass, or any failures are documented as unrelated to OpenAI key configuration.
- Final reporting includes locations and status only, with no raw secret values.

## Risks

- `.env` is ignored locally, but if it was previously committed in another branch or remote, the key may need rotation.
- `vercel env pull` can overwrite local secrets and workshop-specific overrides.
- Adding a key only to Production will not fix Preview deployments.
- If the key is invalid or account-limited, configuration can look correct while grading still fails at runtime.

## Verification Plan

1. Search the repository for OpenAI key-shaped values while excluding `node_modules`, `.next`, and build output.
2. Check git tracking state for `.env` and `.env.local`.
3. Inspect Vercel project linkage.
4. List Vercel OpenAI environment variables by target.
5. Inspect local git remotes and GitHub repository metadata.
6. Create or confirm the GitHub repository and remote.
7. Add missing variables only if needed, keeping values masked.
8. Run local lint and production build.
9. Summarize the resulting configuration and any remaining manual follow-up.
