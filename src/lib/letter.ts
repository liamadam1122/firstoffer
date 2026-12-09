import { unitWord } from "@/lib/distance";
import type { Job } from "@/lib/job";
import type { Profile } from "@/lib/types";

/** Bracket blanks the person fills before sending from their own email. */
export const LETTER_BLANKS = [
  {
    token: "[your phone number]",
    label: "your phone number",
    hint: "A number they can text or call.",
  },
  {
    token: "[days and hours you can work]",
    label: "days and hours you can work",
    hint: "When you are free for this job.",
  },
  {
    token: "[one short reason you want this job]",
    label: "one short reason you want this job",
    hint: "One sentence about this role, not a hobby list.",
  },
] as const;

const FOOD =
  /\b(cook|cooking|baked?|baking|baker|bakery|barista|cafe|café|coffee|food|kitchen|restaurant|server|waiter|waitress|dish|host|hostess|crepe|deli|sandwich|snack|concession|cater)\b/i;
const SHOPS =
  /\b(shop|retail|cashier|store|stock|grocery|supermarket|sales associate|merchandis|customer service|counter)\b/i;
const BIKES = /\b(bike|bicycle|cycling|courier|delivery|fiets|bezorg)\b/i;
const PEOPLE =
  /\b(babysit|childcare|tutor|teaching|host|customer|guest|people|camp|counselor)\b/i;
const OUTDOORS = /\b(dog walk|kennel|outdoor|garden|park|lifeguard)\b/i;
const SPORTS_ONLY =
  /\b(soccer|football|basketball|tennis|baseball|hockey|volleyball|track|gym|yoga|climbing)\b/i;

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

/** The role name, without pay notes or a workplace already named as the company. */
function shortTitle(title: string, company = ""): string {
  let lead = title.split(/\s*[|•]\s*/)[0]?.trim() || title;
  lead = lead
    .replace(/^(?:now\s+)?hiring\s+/i, "")
    .replace(/\s+wanted\b/i, "")
    .trim();
  // Drop broken or full parentheticals (often the workplace name again).
  if (/\([^)]*$/.test(lead) && !/\([^)]+\)$/.test(lead)) {
    lead = lead.replace(/\s*\([^)]*$/, "").trim();
  }
  lead = lead.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
  // Drop a trailing "at Company" when the company is already named separately.
  const firm = company.trim();
  if (firm) {
    const escaped = firm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    lead = lead.replace(new RegExp(`\\s+at\\s+${escaped}\\s*$`, "i"), "").trim();
    const atFirmMid = new RegExp(`\\s+at\\s+${escaped}(?=\\s|$)`, "i");
    if (atFirmMid.test(lead)) lead = lead.replace(atFirmMid, "").trim();
    // Drop slash-roles that just restate the bar (Barista/Bartender → Barista).
    lead = lead.replace(/\/\s*bartenders?\b/gi, "").trim();
  }
  return lead.length > 70 ? `${lead.slice(0, 67).trim()}…` : lead;
}

function jobLens(job: Pick<Job, "title" | "company" | "tags" | "snippet">): string {
  return `${job.title} ${job.company} ${(job.tags || []).join(" ")} ${job.snippet || ""}`;
}

function chunkFitsJob(chunk: string, jobText: string): boolean {
  const text = chunk.toLowerCase();
  if (!text.trim()) return false;
  // Sports alone do not belong on a cafe or shop letter.
  if (SPORTS_ONLY.test(text) && !FOOD.test(text) && !SHOPS.test(text) && !PEOPLE.test(text)) {
    return false;
  }
  if (FOOD.test(jobText) && FOOD.test(text)) return true;
  if (SHOPS.test(jobText) && (SHOPS.test(text) || FOOD.test(text))) return true;
  if (BIKES.test(jobText) && BIKES.test(text)) return true;
  if (OUTDOORS.test(jobText) && OUTDOORS.test(text)) return true;
  if (PEOPLE.test(jobText) && PEOPLE.test(text)) return true;
  // Shared concrete words (length > 4) between the chunk and the job title.
  const jobWords = new Set(
    jobText
      .toLowerCase()
      .split(/[^a-z0-9]+/i)
      .filter((w) => w.length > 4),
  );
  return text
    .split(/[^a-z0-9]+/i)
    .filter((w) => w.length > 4)
    .some((w) => jobWords.has(w));
}

function splitChunks(text: string): string[] {
  return text
    .split(/\s*(?:\.|;|\n)\s*|\s+\balso\b\s+|\s+\band\s+/i)
    .map((part) => part.replace(/^(?:also|and)\s+/i, "").trim())
    .filter(Boolean);
}

function formalHobby(chunk: string): string {
  const value = oneLine(chunk).replace(/[.!?]+$/, "");
  if (!value) return "";
  if (/^i\b/i.test(value)) return sentence(value);
  const years = value.match(/^(.*?)\s*,?\s+for\s+(.+)$/i);
  if (years && /\d|few|couple|year/i.test(years[2])) {
    const thing = years[1].trim();
    const span = years[2].replace(/[.!?]+$/, "").trim();
    const lower = thing.charAt(0).toLowerCase() + thing.slice(1);
    if (/ing$/i.test(thing.split(/\s+/)[0] ?? "")) {
      return `I have been ${lower} for ${span}.`;
    }
    return `I have experience with ${lower} (${span}).`;
  }
  return `I have experience with ${value.charAt(0).toLowerCase()}${value.slice(1)}.`;
}

function formalDone(chunk: string): string {
  const value = oneLine(chunk);
  if (!value) return "";
  const fixed = sentence(value);
  if (/^I\b/.test(fixed)) return fixed;
  if (/^(Worked|Played|Ran|Made|Helped|Cooked|Served|Baked|Babysat)\b/.test(fixed)) {
    return `I ${fixed.charAt(0).toLowerCase()}${fixed.slice(1)}`;
  }
  return fixed;
}

/** Related hobby and experience lines only — soccer stays out of a barista letter. */
export function relatedLines(
  profile: Pick<Profile, "hobbies" | "resumeText">,
  job: Pick<Job, "title" | "company" | "tags" | "snippet">,
): { hobbies: string[]; experience: string[] } {
  const lens = jobLens(job);
  const hobbies = splitChunks(profile.hobbies || "")
    .filter((chunk) => chunkFitsJob(chunk, lens))
    .map(formalHobby)
    .filter(Boolean);
  const experience = splitChunks(profile.resumeText || "")
    .filter((chunk) => chunkFitsJob(chunk, lens))
    .map(formalDone)
    .filter(Boolean);
  return { hobbies, experience };
}

/** Bracket tokens still sitting in the draft. */
export function openBlanks(body: string): string[] {
  const found: string[] = [];
  for (const blank of LETTER_BLANKS) {
    if (body.includes(blank.token)) found.push(blank.label);
  }
  const extras = body.match(/\[[^\]\n]{2,60}\]/g) || [];
  for (const token of extras) {
    const label = token.slice(1, -1).trim();
    if (label && !found.includes(label)) found.push(label);
  }
  return found;
}

function filledLine(body: string, label: string): string | undefined {
  const match = body.match(new RegExp(`^${label}:\\s*(.+)$`, "im"));
  const value = match?.[1]?.trim();
  if (!value || /\[[^\]]+\]/.test(value)) return undefined;
  return value;
}

/** Phone, email, and hours already typed into a prior note. */
export function contactFromBody(body: string): {
  phone?: string;
  email?: string;
  availability?: string;
} {
  const phone = filledLine(body, "Phone");
  const email = filledLine(body, "Email");
  const availability = filledLine(body, "Availability");
  return {
    phone: phone || undefined,
    email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.toLowerCase() : undefined,
    availability: availability || undefined,
  };
}

/** Apply a known email into the letter body without inventing one. */
export function withEmailInBody(body: string, email: string): string {
  const mail = oneLine(email);
  if (!mail) return body;
  return body
    .replace(/^Email:.*$/m, `Email: ${mail}`)
    .replaceAll("[your email address]", mail);
}

/**
 * A formal application email.
 * Only job-related experience goes in. Unrelated hobbies are left out.
 * Bracket blanks are for the person to fill before they send from their own account.
 */
export function writeLetter(
  profile: Profile,
  job: Pick<Job, "title" | "company" | "location" | "tags" | "snippet">,
): { subject: string; body: string } {
  const name = oneLine(profile.name);
  const company = oneLine(job.company);
  const title = shortTitle(oneLine(job.title), company);
  const city = cityName(oneLine(profile.locationPref));
  const place = city.toLowerCase();
  const jobPlace = cityName(oneLine(job.location || "")).toLowerCase();
  const companyKey = company.toLowerCase().replace(/^(?:now\s+)?hiring\s+/i, "").trim();
  const titleKey = title.toLowerCase();
  const rawTitleKey = oneLine(job.title).toLowerCase();
  const namedEmployer =
    Boolean(company) &&
    companyKey !== titleKey &&
    company.toLowerCase() !== titleKey &&
    company.toLowerCase() !== rawTitleKey &&
    companyKey !== rawTitleKey.replace(/^(?:now\s+)?hiring\s+/i, "").trim() &&
    company.toLowerCase() !== place &&
    company.toLowerCase() !== jobPlace;

  const related = relatedLines(profile, job);
  const lines: string[] = ["Dear Hiring Manager,", ""];

  if (namedEmployer) {
    lines.push(
      `I am writing to apply for the ${title} position at ${company}.`,
      "",
    );
  } else {
    lines.push(`I am writing to apply for the ${title} position.`, "");
  }

  if (related.hobbies.length || related.experience.length) {
    for (const line of related.hobbies) lines.push(line);
    for (const line of related.experience) lines.push(line);
    lines.push("");
  }
  lines.push(`${LETTER_BLANKS[2].token}.`, "");

  const distance =
    typeof profile.maxDistance === "number" && profile.maxDistance > 0
      ? profile.maxDistance
      : null;
  const unit = profile.distanceUnit;
  if (city && distance && unit) {
    lines.push(
      `I live in ${city} and can travel up to ${distance} ${unitWord(distance, unit)} for this role.`,
      "",
    );
  } else if (city) {
    lines.push(`I live in ${city}.`, "");
  }

  lines.push("You can reach me here:");
  const phone = oneLine(profile.phone || "");
  lines.push(phone ? `Phone: ${phone}` : `Phone: ${LETTER_BLANKS[0].token}`);
  const mail = oneLine(profile.email || "");
  lines.push(mail ? `Email: ${mail}` : "Email: [your email address]");
  const hours = oneLine(profile.availability || "");
  lines.push(
    hours ? `Availability: ${hours}` : `Availability: ${LETTER_BLANKS[1].token}`,
  );
  lines.push("");
  lines.push("Thank you for your time and consideration.");
  lines.push("");
  lines.push("Sincerely,");
  lines.push(name || "[your name]");

  const subject = (
    namedEmployer ? `Application for ${title} at ${company}` : `Application for ${title}`
  ).slice(0, 140);

  return {
    subject,
    body: lines.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
  };
}

/** Build a mailto: link so the letter opens in their own email account. */
export function mailtoHref(input: {
  to: string;
  subject: string;
  body: string;
}): string {
  const to = input.to.trim();
  const params = new URLSearchParams();
  if (input.subject.trim()) params.set("subject", input.subject.trim());
  if (input.body.trim()) params.set("body", input.body.trim());
  const query = params.toString().replace(/\+/g, "%20");
  return `mailto:${encodeURIComponent(to).replace(/%40/g, "@")}?${query}`;
}
