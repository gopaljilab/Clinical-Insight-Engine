import { Activity, ArrowLeftRight, ChartNoAxesCombined, Database, FileDown, History, Languages, UsersRound } from "lucide-react";
import { Reveal, StaggerGroup, StaggerItem } from "./ScrollEffects";

const features = [
  { icon: Activity, title: "Interpretable Risk Modeling", description: "Inspect the factors that raise or lower a logistic regression score." },
  { icon: UsersRound, title: "Dual-View Results", description: "Switch between quantitative clinician detail and a plain-language patient summary." },
  { icon: ChartNoAxesCombined, title: "Counterfactual Analysis", description: "Explore how changing a modifiable marker changes the model’s estimated score." },
  { icon: History, title: "Assessment History", description: "Review earlier assessments and compare saved scores over time." },
  { icon: Database, title: "FHIR R4 Data Ingestion", description: "Import supported FHIR resources and review relevant source context." },
  { icon: ArrowLeftRight, title: "CSV Import and Export", description: "Bring in structured assessment records and export selected results for review." },
  { icon: FileDown, title: "PDF Reports", description: "Generate shareable clinician summaries and patient-friendly handouts." },
  { icon: Languages, title: "Multiple Language Support", description: "Use the interface in English, Spanish, French, Hindi, Chinese, or Arabic." },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="landing-section landing-section-tinted" aria-labelledby="features-title">
      <div className="landing-shell">
        <Reveal className="landing-section-heading">
          <p className="landing-kicker">Platform features</p>
          <h2 id="features-title" className="landing-heading">A workspace for the whole assessment.</h2>
          <p className="landing-intro">Bring in structured data, understand the score, and share an explanation people can read.</p>
        </Reveal>
        <StaggerGroup className="landing-feature-grid" staggerDelay={0.055}>
          {features.map(({ icon: Icon, title, description }) => (
            <StaggerItem key={title} className="landing-feature-wrap">
              <article className="landing-feature">
                <span className="landing-icon"><Icon aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
