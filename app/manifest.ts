import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hunar Passport · हुनर पासपोर्ट",
    short_name: "हुनर पासपोर्ट",
    description: "बोलकर अपने हाथ के काम का पासपोर्ट बनाएं। Speak, and your handmade work gets a sealed passport.",
    lang: "hi",
    start_url: "/new",
    scope: "/",
    display: "standalone",
    background_color: "#f1f4ef",
    theme_color: "#0d3a2f",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "नया पासपोर्ट", url: "/new" },
      { name: "मेरा सामान", url: "/mine" },
    ],
  };
}
