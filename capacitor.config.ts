import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Android app: a native shell around the live site, so it always runs the
 * latest firstoffer and the Stripe paywall works exactly like the website.
 * FIRSTOFFER_URL is the live site, e.g. https://firstoffer.example
 */
const site = process.env.FIRSTOFFER_URL?.replace(/\/+$/, "");
if (!site || !/^https:\/\//.test(site)) {
  throw new Error("Set FIRSTOFFER_URL to the live https:// address of firstoffer before running cap commands.");
}

const config: CapacitorConfig = {
  appId: "com.firstoffer.app",
  appName: "firstoffer",
  webDir: "native/www",
  backgroundColor: "#f3efe6",
  // firstofferLogin/1: this build can do Google sign-in through the browser.
  appendUserAgent: "firstofferApp/android firstofferLogin/1",
  server: {
    url: `${site}/stack`,
    cleartext: false,
    // Stripe checkout stays inside the app; other sites open in the browser.
    allowNavigation: ["checkout.stripe.com", "billing.stripe.com", "hooks.stripe.com"],
    errorPath: "index.html",
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    // The site sets viewport-fit=cover and pads with env(safe-area-inset-*).
    // LIGHT = dark status-bar icons, readable on the paper background.
    SystemBars: { insetsHandling: "native", style: "LIGHT", initialViewportFitValueHint: "cover" },
  },
};

export default config;
