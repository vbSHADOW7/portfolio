import { ViewTransition } from "react";
import { site } from "@/content/content";
import { Hero } from "@/components/hero/Hero";
import { SelectedWork } from "@/components/home/SelectedWork";
import { MoreProjects } from "@/components/home/MoreProjects";
import { Experience } from "@/components/home/Experience";
import { About } from "@/components/home/About";
import { Education } from "@/components/home/Education";
import { Contact } from "@/components/home/Contact";

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  url: site.url,
  email: `mailto:${site.email}`,
  sameAs: [site.linkedin, site.github],
  alumniOf: [
    { "@type": "CollegeOrUniversity", name: "University College Cork" },
    { "@type": "CollegeOrUniversity", name: "JSS Academy of Technical Education" },
  ],
};

export default function Home() {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <main id="main" tabIndex={-1}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <Hero />
        <SelectedWork />
        <MoreProjects />
        <Experience />
        <About />
        <Education />
        <Contact />
      </main>
    </ViewTransition>
  );
}
