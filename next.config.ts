import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Default is 1mb; the premium-content admin form uploads plan/PDF
      // downloads and thumbnail images through a Server Action.
      bodySizeLimit: "20mb",
    },
  },
  async redirects() {
    return [
      { source: "/gallery", destination: "/about", permanent: true },
      { source: "/video", destination: "/videos", permanent: true },
      // The old course waitlist; the free PDFs and /free/thanks link to it.
      // Temporary (307) so it can be pointed elsewhere later.
      { source: "/course", destination: "/from-zero", permanent: false },
    ];
  },
};

export default withNextIntl(nextConfig);
