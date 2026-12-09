import { unitWord } from "@/lib/distance";
import type { Job } from "@/lib/job";
import type { Profile } from "@/lib/types";

function oneLine(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

function sentence(text: string): string {
  const value = oneLine(text).replace(/\bi\b/g, "I");
  if (!value) return "";
  const lead = value.charAt(0).toUpperCase() + value.slice(1);
  return /[.!?]$/.test(lead) ? lead : `${lead}.`;
}

function cityName(label: string): string {
  return label.split(",")[0]?.trim() ?? "";
}

/** The role name, without the pay and shift notes packed after a bar. */
function shortTitle(title: string): string {
  const lead = title.split(/\s*[|•]\s*/)[0]?.trim() || title;
  return lead.length > 70 ? `${lead.slice(0, 67).trim()}…` : lead;
}

function pastVerb(word: string): boolean {
  return /(?:ed|en)$/i.test(word) && word.length > 3;
}

function gerund(word: string): boolean {
  return /ing$/i.test(word) && word.length > 4;
}

/**
 * Their hobby, said the way they said it.
 * A past-tense verb stays a verb. A bare extra noun stays a noun.
 */
function hobbyLine(text: string): string {
  const value = oneLine(text).replace(/[.!?]+$/, "");
  if (!value) return "";
  if (/\b(hate|hates|hated|don't|dont|do not|can't|cannot|never|not)\b/i.test(value)) {
    return sentence(value);
  }
  if (/^i\b/i.test(value) && !/\balso\b/i.test(value)) return sentence(value);

  const parts = value
    .split(/\s*(?:\.|;)\s*|\s+\balso\b\s+/i)
    .map((part) => part.trim())
    .filter(Boolean);

  return parts
    .map((part) => {
      part = part.replace(/^also\s+/i, "").trim();
      if (!part) return "";
      const years = part.match(/^(.*?)\s*,?\s+for\s+(.+)$/i);
      if (years && /\d|few|couple|year/i.test(years[2])) {
        const thing = years[1].trim();
        const span = years[2].replace(/[.!?]+$/, "").trim();
        const thingL = thing.charAt(0).toLowerCase() + thing.slice(1);
        const first = thing.split(/\s+/)[0] ?? "";
        if (pastVerb(first)) return `I’ve ${thingL} for ${span}.`;
        if (gerund(first)) return `I’ve been ${thingL} for ${span}.`;
        return sentence(`${thing} for ${span}`);
      }
      if (/^[a-z][a-z\s'-]{0,32}$/i.test(part) && part.split(/\s+/).length <= 3) {
        const noun = part.charAt(0).toUpperCase() + part.slice(1);
        return parts.length > 1 ? `${noun}, too.` : sentence(part);
      }
      return sentence(part);
    })
    .filter(Boolean)
    .join(" ");
}

function doneLine(text: string): string {
  const value = oneLine(text);
  if (!value) return "";
  const fixed = sentence(value);
  if (/^I\b/.test(fixed)) return fixed;
  if (/^(Worked|Played|Ran|Made|Helped|Cooked|Served|Baked|Babysat)\b/.test(fixed)) {
    return `I ${fixed.charAt(0).toLowerCase()}${fixed.slice(1)}`;
  }
  return fixed;
}

/**
 * A short note from what they typed.
 * Pay, other employers, and other jobs stay out. Empty answers stay out.
 */
export function writeLetter(
  profile: Profile,
  job: Pick<Job, "title" | "company" | "location">,
): { subject: string; body: string } {
  const name = oneLine(profile.name);
  const title = shortTitle(oneLine(job.title));
  const company = oneLine(job.company);
  const city = cityName(oneLine(profile.locationPref));
  const place = city.toLowerCase();
  const jobPlace = cityName(oneLine(job.location || "")).toLowerCase();
  const namedEmployer =
    Boolean(company) &&
    company.toLowerCase() !== title.toLowerCase() &&
    company.toLowerCase() !== place &&
    company.toLowerCase() !== jobPlace;

  const blocks: string[] = ["Hi,", ""];
  const who = name ? `I’m ${name}. ` : "";
  const ask = namedEmployer
    ? `I want the ${title} job at ${company}.`
    : `I want the ${title} job.`;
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
  if (city && distance && unit) {
    blocks.push(`I live in ${city}. I can travel ${distance} ${unitWord(distance, unit)}.`, "");
  } else if (city) {
    blocks.push(`I live in ${city}.`, "");
  } else if (distance && unit) {
    blocks.push(`I can travel ${distance} ${unitWord(distance, unit)}.`, "");
  }

  if (name) blocks.push("Thanks,", name);

  const subject = (namedEmployer ? `${title} at ${company}` : title).slice(0, 140);
  return {
    subject,
    body: blocks.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
  };
}
