import type { Metadata } from "next";
import { DownloadScreen } from "./download-screen";

export const metadata: Metadata = {
  title: "Get the app · firstoffer",
  description: "Install firstoffer on your iPhone, Android, Mac or Windows PC.",
};

export default function DownloadPage() {
  return <DownloadScreen />;
}
