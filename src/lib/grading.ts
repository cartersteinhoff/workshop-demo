import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";

import {
  assignmentRequirements,
  assignmentTitle,
  type RubricCriterionName,
  rubricCriteria,
  rubricTotal,
} from "@/lib/assignment";

const rubricCriterionNames = rubricCriteria.map(
  (criterion) => criterion.name,
) as [RubricCriterionName, ...RubricCriterionName[]];

const rawGradeSchema = z.object({
  summary: z.string().min(1).max(700),
  strengths: z.array(z.string().min(1).max(180)).min(1).max(4),
  improvements: z.array(z.string().min(1).max(180)).min(1).max(4),
  missingRequirements: z.array(z.string().min(1).max(180)).max(8),
  criteria: z
    .array(
      z.object({
        name: z.enum(rubricCriterionNames),
        score: z.number().int().min(0),
        feedback: z.string().min(1).max(280),
        evidence: z.string().min(1).max(220),
      }),
    )
    .length(rubricCriteria.length),
});

export type GradeResult = {
  score: number;
  maxScore: number;
  letterGrade: string;
  passed: boolean;
  summary: string;
  strengths: string[];
  improvements: string[];
  missingRequirements: string[];
  criteria: Array<{
    name: RubricCriterionName;
    score: number;
    maxScore: number;
    feedback: string;
    evidence: string;
  }>;
};

let openai: OpenAI | null = null;

function getOpenAI() {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured.");
    }

    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  return openai;
}

function clampScore(score: number, maxScore: number) {
  return Math.min(maxScore, Math.max(0, Math.round(score)));
}

function getLetterGrade(score: number) {
  if (score >= 90) {
    return "A";
  }

  if (score >= 80) {
    return "B";
  }

  if (score >= 70) {
    return "C";
  }

  if (score >= 60) {
    return "D";
  }

  return "F";
}

function normalizeGrade(rawGrade: z.infer<typeof rawGradeSchema>): GradeResult {
  const rawCriteriaByName = new Map(
    rawGrade.criteria.map((criterion) => [criterion.name, criterion]),
  );
  const criteria = rubricCriteria.map((rubricCriterion) => {
    const rawCriterion = rawCriteriaByName.get(rubricCriterion.name);

    return {
      name: rubricCriterion.name,
      score: clampScore(rawCriterion?.score ?? 0, rubricCriterion.maxScore),
      maxScore: rubricCriterion.maxScore,
      feedback:
        rawCriterion?.feedback ??
        "The grader did not return feedback for this criterion.",
      evidence: rawCriterion?.evidence ?? "No evidence cited.",
    };
  });
  const score = criteria.reduce(
    (total, criterion) => total + criterion.score,
    0,
  );

  return {
    score,
    maxScore: rubricTotal,
    letterGrade: getLetterGrade(score),
    passed: score >= 70,
    summary: rawGrade.summary,
    strengths: rawGrade.strengths,
    improvements: rawGrade.improvements,
    missingRequirements: rawGrade.missingRequirements,
    criteria,
  };
}

export async function gradeHtmlAssignment({
  studentName,
  htmlSource,
}: {
  studentName: string;
  htmlSource: string;
}) {
  const rubricText = rubricCriteria
    .map(
      (criterion) =>
        `- ${criterion.name} (${criterion.maxScore} points): ${criterion.description}`,
    )
    .join("\n");
  const requirementsText = assignmentRequirements
    .map((requirement) => `- ${requirement}`)
    .join("\n");
  const response = await getOpenAI().responses.parse({
    model: process.env.OPENAI_GRADING_MODEL ?? "gpt-5.4-mini",
    input: [
      {
        role: "system",
        content:
          "You grade beginner HTML assignments. Grade only the submitted source code. Do not execute scripts, fetch external resources, follow links, or assume missing code exists. Award partial credit based on the rubric and cite brief evidence from the source.",
      },
      {
        role: "user",
        content: `Assignment: ${assignmentTitle}

Student: ${studentName}

Requirements:
${requirementsText}

Rubric:
${rubricText}

Return exactly one criterion result for each rubric criterion. Do not penalize missing CSS or JavaScript.

Submitted HTML source:
\`\`\`html
${htmlSource}
\`\`\``,
      },
    ],
    text: {
      format: zodTextFormat(rawGradeSchema, "html_assignment_grade"),
    },
  });

  if (!response.output_parsed) {
    throw new Error("OpenAI did not return a parseable grade.");
  }

  return normalizeGrade(response.output_parsed);
}
