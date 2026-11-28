import Head from "next/head";
import HeroSection from "@/components/HeroSection";
import CareerPageSection from "@/components/CareerPageSection";
import { siteConfig } from "@/data/siteConfig";

export default function CareerOpportunitiesPage() {
  const meta = {
    title: `Career Opportunities | ${siteConfig.companyName}`,
    description: `Explore open career opportunities at ${siteConfig.companyName}. Join Bangladesh's trusted security, training academy, surveillance, and corporate protection team.`,
    keywords:
      "Anondo Universal Services Limited careers, security jobs Bangladesh, security supervisor jobs Dhaka, training instructor jobs Purbachal, corporate security careers Bangladesh",
    url: "https://www.anondouniversalserviceslimited.com/career-opportunities",
    image: "https://www.anondouniversalserviceslimited.com/og-image.jpg",
  };

  return (
    <div className="w-full relative">
      <Head>
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        <meta name="keywords" content={meta.keywords} />
        <link rel="canonical" href={meta.url} />
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={meta.url} />
        <meta property="og:image" content={meta.image} />
      </Head>

      <HeroSection
        hero={{
          title: "Career Opportunities",
          background: "/hero/training-bg.jpg",
          breadcrumb: [
            { label: "Home", href: "/" },
            { label: "Career Opportunities" },
          ],
        }}
      />

      <CareerPageSection />
    </div>
  );
}
