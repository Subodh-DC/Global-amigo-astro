import { readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import details from "./brochure-details.json";
import pageCounts from "./brochure-page-counts.json";

// Read the public folder at build time so a new PDF appears automatically.
// Optional captions, categories and covers can be added to brochure-details.json.
const directory = join(process.cwd(), "public", "assets", "pdf");
export const brochures = readdirSync(directory).filter(name => /\.pdf$/i.test(name)).sort().map(filename => {
  const [slug, title, category, description] = details[filename] || [
    filename.replace(/\.pdf$/i,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),
    filename.replace(/\.pdf$/i,"").replace(/[_-]+/g," "), "Other", "Product documentation."
  ];
  const coverPath = `/assets/img/brochures/${slug}.webp`;
  const bytes = statSync(join(directory, filename)).size;
  return { filename, slug, title, category, description, pages: pageCounts[filename],
    size: bytes >= 1024*1024 ? `${(bytes/(1024*1024)).toFixed(1)} MB` : `${Math.ceil(bytes/1024)} KB`,
    href: `/assets/pdf/${encodeURIComponent(filename)}`,
    cover: existsSync(join(process.cwd(), "public", coverPath)) ? coverPath : null
  };
});
