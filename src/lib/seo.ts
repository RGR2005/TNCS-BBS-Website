import { company, siteUrl } from "@/lib/site";
import { services } from "@/lib/services";

/**
 * JSON-LD for the site: who we are, where we are and what we sell, in the
 * shape Google reads for local/business results. Kept as plain data so new
 * services appear without editing markup.
 */
export function structuredData() {
  const business = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${siteUrl}/#business`,
    name: company.name,
    url: siteUrl,
    logo: `${siteUrl}/brand/bbs-logo-primary.png`,
    image: `${siteUrl}/brand/og-image.png`,
    description:
      "Rebar shop drawings, placing drawings and bar information to ACI 315, CRSI, ASTM A615/A706 and CSA A23.3, prepared in India for US and Canadian projects.",
    address: {
      "@type": "PostalAddress",
      addressCountry: "IN",
    },
    areaServed: ["US", "CA"],
    knowsAbout: [
      "rebar shop drawings",
      "placing drawings",
      "bar bending schedules",
      "bar information",
      "ACI 315",
      "CRSI",
      "ASTM A615",
      "CSA A23.3",
    ],
    makesOffer: services.map((service) => ({
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: service.title,
        url: `${siteUrl}/services/${service.slug}`,
        description: service.short,
      },
    })),
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: company.name,
    publisher: { "@id": `${siteUrl}/#business` },
    inLanguage: "en",
  };

  return [business, website];
}
