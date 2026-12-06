import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  transpilePackages: [
    "@booking/ui",
    "@booking/i18n",
    "@booking/domain",
    "@booking/db",
  ],
};

export default withNextIntl(nextConfig);
