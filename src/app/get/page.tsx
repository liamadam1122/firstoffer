import type { Metadata } from "next";
import { DownloadScreen } from "../download/download-screen";

export const metadata: Metadata = {
  title: "Get firstoffer · free first-job app",
  description:
    "Swipe real first jobs near you. Install firstoffer on iPhone, Android, Mac or Windows. Free.",
  openGraph: {
    title: "Get firstoffer",
    description: "Swipe real first jobs near you. Free, no card.",
    url: "/get",
  },
};

/** The bio link: one URL that offers the right install for whatever device opens it. */
export default function GetPage() {
  return <DownloadScreen bio />;
}
