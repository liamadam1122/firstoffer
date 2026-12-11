import type { Metadata } from "next";
import { SettingsScreen } from "./settings-screen";

export const metadata: Metadata = {
  title: "Account settings · firstoffer",
  robots: { index: false },
};

export default function SettingsPage() {
  return <SettingsScreen />;
}
