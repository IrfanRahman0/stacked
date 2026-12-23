import type { MetadataRoute } from "next";

const icon = (size: number, purpose: "any" | "maskable") => ({
  src: `/icon-${size}.png`,
  sizes: `${size}x${size}`,
  type: "image/png",
  purpose, // the drawing leaves room for phones that cut icons into a circle
});

/** What a phone needs to open the site from its home screen, full screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stacked",
    short_name: "Stacked",
    description: "A calorie tracker that stacks your day into a burger",
    start_url: "/",
    display: "standalone",
    background_color: "#161616",
    theme_color: "#161616",
    icons: [
      icon(192, "any"),
      icon(512, "any"),
      icon(192, "maskable"),
      icon(512, "maskable"),
    ],
  };
}
