import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHandoffScreen } from "./handoff-screen";

export const metadata: Metadata = {
  title: "Sign in to the firstoffer app",
  robots: { index: false },
};

export default function AppLoginPage() {
  return (
    <Suspense fallback={null}>
      <AppHandoffScreen />
    </Suspense>
  );
}
