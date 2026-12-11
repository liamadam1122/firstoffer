import type { Metadata } from "next";
import { Suspense } from "react";
import { FinishScreen } from "./finish-screen";

export const metadata: Metadata = {
  title: "Signing in · firstoffer",
  robots: { index: false },
};

export default function FinishPage() {
  return (
    <Suspense fallback={null}>
      <FinishScreen />
    </Suspense>
  );
}
