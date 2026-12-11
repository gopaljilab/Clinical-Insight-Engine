import * as Tabs from "@radix-ui/react-tabs";
import { ArrowRight, ChartNoAxesCombined, ClipboardList, Layers3, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { clinicalInputs } from "./content";
import { Reveal } from "./ScrollEffects";

const pipeline = [
  { id: "data", label: "Clinical Data", icon: ClipboardList, detail: "inputs" },
  { id: "scaling", label: "Preprocessing", icon: SlidersHorizontal, detail: "scaling" },
  { id: "model", label: "Logistic Regression", icon: Layers3, detail: "estimator" },
  { id: "output", label: "Risk Output", icon: ChartNoAxesCombined, detail: "tiers" },
] as const;

const details: { id: string; stage: string; label: string; title: string; content: ReactNode }[] = [
  {
    id: "estimator", stage: "model", label: "Estimator", title: "Balanced logistic regression",
    content: <p>The scikit-learn estimator applies balanced class weights. It combines encoded inputs in a fitted linear model and exposes individual feature contributions in log-odds.</p>,
  },
  {
    id: "scaling", stage: "scaling", label: "Scaling", title: "Fitted StandardScaler",
    content: <p>The preprocessing step encodes categories and applies the scaler fitted during training. The same scaling is used at inference so numeric inputs share the training scale.</p>,
  },
  {
    id: "inputs", stage: "data", label: "Required inputs", title: "Eight required inputs",
    content: <ul className="workflow-tags">{clinicalInputs.map((input) => <li key={input}>{input}</li>)}</ul>,
  },
  {
    id: "optional", stage: "data", label: "Optional inputs", title: "Insulin and skin thickness",
    content: <p>These additional lab fields can be supplied with the required inputs. The model applies fixed example defaults when the optional values are omitted.</p>,
  },
  {
    id: "tiers", stage: "output", label: "Risk categories", title: "Score thresholds by method",
    content: (
      <table className="model-thresholds">
        <thead><tr><th scope="col">Method</th><th scope="col">Low</th><th scope="col">Moderate</th><th scope="col">High</th></tr></thead>
        <tbody>
          <tr><th scope="row">ML model</th><td>&lt;20</td><td>20 to &lt;50</td><td>≥50</td></tr>
          <tr><th scope="row">Rule-based demo</th><td>&lt;30</td><td>30 to &lt;60</td><td>≥60</td></tr>
        </tbody>
      </table>
    ),
  },
];

export default function ModelTransparency() {
  const [value, setValue] = useState("estimator");
  const activeStage = details.find((detail) => detail.id === value)?.stage;

  return (
    <section id="architecture" className="landing-section model-section" aria-labelledby="model-title">
      <div className="landing-shell">
        <Reveal className="landing-section-heading">
          <p className="landing-kicker">Model &amp; privacy</p>
          <h2 id="model-title" className="landing-heading">See what goes into the score.</h2>
          <p className="landing-intro">Trace each stage of the pipeline and inspect the assumptions behind the research model.</p>
        </Reveal>
        <Reveal className="model-layout">
          <Tabs.Root value={value} onValueChange={setValue} className="model-explorer">
            <div className="model-pipeline" role="group" aria-label="Explore model pipeline stages">
              {pipeline.map(({ id, label, icon: Icon, detail }, index) => (
                <div className="model-pipeline-stage" key={id}>
                  <button type="button" aria-pressed={activeStage === id} onClick={() => setValue(detail)}>
                    <Icon aria-hidden="true" /> <span>{label}</span>
                  </button>
                  {index < pipeline.length - 1 && <ArrowRight className="model-pipeline-arrow" aria-hidden="true" />}
                </div>
              ))}
            </div>
            <Tabs.List className="model-tabs" aria-label="Model configuration">
              {details.map(({ id, label }) => <Tabs.Trigger value={id} key={id}>{label}</Tabs.Trigger>)}
            </Tabs.List>
            {details.map(({ id, title, content }) => (
              <Tabs.Content key={id} value={id} className="model-tab-panel">
                <h3>{title}</h3>
                {content}
              </Tabs.Content>
            ))}
          </Tabs.Root>
          <aside className="model-privacy">
            <span className="landing-icon"><ShieldCheck aria-hidden="true" /></span>
            <h3>Research use and privacy</h3>
            <p>The bundled model was trained on 1,000 synthetic records for educational and research demonstrations.</p>
            <p>Optional redaction can remove sensitive text patterns during note processing. Use synthetic or appropriately de-identified inputs when exploring the prototype.</p>
            <a href="/privacy-policy">Read privacy policy <ArrowRight aria-hidden="true" /></a>
          </aside>
        </Reveal>
      </div>
    </section>
  );
}
