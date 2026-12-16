import type { CaseStudy } from "@/content/content";
import { ArchitectureDiagram } from "./ArchitectureDiagram";
import { EnsembleDiagram } from "./EnsembleDiagram";
import { MotionDiagram } from "./MotionDiagram";
import { SelkiePhones } from "./Phones";

/** The visual for a project (section 7 of the spec). Returns null when a project has none. */
export function ProjectVisual({
  project,
  context,
}: {
  project: CaseStudy;
  context: "home" | "case";
}) {
  const id = `${project.slug}-${context}`;
  switch (project.visual) {
    case "ensemble":
      return <EnsembleDiagram id={id} />;
    case "motion":
      return <MotionDiagram id={id} replay={context === "case"} />;
    case "architecture":
      return <ArchitectureDiagram id={id} />;
    case "selkie":
      return <SelkiePhones preload={context === "case"} />;
    default:
      return null;
  }
}
