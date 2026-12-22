import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.extrajob.mobile",
  appName: "extrajob",
  webDir: "native-web",
  server: {
    // ExtraJob remains served by Next.js so its API routes, Stripe flows and
    // Supabase authentication work exactly as they do on the web.
    url: "https://www.extrajobs.app",
    cleartext: false,
    androidScheme: "https",
    allowNavigation: [
      "www.extrajobs.app",
      "extrajobs.app",
      "*.supabase.co",
      "checkout.stripe.com",
    ],
  },
};

export default config;
