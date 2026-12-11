import { Database, Github, Languages, ListChecks } from "lucide-react";
import { CountUp } from "./ScrollEffects";
import { clinicalInputs, repositoryUrl } from "./content";

const stats = [
  { icon: ListChecks, value: clinicalInputs.length, label: "Required clinical inputs" },
  { icon: Database, value: 1000, label: "Synthetic training records" },
  { icon: Languages, value: 6, label: "Interface languages" },
];

export default function StatsSection() {
  return (
    <section className="landing-stats" aria-label="Clinical Insight Engine at a glance">
      <div className="landing-shell landing-stats-grid">
        {stats.map(({ icon: Icon, value, label }) => (
          <div className="landing-stat" key={label}>
            <Icon aria-hidden="true" />
            <div><strong><CountUp to={value} /></strong><span>{label}</span></div>
          </div>
        ))}
        <a href={repositoryUrl} target="_blank" rel="noreferrer" className="landing-stat landing-stat-link">
          <Github aria-hidden="true" />
          <div><strong>Open source</strong><span>View the project</span></div>
        </a>
      </div>
    </section>
  );
}
