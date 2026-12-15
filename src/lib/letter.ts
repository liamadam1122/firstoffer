import { unitWord } from "@/lib/distance";
import type { Job } from "@/lib/job";
import { LANGUAGES } from "@/lib/taste";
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

type Lane = "food" | "shop" | "delivery" | "care" | "outdoors" | "people" | "office";

const CARE = /\b(babysit|childcare|nanny|au pair|tutor|tutoring|teaching|camp|counselor|monitor)\b/i;
const FRONT = /\b(host|hostess|reception|receptionist|front desk|hotel|guest|customer|promoter|ticket)\b/i;

/** The kind of workplace, so the middle paragraph talks about the right work. */
function laneFor(jobText: string): Lane {
  if (BIKES.test(jobText)) return "delivery";
  if (CARE.test(jobText)) return "care";
  if (FOOD.test(jobText)) return "food";
  if (SHOPS.test(jobText)) return "shop";
  if (OUTDOORS.test(jobText)) return "outdoors";
  if (FRONT.test(jobText)) return "people";
  return "office";
}

/** What they can promise to do, written as plans, never as experience they may not have. */
const LANE_PROMISE: Record<Lane, string> = {
  food:
    "I know a busy service comes in waves, and the quiet moments in between are for clearing tables, restocking and washing up. I'm happy to do all of that, and to learn the menu and the till properly before I'm left on my own.",
  shop:
    "I'd like to be useful from the first day, so I'm happy to start with stocking shelves, tidying up and helping customers find what they need while I learn the till and how you like things done.",
  delivery:
    "I'd take care to get every order there on time and in good shape, and I'd let you know straight away if anything held me up.",
  care:
    "I take looking after people seriously. I would stick to the routines and rules you set, and tell you after each session how it went.",
  outdoors:
    "I'm happy working outside and doing physical work, and I'd follow your routines carefully until I know them well.",
  people:
    "I'm comfortable talking to people I haven't met before, and when a guest needs something I'm not sure about, I'll ask instead of guessing.",
  office:
    "I write things down when I learn something new, and when I'm unsure about something I ask instead of guessing.",
};

const HOURS_PHRASE: Record<string, string> = {
  few: "a few hours a week",
  shifts: "a couple of shifts a week",
  part: "part-time hours",
};

function listWords(words: string[]): string {
  if (words.length <= 1) return words[0] ?? "";
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

function firstNameOf(name: string): string {
  return name.split(/\s+/)[0] ?? "";
}

type LetterJob = Pick<Job, "title" | "company" | "location" | "tags" | "snippet"> &
  Partial<Pick<Job, "type" | "localPlace">>;

/** Blanks used in a WhatsApp or SMS message: no phone (they are texting from it). */
export const MESSAGE_BLANKS = [LETTER_BLANKS[2], LETTER_BLANKS[1]] as const;

/** Names, place and the kind of work, shared by the email and the short message. */
function letterFacts(profile: Profile, job: LetterJob) {
  const name = oneLine(profile.name);
  const first = firstNameOf(name);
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
  // A café from the map has no advertised job: ask whether they need anyone.
  const openAsk = Boolean(job.localPlace) && Boolean(company);
  const lane = laneFor(jobLens(job));
  return { name, first, company, title, city, namedEmployer, openAsk, lane };
}

/**
 * The application email.
 * Written to sound like a real person: short sentences, plain words, no claims
 * the profile does not back up. Only job-related experience goes in; unrelated
 * hobbies are left out. Bracket blanks are for the person to fill before they
 * send from their own account. The Phone/Email/Availability lines are parsed
 * back by contactFromBody, so keep their labels.
 */
export function writeLetter(
  profile: Profile,
  job: LetterJob,
): { subject: string; body: string } {
  const { name, first, company, title, city, namedEmployer, openAsk, lane } = letterFacts(
    profile,
    job,
  );
  const related = relatedLines(profile, job);
  const lines: string[] = [];

  // Greeting
  lines.push(namedEmployer ? `Dear ${company} team,` : "Dear Hiring Manager,", "");

  // Who they are, what they want, and why this place.
  const intro = first ? `My name is ${first}, and I'd like to apply for` : "I'd like to apply for";
  const noun = lane === "office" ? "role" : "job";
  const roleLine = openAsk
    ? `${first ? `My name is ${first}, and I'm` : "I'm"} writing to ask whether ${company} is looking for any help at the moment. If you are, I'd like to apply.`
    : namedEmployer
      ? `${intro} the ${title} ${noun} at ${company}.`
      : `${intro} the ${title} ${noun} you advertised.`;
  lines.push(`${roleLine} ${LETTER_BLANKS[2].token}.`, "");

  // What they bring: real related experience first, then what they will do.
  const done = [...related.experience, ...related.hobbies];
  if (done.length) {
    lines.push(`${done.join(" ")} ${LANE_PROMISE[lane]}`, "");
  } else {
    lines.push(
      `I haven't done this exact job before, but I'm happy to be shown how you do things and to put in the effort to get them right. ${LANE_PROMISE[lane]}`,
      "",
    );
  }

  // Practical details an employer checks first: getting there, hours, languages.
  const practical: string[] = [];
  const distance =
    typeof profile.maxDistance === "number" && profile.maxDistance > 0
      ? profile.maxDistance
      : null;
  const unit = profile.distanceUnit;
  if (city && distance && unit) {
    practical.push(
      `I live in ${city} and can travel up to ${distance} ${unitWord(distance, unit)}, so getting to work on time won't be a problem.`,
    );
  } else if (city) {
    practical.push(`I live in ${city}, so getting to work on time won't be a problem.`);
  }
  const hours = profile.hoursWanted ? HOURS_PHRASE[profile.hoursWanted] : "";
  if (hours) practical.push(`I'm looking for ${hours}, and my availability is below.`);
  const spoken = (profile.languages || [])
    .map((id) => LANGUAGES.find((lang) => lang.id === id)?.label)
    .filter((label): label is string => Boolean(label));
  if (spoken.length >= 2 || (spoken.length === 1 && spoken[0] !== "English")) {
    practical.push(`I speak ${listWords(spoken)}.`);
  }
  if (practical.length) lines.push(practical.join(" "), "");

  // A concrete next step, then contact details.
  const meet =
    lane === "food" || lane === "shop" || lane === "delivery" || lane === "outdoors"
      ? "a short chat or a trial shift"
      : "a short chat or an interview";
  lines.push(
    `I'd be glad to come in for ${meet}, whenever suits you, and I can send my CV or references if you'd like to see them. You can reply to this email or call me:`,
    "",
  );
  const phone = oneLine(profile.phone || "");
  lines.push(phone ? `Phone: ${phone}` : `Phone: ${LETTER_BLANKS[0].token}`);
  const mail = oneLine(profile.email || "");
  lines.push(mail ? `Email: ${mail}` : "Email: [your email address]");
  const avail = oneLine(profile.availability || "");
  lines.push(avail ? `Availability: ${avail}` : `Availability: ${LETTER_BLANKS[1].token}`);
  lines.push("");
  lines.push("Thank you for reading, and I hope to hear from you.");
  lines.push("");
  lines.push("Kind regards,");
  lines.push(name || "[your name]");

  const role = openAsk ? `a job at ${company}` : namedEmployer ? `${title} at ${company}` : title;
  const subject = (name ? `Application for ${role}: ${name}` : `Application for ${role}`).slice(
    0,
    140,
  );

  return {
    subject,
    body: lines.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
  };
}

/**
 * The short version for WhatsApp or SMS: still polite and complete, but small
 * enough to read on a phone. Same facts as the email, no phone line (they are
 * texting from it).
 */
export function writeMessage(profile: Profile, job: LetterJob): string {
  const { name, company, title, city, namedEmployer, openAsk, lane } = letterFacts(
    profile,
    job,
  );
  const lines: string[] = [];
  lines.push(namedEmployer || openAsk ? `Hello ${company},` : "Hello,", "");

  const opener = name ? `My name is ${name}, and I'm` : "I'm";
  const ask = openAsk
    ? `${opener} writing to ask whether you're looking for any help at the moment.`
    : `${opener} writing to apply for the ${title} ${lane === "office" ? "role" : "job"}${namedEmployer ? "" : " you advertised"}.`;
  lines.push(`${ask} ${LETTER_BLANKS[2].token}.`, "");

  const related = relatedLines(profile, job);
  const done = [...related.experience, ...related.hobbies].slice(0, 2);
  if (done.length) lines.push(done.join(" "), "");

  const avail = oneLine(profile.availability || "");
  const facts: string[] = [];
  if (city) facts.push(`I live in ${city}`);
  const hours = profile.hoursWanted ? HOURS_PHRASE[profile.hoursWanted] : "";
  if (hours) facts.push(`I'm looking for ${hours}`);
  facts.push(`I'm available ${avail || LETTER_BLANKS[1].token}`);
  lines.push(`${listWords(facts)}.`, "");

  const meet =
    lane === "office" || lane === "care" || lane === "people"
      ? "a short chat or an interview"
      : "a short chat or a trial shift";
  const mail = oneLine(profile.email || "");
  lines.push(
    `Could I come in for ${meet}? I can also send you my CV${mail ? ` from ${mail}` : " by email"}.`,
    "",
  );
  lines.push("Thank you very much,");
  lines.push(name || "[your name]");
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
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
