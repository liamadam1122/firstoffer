import type { Job } from "@/lib/job";

/**
 * Honest inventory notes
 * ----------------------
 * - Live listings come from /api/jobs (Greenhouse + Lever + Remotive public APIs).
 * - FALLBACK_JOBS are real postings we verified against official boards.
 *   Pay is omitted unless the posting stated it at verification time.
 * - NEARBY_HELP_SAMPLES are real public help-wanted / volunteer boards.
 *   They are labeled demoOnly and used only when Adzuna keys are missing
 *   or as a short honest sample around the user’s coords.
 * - We never invent salaries, employers, or roles.
 */

export type { Job } from "@/lib/job";

const VERIFIED_AT = "2026-12-03";

/** Real early-career postings verified on official Greenhouse / Lever boards. */
export const FALLBACK_JOBS: Job[] = [
  {
    id: "gh-stripe-8128745",
    company: "Stripe",
    title: "Software Engineer, Intern (Summer)",
    location: "San Francisco, Seattle, New York City",
    remote: false,
    type: "internship",
    kind: "role",
    tags: ["engineering", "fintech"],
    matchWhy: "live on Stripe’s Greenhouse board — pay not listed on the posting, so we don’t show any.",
    deadline: "see posting",
    snippet:
      "Stripe’s software engineering internship on their official careers board. Apply on Stripe — we don’t invent the JD.",
    requirements: ["See official posting for requirements"],
    applyUrl: "https://stripe.com/jobs/search?gh_jid=8128745",
    sourceUrl: "https://stripe.com/jobs/search?gh_jid=8128745",
    sourceName: "Stripe Greenhouse",
    accent: "#635BFF",
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "gh-stripe-8194291",
    company: "Stripe",
    title: "Data Analyst, Intern",
    location: "New York, Seattle, South San Francisco HQ",
    remote: false,
    type: "internship",
    kind: "role",
    tags: ["data", "analytics", "fintech"],
    matchWhy: "real Stripe intern posting. no salary line in the public JD.",
    deadline: "see posting",
    snippet:
      "Data analyst internship at Stripe. Source is their public Greenhouse job — open it before you apply.",
    requirements: ["See official posting for requirements"],
    applyUrl: "https://stripe.com/jobs/search?gh_jid=8194291",
    sourceUrl: "https://stripe.com/jobs/search?gh_jid=8194291",
    sourceName: "Stripe Greenhouse",
    accent: "#635BFF",
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "gh-figma-6143238004",
    company: "Figma",
    title: "Software Engineer Intern (Summer 2027)",
    location: "San Francisco, CA · New York, NY",
    remote: false,
    payBand: "$55 USD",
    type: "internship",
    kind: "role",
    tags: ["engineering", "design-tools"],
    matchWhy: "Figma’s board lists $55 USD on this intern posting — that’s the only pay we show.",
    deadline: "see posting",
    snippet:
      "Software engineering internship for Summer 2027 on Figma’s Greenhouse board. Compensation pulled from their pay-range widget.",
    requirements: ["See official posting for requirements"],
    applyUrl: "https://boards.greenhouse.io/figma/jobs/6143238004?gh_jid=6143238004",
    sourceUrl: "https://boards.greenhouse.io/figma/jobs/6143238004?gh_jid=6143238004",
    sourceName: "Figma Greenhouse",
    accent: "#F24E1E",
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "gh-figma-6180005004",
    company: "Figma",
    title: "Product Design Intern (2027)",
    location: "San Francisco, CA · New York, NY",
    remote: false,
    payBand: "$46 USD",
    type: "internship",
    kind: "role",
    tags: ["design", "product"],
    matchWhy: "design intern on Figma’s board; pay is whatever their widget says ($46 USD).",
    deadline: "see posting",
    snippet:
      "Product design internship (2027). Official Figma careers posting with stated compensation.",
    requirements: ["See official posting for requirements"],
    applyUrl: "https://boards.greenhouse.io/figma/jobs/6180005004?gh_jid=6180005004",
    sourceUrl: "https://boards.greenhouse.io/figma/jobs/6180005004?gh_jid=6180005004",
    sourceName: "Figma Greenhouse",
    accent: "#F24E1E",
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "gh-coinbase-8168322",
    company: "Coinbase",
    title: "Associate Product Manager Intern",
    location: "Hybrid - San Francisco, CA",
    remote: false,
    payBand: "$55 / hr",
    type: "internship",
    kind: "role",
    tags: ["product", "fintech"],
    matchWhy: "Coinbase lists an hourly rate on this APM intern posting.",
    deadline: "see posting",
    snippet:
      "APM internship on Coinbase careers. Hourly rate comes from their public pay-range block.",
    requirements: ["See official posting for requirements"],
    applyUrl: "https://www.coinbase.com/careers/positions/8168322?gh_jid=8168322",
    sourceUrl: "https://www.coinbase.com/careers/positions/8168322?gh_jid=8168322",
    sourceName: "Coinbase Greenhouse",
    accent: "#0052FF",
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "gh-robinhood-8417892",
    company: "Robinhood",
    title: "Capital Markets Intern (Summer 2027)",
    location: "New York, NY",
    remote: false,
    payBand: "$33 USD",
    type: "internship",
    kind: "role",
    tags: ["business", "fintech"],
    matchWhy: "Robinhood Greenhouse posting; pay taken from their published range widget.",
    deadline: "see posting",
    snippet:
      "Capital markets internship, Summer 2027. Apply on Robinhood’s board — we only mirror stated pay.",
    requirements: ["See official posting for requirements"],
    applyUrl: "https://boards.greenhouse.io/robinhood/jobs/8417892?gh_jid=8417892",
    sourceUrl: "https://boards.greenhouse.io/robinhood/jobs/8417892?gh_jid=8417892",
    sourceName: "Robinhood Greenhouse",
    accent: "#00C805",
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "gh-duolingo-8933791002",
    company: "Duolingo",
    title: "Product Designer, Thrive Intern",
    location: "Pittsburgh, PA",
    remote: false,
    payBand: "$43–$45 / hr",
    type: "internship",
    kind: "role",
    tags: ["design", "product"],
    matchWhy: "Duolingo careers lists this hourly range on the posting.",
    deadline: "see posting",
    snippet:
      "Product design internship on Duolingo’s Greenhouse board with a stated hourly range.",
    requirements: ["See official posting for requirements"],
    applyUrl: "https://careers.duolingo.com/jobs/8933791002?gh_jid=8933791002",
    sourceUrl: "https://careers.duolingo.com/jobs/8933791002?gh_jid=8933791002",
    sourceName: "Duolingo Greenhouse",
    accent: "#58CC02",
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "gh-duolingo-8927565002",
    company: "Duolingo",
    title: "QA Specialist I, Recent Graduate",
    location: "New York, NY; Pittsburgh, PA",
    remote: false,
    type: "new-grad",
    kind: "role",
    tags: ["engineering", "ops"],
    matchWhy: "recent-grad QA role on Duolingo’s board. no pay stated publicly → we show none.",
    deadline: "see posting",
    snippet:
      "Early-career QA role for recent graduates. Source: Duolingo careers / Greenhouse.",
    requirements: ["See official posting for requirements"],
    applyUrl: "https://careers.duolingo.com/jobs/8927565002?gh_jid=8927565002",
    sourceUrl: "https://careers.duolingo.com/jobs/8927565002?gh_jid=8927565002",
    sourceName: "Duolingo Greenhouse",
    accent: "#58CC02",
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "lever-palantir-finance-intern",
    company: "Palantir",
    title: "Finance Operator Intern",
    location: "New York, NY",
    remote: false,
    type: "internship",
    kind: "role",
    tags: ["business", "ops"],
    matchWhy: "live Lever posting. big name, but only because the role is actually open.",
    deadline: "see posting",
    snippet:
      "Finance operator internship on Palantir’s public Lever board. No salary listed in the public post.",
    requirements: ["See official posting for requirements"],
    applyUrl: "https://jobs.lever.co/palantir/bd7766c4-6aea-4b37-8d47-a8864bb9bd69",
    sourceUrl: "https://jobs.lever.co/palantir/bd7766c4-6aea-4b37-8d47-a8864bb9bd69",
    sourceName: "Palantir Lever",
    accent: "#101010",
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "lever-palantir-ds-honolulu",
    company: "Palantir",
    title: "Deployment Strategist, Internship - US Government",
    location: "Honolulu, HI",
    remote: false,
    type: "internship",
    kind: "role",
    tags: ["business", "ops"],
    matchWhy: "real Palantir internship on Lever — not a fantasy remote salary card.",
    deadline: "see posting",
    snippet:
      "US Government deployment strategist internship. Hosted on jobs.lever.co/palantir.",
    requirements: ["See official posting for requirements"],
    applyUrl: "https://jobs.lever.co/palantir/a49d4181-a289-435a-b581-7f5af0497c8e",
    sourceUrl: "https://jobs.lever.co/palantir/a49d4181-a289-435a-b581-7f5af0497c8e",
    sourceName: "Palantir Lever",
    accent: "#101010",
    verifiedAt: VERIFIED_AT,
  },
];

/**
 * Real public help / volunteer boards with approximate city coords.
 * Used as an honest nearby demo when Adzuna isn’t configured.
 * Clearly labeled demoOnly — never invents pay.
 */
export const NEARBY_HELP_SAMPLES: Job[] = [
  {
    id: "help-sfpl-volunteer",
    company: "San Francisco Public Library",
    title: "Volunteer with SFPL",
    location: "San Francisco, CA",
    remote: false,
    type: "help",
    kind: "volunteer",
    tags: ["ops", "local"],
    matchWhy: "city library openly asks for volunteer help on their site.",
    deadline: "ongoing",
    snippet:
      "SFPL’s public volunteer page — tutoring, shelving, events. No pay; it’s volunteer help they asked for.",
    requirements: ["Check SFPL volunteer page for current needs"],
    applyUrl: "https://sfpl.org/about-us/support-sfpl/volunteer",
    sourceUrl: "https://sfpl.org/about-us/support-sfpl/volunteer",
    sourceName: "SFPL official",
    accent: "#5B8A72",
    demoOnly: true,
    lat: 37.7793,
    lng: -122.4192,
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "help-redcross-volunteer",
    company: "American Red Cross",
    title: "Find volunteer opportunities",
    location: "United States (local chapters)",
    remote: false,
    type: "help",
    kind: "volunteer",
    tags: ["ops", "local"],
    matchWhy: "national org with open local volunteer asks — filter by your city on their site.",
    deadline: "ongoing",
    snippet:
      "Red Cross publishes open volunteer roles by chapter. We link the official finder; we don’t invent shifts.",
    requirements: ["Pick a role on redcross.org for your area"],
    applyUrl: "https://www.redcross.org/volunteer/volunteer-opportunities.html",
    sourceUrl: "https://www.redcross.org/volunteer/volunteer-opportunities.html",
    sourceName: "American Red Cross",
    accent: "#C47B5A",
    demoOnly: true,
    lat: 38.9072,
    lng: -77.0369,
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "help-nyc-parks-volunteer",
    company: "NYC Parks",
    title: "Volunteer with NYC Parks",
    location: "New York, NY",
    remote: false,
    type: "help",
    kind: "volunteer",
    tags: ["ops", "local"],
    matchWhy: "NYC Parks publicly asks for park and garden help.",
    deadline: "ongoing",
    snippet:
      "Official NYC Parks volunteer page — planting, stewardship, events. Unpaid help they posted themselves.",
    requirements: ["See NYC Parks volunteer listings"],
    applyUrl: "https://www.nycgovparks.org/opportunities/volunteer",
    sourceUrl: "https://www.nycgovparks.org/opportunities/volunteer",
    sourceName: "NYC Parks",
    accent: "#4F6F8C",
    demoOnly: true,
    lat: 40.7829,
    lng: -73.9654,
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "help-handson-bayarea",
    company: "HandsOn Bay Area",
    title: "Local volunteer projects",
    location: "San Francisco Bay Area, CA",
    remote: false,
    type: "help",
    kind: "volunteer",
    tags: ["ops", "local"],
    matchWhy: "Bay Area nonprofits post open project asks here.",
    deadline: "rolling",
    snippet:
      "HandsOn Bay Area aggregates real local volunteer projects from nonprofits that asked for help.",
    requirements: ["Browse open projects on their site"],
    applyUrl: "https://www.handsonbayarea.org/",
    sourceUrl: "https://www.handsonbayarea.org/",
    sourceName: "HandsOn Bay Area",
    accent: "#6A7F5A",
    demoOnly: true,
    lat: 37.7749,
    lng: -122.4194,
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "help-volunteer-gov",
    company: "Volunteer.gov",
    title: "Federal & partner volunteer openings",
    location: "United States (search by state)",
    remote: false,
    type: "help",
    kind: "volunteer",
    tags: ["ops", "local"],
    matchWhy: "US government volunteer clearinghouse — real open asks, not invented gigs.",
    deadline: "varies",
    snippet:
      "Volunteer.gov lists public land and partner volunteer openings. Search near you on their site.",
    requirements: ["Filter by state / interest on volunteer.gov"],
    applyUrl: "https://www.volunteer.gov/",
    sourceUrl: "https://www.volunteer.gov/",
    sourceName: "Volunteer.gov",
    accent: "#3F6B63",
    demoOnly: true,
    lat: 39.8283,
    lng: -98.5795,
    verifiedAt: VERIFIED_AT,
  },
  {
    id: "help-idealist-volunteer",
    company: "Idealist",
    title: "Nonprofit jobs & volunteer asks",
    location: "Worldwide (local filters)",
    remote: true,
    type: "help",
    kind: "help-wanted",
    tags: ["ops", "business", "local"],
    matchWhy: "nonprofits post open roles and volunteer needs publicly on Idealist.",
    deadline: "rolling",
    snippet:
      "Idealist is a public board where orgs ask for help. Use their location filter — we don’t scrape private data.",
    requirements: ["Search Idealist near your city"],
    applyUrl: "https://www.idealist.org/en/jobs",
    sourceUrl: "https://www.idealist.org/en/jobs",
    sourceName: "Idealist",
    accent: "#7A5E78",
    demoOnly: true,
    lat: 40.7128,
    lng: -74.006,
    verifiedAt: VERIFIED_AT,
  },
];

/** @deprecated use FALLBACK_JOBS + live /api/jobs — kept name for older imports during migration */
export const SEED_JOBS = FALLBACK_JOBS;

const catalog = new Map<string, Job>([
  ...FALLBACK_JOBS.map((j) => [j.id, j] as const),
  ...NEARBY_HELP_SAMPLES.map((j) => [j.id, j] as const),
]);

export function getJobById(id: string): Job | undefined {
  return catalog.get(id);
}

export function rememberJob(job: Job) {
  catalog.set(job.id, job);
}

export function rememberJobs(jobs: Job[]) {
  for (const job of jobs) catalog.set(job.id, job);
}
