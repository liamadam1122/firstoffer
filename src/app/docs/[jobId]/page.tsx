import { Suspense } from "react";
import { SEED_JOBS } from "@/data/jobs";
import { DocsClient } from "./DocsClient";

export function generateStaticParams() {
  return SEED_JOBS.map((job) => ({ jobId: job.id }));
}

export default async function DocsPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;

  return (
    <Suspense
      fallback={
        <div className="flex min-h-full flex-1 items-center justify-center text-[var(--muted)]">
          loading docs…
        </div>
      }
    >
      <DocsClient jobId={jobId} />
    </Suspense>
  );
}
