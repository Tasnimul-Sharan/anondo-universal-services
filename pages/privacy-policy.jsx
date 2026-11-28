import Head from "next/head";
import HeroSection from "@/components/HeroSection";
import { siteConfig } from "@/data/siteConfig";

export default function PrivacyPolicyPage() {
  return (
    <div className="w-full relative bg-slate-50">
      <Head>
        <title>Privacy Policy | {siteConfig.companyName}</title>
        <meta
          name="description"
          content={`Privacy and Recruitment Data Protection Policy of ${siteConfig.companyName}.`}
        />
      </Head>

      <HeroSection
        hero={{
          title: "Privacy Policy",
          background: "/hero/about-bg.jpg",
          breadcrumb: [
            { label: "Home", href: "/" },
            { label: "Privacy Policy" },
          ],
        }}
      />

      <section className="py-16 sm:py-20">
        <div className="custom-container mx-auto max-w-4xl">
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
            <div>
              <h2 className="text-2xl font-bold tracking-normal text-secondary">
                1. Overview & Commitment
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-600 sm:text-base">
                {siteConfig.companyName} (&ldquo;{siteConfig.shortName}&rdquo;) respects your
                privacy and handles personal, client, and applicant data responsibly in
                accordance with applicable laws of Bangladesh.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-normal text-secondary">
                2. Recruitment & Applicant Data
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-600 sm:text-base">
                When you apply for a position through our Careers Portal, we collect your
                contact details, academic and service history, and uploaded CV/Resume solely
                for evaluating your suitability for employment, conducting background
                verification, and communicating regarding recruitment stages.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-normal text-secondary">
                3. Document Security & Access Control
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-600 sm:text-base">
                Uploaded CVs are stored as private authenticated assets and are accessible
                strictly to authorized HR and administrative personnel via short-lived signed
                links. Applicant records are never sold or shared with unauthorized third
                parties.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-normal text-secondary">
                4. Contact Information
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-600 sm:text-base">
                For questions or requests regarding your personal or application data, contact
                our head office at {siteConfig.contact.address} or email{" "}
                <a
                  href={siteConfig.contact.emailHref}
                  className="font-semibold text-secondary underline"
                >
                  {siteConfig.contact.email}
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
