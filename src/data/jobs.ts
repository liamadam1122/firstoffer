import { FIRST_JOB_FALLBACKS } from "@/data/first-jobs";
import type { Job } from "@/lib/job";

/**
 * Honest inventory notes
 * ----------------------
 * - Live listings come from /api/jobs (Greenhouse + Lever + Remotive public APIs).
 * - FALLBACK_JOBS are real postings we verified against official boards.
 *   Pay is omitted unless the posting stated it at verification time.
 * - The swipe deck uses paid first jobs and internships only.
 *   Saved copies live in first-jobs.ts. Pay is omitted when the posting
 *   didn't state it.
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
    matchWhy: "Software engineering internship on Stripe’s Greenhouse board.",
    deadline: "see posting",
    snippet:
      "Stripe’s software engineering internship on their careers board.",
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
    matchWhy: "Data analyst internship on Stripe’s Greenhouse board.",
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
    matchWhy: "Summer 2027 software engineering internship on Figma’s board.",
    deadline: "see posting",
    snippet:
      "Software engineering internship for Summer 2027 on Figma’s Greenhouse board.",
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
    matchWhy: "2027 product design internship on Figma’s board.",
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
    matchWhy: "Associate product manager internship on Coinbase careers.",
    deadline: "see posting",
    snippet: "APM internship on Coinbase careers.",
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
    matchWhy: "Capital markets internship for Summer 2027 on Robinhood’s board.",
    deadline: "see posting",
    snippet: "Capital markets internship, Summer 2027, on Robinhood’s board.",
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
    matchWhy: "Product design internship on Duolingo’s board.",
    deadline: "see posting",
    snippet: "Product design internship on Duolingo’s Greenhouse board.",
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
    matchWhy: "Recent-grad QA role on Duolingo’s board.",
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
    matchWhy: "Finance operator internship on Palantir’s Lever board.",
    deadline: "see posting",
    snippet: "Finance operator internship on Palantir’s public Lever board.",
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
    matchWhy: "Deployment strategist internship on Palantir’s Lever board.",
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

/** @deprecated use FALLBACK_JOBS + live /api/jobs — kept name for older imports during migration */
export const SEED_JOBS = FALLBACK_JOBS;

const catalog = new Map<string, Job>([
  ...FALLBACK_JOBS.map((j) => [j.id, j] as const),
  ...FIRST_JOB_FALLBACKS.map((j) => [j.id, j] as const),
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
