export const assignmentTitle = "Elementary HTML: My Favorite Place";

export const acceptedAssignmentFileInput = ".html,.htm";
export const acceptedAssignmentFileLabel = "HTML file (.html or .htm)";
export const maxAssignmentFileSizeBytes = 512 * 1024;

export const assignmentInstructions = [
  "Create a single HTML file named favorite-place.html.",
  "Build a page about a favorite place, real or imagined.",
  "Use only HTML. CSS is optional and JavaScript is not required.",
  "Submit the completed HTML file with this form.",
];

export const assignmentRequirements = [
  "Include <!doctype html>, html, head, title, and body elements.",
  "Add one h1 heading that clearly names the place.",
  "Write at least two paragraphs of original description.",
  "Include one ordered or unordered list with at least three items.",
  "Include one link with a valid href and descriptive link text.",
  "Include one image element with src and meaningful alt text.",
  "Use main and at least one section element to organize the page.",
  "Indent nested elements so the source is easy to read.",
];

export const rubricCriteria = [
  {
    name: "Document structure",
    maxScore: 20,
    description:
      "Uses a complete HTML document structure with doctype, html, head, title, and body.",
  },
  {
    name: "Page content",
    maxScore: 20,
    description:
      "Includes a clear h1, at least two useful paragraphs, and content that fits the topic.",
  },
  {
    name: "Lists and links",
    maxScore: 15,
    description:
      "Includes a list with at least three items and a descriptive link with a valid href.",
  },
  {
    name: "Image accessibility",
    maxScore: 15,
    description:
      "Includes an image with a src and meaningful alt text that supports the page.",
  },
  {
    name: "Semantic organization",
    maxScore: 15,
    description:
      "Uses main and section elements appropriately to organize the page.",
  },
  {
    name: "Readability and nesting",
    maxScore: 15,
    description:
      "Uses readable indentation, sensible nesting, and avoids broken or stray markup.",
  },
] as const;

export const rubricTotal = rubricCriteria.reduce(
  (total, criterion) => total + criterion.maxScore,
  0,
);

export type RubricCriterionName = (typeof rubricCriteria)[number]["name"];

const acceptedExtensions = new Set(["html", "htm"]);
const acceptedContentTypes = new Set([
  "",
  "application/octet-stream",
  "text/html",
]);

export function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function isAcceptedAssignmentFile(fileName: string, contentType = "") {
  const extension = fileName.split(".").pop()?.toLowerCase();

  return (
    Boolean(extension && acceptedExtensions.has(extension)) &&
    acceptedContentTypes.has(contentType.toLowerCase())
  );
}
