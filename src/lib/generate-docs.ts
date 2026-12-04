import type { Job } from "@/lib/job";
import type { Profile, TailoredDocs } from "./types";

function firstName(fullName: string) {
  return fullName.trim().split(/\s+/)[0] || "Candidate";
}

function extractSkills(resume: string): string[] {
  const hay = resume.toLowerCase();
  const catalog = [
    "python",
    "javascript",
    "typescript",
    "react",
    "node",
    "sql",
    "java",
    "go",
    "figma",
    "excel",
    "swift",
    "kotlin",
    "aws",
    "docker",
    "machine learning",
    "data analysis",
    "product management",
    "ui design",
    "copywriting",
    "growth",
  ];
  const found = catalog.filter((skill) => hay.includes(skill));
  return found.length > 0 ? found.slice(0, 6) : ["collaboration", "fast learning", "shipping"];
}

function extractSchoolish(resume: string): string {
  const match = resume.match(
    /(university|college|institute|school)[^\n.]{0,60}/i,
  );
  if (match) return match[0].trim();
  return "your school";
}

function bulletsForJob(job: Job, skills: string[], resume: string): string[] {
  const lower = resume.toLowerCase();
  const hasProject = /project|built|shipped|launched|created/i.test(resume);
  const roleNoun =
    job.type === "internship"
      ? "intern"
      : job.type === "new-grad"
        ? "new grad"
        : job.type === "help"
          ? "local help / volunteer"
          : "early-career";

  return [
    `Tailored for ${job.company} ${job.title}: emphasize ${skills.slice(0, 3).join(", ")} against their stack.`,
    hasProject
      ? `Lead with a shipped project that maps to “${job.requirements[0] ?? "core requirements"}.” Quantify impact if you can.`
      : `Add one concrete project or class build that proves you can do ${job.tags[0] ?? roleNoun} work.`,
    `Mirror language from the JD — especially ${job.requirements[1] ?? job.tags.join(" / ")} — without copying it verbatim.`,
    lower.includes("lead") || lower.includes("mentor")
      ? "Keep the leadership signal, but make it outcome-first for an entry bar."
      : "Show initiative: clubs, open source, freelance, or campus org wins count.",
  ];
}

export function generateTailoredDocs(profile: Profile, job: Job): TailoredDocs {
  const name = profile.name.trim() || "Your Name";
  const skills = extractSkills(profile.resumeText);
  const school = extractSchoolish(profile.resumeText);
  const bullets = bulletsForJob(job, skills, profile.resumeText);
  const locationLine = job.remote
    ? `${job.location} · remote-friendly`
    : job.location;

  const resume = `${name.toUpperCase()}
${profile.locationPref || "Open to relocate"} · targeting ${job.title}

SUMMARY
${roleSummary(profile, job, skills)}

SKILLS
${skills.map((s) => s.replace(/\b\w/g, (c) => c.toUpperCase())).join(" · ")}

EXPERIENCE / PROJECTS
• ${bullets[0]}
• ${bullets[1]}
• ${bullets[2]}

EDUCATION
• ${school} — highlight coursework that maps to ${job.tags.slice(0, 2).join(" + ") || "this role"}

WHY THIS VERSION
Rewritten for ${job.company}'s ${job.title} (${locationLine}). Keep your truth; just aim the beam.`;

  const coverLetter = `Hi ${job.company} team —

I'm ${firstName(name)}, and I'm applying for the ${job.title} role (${locationLine}). ${profile.interests.length ? `I've been leaning into ${profile.interests.slice(0, 2).join(" + ")},` : "I've been hunting for a first role that doesn't feel like homework,"} and ${job.company} is one of the places that actually matches.

${job.snippet}

A few receipts from my side:
• ${bullets[1]}
• ${bullets[2]}
• I'm based around ${profile.locationPref || "wherever the work is"} and ${workStyleLine(profile)}.

I don't need you to believe in potential forever — give me a scoped problem and I'll ship. Happy to share a portfolio / GitHub / whatever helps you decide fast.

Thanks for reading,
${name}`;

  const checklist = [
    `Open the official ${job.company} careers page (linked below) — apply there, not via LinkedIn Easy Apply bots.`,
    "Paste the tailored resume into their form or upload as PDF (export from a doc once you're happy).",
    "Drop the cover letter in the message / additional info field if they have one.",
    `Answer role questions using JD language: ${job.requirements.slice(0, 2).join("; ")}.`,
    "Double-check work auth / start date / graduation year before submit.",
    "Screenshot confirmation + mark Submitted in your FirstOffer tracker.",
  ];

  return {
    resume,
    coverLetter,
    checklist,
    generatedAt: new Date().toISOString(),
  };
}

function roleSummary(profile: Profile, job: Job, skills: string[]) {
  const interestBit =
    profile.interests.length > 0
      ? profile.interests.slice(0, 2).join(" and ")
      : job.tags.slice(0, 2).join(" and ");
  return `${firstName(profile.name)} is hunting a ${job.type.replace("-", " ")} role focused on ${interestBit}. Strongest signals: ${skills.slice(0, 3).join(", ")}. Rewritten to match ${job.company}'s bar without inventing experience.`;
}

function workStyleLine(profile: Profile) {
  switch (profile.workStyle) {
    case "remote":
      return "I'm optimized for remote";
    case "hybrid":
      return "hybrid is ideal";
    case "onsite":
      return "I'm down to be onsite";
    default:
      return "I'm flexible on remote vs onsite";
  }
}
