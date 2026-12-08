import type { Job } from "@/lib/job";
import type { Profile } from "@/lib/types";

function oneLine(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

function sentence(text: string): string {
  const value = oneLine(text);
  if (!value) return "";
  const lead = value.charAt(0).toUpperCase() + value.slice(1);
  return /[.!?]$/.test(lead) ? lead : `${lead}.`;
}

/** Their words, as a line a person would actually write. */
function hobbyLine(text: string): string {
  const value = oneLine(text).replace(/[.!?]+$/, "");
  if (!value) return "";
  if (/^i\b/i.test(value)) return sentence(value);
  const rest = value.charAt(0).toLowerCase() + value.slice(1);
  return `I like ${rest}.`;
}

function doneLine(text: string): string {
  return sentence(text);
}

/**
 * A short application letter from the form.
 * Pay, other employers, and other jobs are left out. Empty answers are left out.
 */
export function writeLetter(
  profile: Profile,
  job: Pick<Job, "title" | "company">,
): { subject: string; body: string } {
  const name = oneLine(profile.name);
  const title = oneLine(job.title);
  const company = oneLine(job.company);
  const blocks: string[] = ["Hi,", ""];
  const who = name ? `I’m ${name}.` : "";
  const ask = `I’d like to apply for the ${title} job at ${company}.`;
  blocks.push([who, ask].filter(Boolean).join(" "), "");

  const hobby = hobbyLine(profile.hobbies || "");
  if (hobby) blocks.push(hobby, "");

  const done = doneLine(profile.resumeText || "");
  if (done) blocks.push(done, "");

  const city = oneLine(profile.locationPref);
  const minutes =
    typeof profile.maxMinutes === "number" && profile.maxMinutes > 0
      ? profile.maxMinutes
      : null;
  if (city && minutes) {
    blocks.push(`I live in ${city}, and I can travel about ${minutes} minutes.`, "");
  } else if (city) {
    blocks.push(`I live in ${city}.`, "");
  } else if (minutes) {
    blocks.push(`I can travel about ${minutes} minutes.`, "");
  }

  if (name) blocks.push(name);

  const subject = `Applying for ${title}`.slice(0, 140);
  return {
    subject,
    body: blocks.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
  };
}
