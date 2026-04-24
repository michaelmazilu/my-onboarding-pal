import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Discord's optional native dependency out of the server bundle graph.
  serverExternalPackages: [
    "discord.js",
    "@discordjs/ws",
    "@discordjs/rest",
    "@chat-adapter/discord",
  ],
};

export default nextConfig;
