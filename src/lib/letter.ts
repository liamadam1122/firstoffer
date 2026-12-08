import { unitWord } from "@/lib/distance";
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

/** Their words, the way someone would actually say it. */
function hobbyLine(text: string): string {
  const value = oneLine(text).replace(/[.!?]+$/, "");
  if (!value) return "";
  if (/^i\b/i.test(value)) return sentence(value);
  const years = value.match(/^(.*?)\s+for\s+(\d+)\s+years?$/i);
  if (years) {
    const thing = years[1].charAt(0).toLowerCase() + years[1].slice(1);
    return `I’ve been ${thing} for ${years[2]} years.`;
  }
  const rest = value.charAt(0).toLowerCase() + value.slice(1);
  return `I’m into ${rest}.`;
}

/** The role name, without the pay and shift notes packed after a bar. */
function shortTitle(title: string): string {
  const lead = title.split(/\s*[|•]\s*/)[0]?.trim() || title;
  return lead.length > 70 ? `${lead.slice(0, 67).trim()}…` : lead;
}

function doneLine(text: string): string {
  return sentence(text);
}

/**
 * A short note from the form, the way a teen would write it.
 * Pay, other employers, and other jobs stay out. Empty answers stay out.
 */
export function writeLetter(
  profile: Profile,
  job: Pick<Job, "title" | "company">,
): { subject: string; body: string } {
  const name = oneLine(profile.name);
  const title = shortTitle(oneLine(job.title));
  const company = oneLine(job.company);
  const city = oneLine(profile.locationPref);
  const place = city.split(",")[0]?.trim().toLowerCase() ?? "";
  const namedEmployer =
    Boolean(company) &&
    company.toLowerCase() !== title.toLowerCase() &&
    company.toLowerCase() !== place;

  const blocks: string[] = ["Hi,", ""];
  const who = name ? `I’m ${name}. ` : "";
  const ask = namedEmployer
    ? `I saw the ${title} opening at ${company} and I want to apply.`
    : `I saw the ${title} opening and I want to apply.`;
  blocks.push(`${who}${ask}`, "");

  const hobby = hobbyLine(profile.hobbies || "");
  if (hobby) blocks.push(hobby, "");

  const done = doneLine(profile.resumeText || "");
  if (done) blocks.push(done, "");

  const distance =
    typeof profile.maxDistance === "number" && profile.maxDistance > 0
      ? profile.maxDistance
      : null;
  const unit = profile.distanceUnit;
  const far = distance && unit ? `about ${distance} ${unitWord(distance, unit)}` : "";
  if (city && far) {
    blocks.push(`I’m in ${city}, and ${far.replace(/^about /, "")} is fine for me.`, "");
  } else if (city) {
    blocks.push(`I’m in ${city}.`, "");
  } else if (far) {
    const lead = far.replace(/^about /, "");
    const sentenceLead = lead.charAt(0).toUpperCase() + lead.slice(1);
    blocks.push(`${sentenceLead} is fine for me.`, "");
  }

  if (name) blocks.push("Thanks,", name);

  const subject = (namedEmployer ? `${title} at ${company}` : title).slice(0, 140);
  return {
    subject,
    body: blocks.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
  };
}
