import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "www.grousemountain.com",
                port: "",
                pathname: "/media/**",
            },
        ],
    },
};

export default nextConfig;
