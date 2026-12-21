import base from "./products-base.json";
import { productDetails } from "./product-details.js";
export { services } from "./services.js";
const additional = [
  { slug: "document-scanning-digitisation", name: "Document Scanning & Digitisation", image: "/assets/img/catalog/document-scanning-digitisation.webp", alt: "Document scanning equipment in use", description: "Configurable scanning and digitisation workflows for professional records, office documents and archives." },
  { slug: "professional-document-workstation", name: "Professional Document Workstation", image: "/assets/img/catalog/professional-document-workstation.webp", alt: "Computer workstation and monitor", description: "Configurable computer workstations for document review, reporting and professional office applications." },
  { slug: "secure-records-storage", name: "Secure Records Storage", image: "/assets/img/catalog/secure-records-storage.webp", alt: "Server and storage infrastructure", description: "Configurable digital records storage, access management and backup planning for professional workflows." },
];
export const products = [...base, ...additional].map(item => {
  const [category, layout, headline, overview, features, applications, planning, faq, source] = productDetails[item.slug];
  return { ...item, category, layout, headline, overview, features, applications, planning, faq, source, configurable: additional.includes(item) };
});
export const productLink = slug => `/product/${slug}/`;
export const serviceLink = slug => `/services/${slug}/`;
