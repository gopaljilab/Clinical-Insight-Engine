import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity, ArrowDown, ArrowRight, Braces, ChartNoAxesCombined, ClipboardPlus,
  Droplet, FlaskConical, Github, Info, Stethoscope, UserRound,
} from "lucide-react";
import { CountUp, formatRiskScore } from "./ScrollEffects";
import { repositoryUrl, sampleMarkers, sampleScore } from "./content";
import clinicalWave from "./assets/clinical-wave.webp";

const markerIcons = [Droplet, ClipboardPlus, FlaskConical];
const factors = [
  { label: "HbA1c", impact: 0.28 },
  { label: "BMI", impact: 0.20 },
  { label: "Blood glucose", impact: 0.12 },
  { label: "Age", impact: 0.08 },
];

const trend = [
  { label: "Jan", value: 53 },
  { label: "Feb", value: 49 },
  { label: "Mar", value: 47 },
  { label: "Apr", value: 44 },
  { label: "May", value: sampleScore },
];

const trendPoints = trend.map(({ value }, index) => [12 + index * 52, 62 - (value - 35) * 2.5]);
const trendPath = trendPoints.map(([x, y], index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");
const ease = [0.22, 1, 0.36, 1] as const;

function SampleTrend({ selected, onSelect }: { selected: number; onSelect: (index: number) => void }) {
  const gradient = useId();
  const reduce = useReducedMotion();
  const month = trend[selected];

  return (
    <section className="console-panel console-trend" aria-label="Illustrative risk trend">
      <div className="console-panel-heading">
        <h3><ChartNoAxesCombined aria-hidden="true" /> Risk trend</h3>
        <output aria-live="polite">{month.label} <span>{month.value}/100</span></output>
      </div>
      <svg viewBox="0 0 232 64" className="console-trend-chart" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".24" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
          </linearGradient>
        </defs>
        <path d="M 12 14 H 220 M 12 35 H 220 M 12 56 H 220" className="console-chart-grid" />
        <path d={`${trendPath} L 220 64 H 12 Z`} fill={`url(#${gradient})`} />
        <motion.path
          d={trendPath}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: reduce ? 0 : 0.85, ease }}
        />
        {trendPoints.map(([x, y], index) => (
          <circle key={x} cx={x} cy={y} r={selected === index ? 4.6 : 2.8}
            className={selected === index ? "console-chart-point is-selected" : "console-chart-point"} />
        ))}
      </svg>
      <div className="console-trend-months" role="group" aria-label="Choose an illustrative month">
        {trend.map(({ label }, index) => (
          <button key={label} type="button" aria-pressed={selected === index}
            onClick={() => onSelect(index)}>{label}</button>
        ))}
      </div>
    </section>
  );
}

function RiskGauge() {
  const reduce = useReducedMotion();
  return (
    <div className="console-gauge" role="img" aria-label={`Illustrative risk score ${formatRiskScore(sampleScore)} out of 100`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="43" className="console-gauge-track" />
        <motion.circle className="console-gauge-progress" cx="50" cy="50" r="43"
          transform="rotate(-90 50 50)" initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: sampleScore / 100 }} transition={{ duration: reduce ? 0 : 1.05, ease }} />
      </svg>
      <div className="console-gauge-value" aria-hidden="true">
        <strong><CountUp to={sampleScore} /></strong><small>/100</small>
      </div>
    </div>
  );
}

function FeatureContributions() {
  const reduce = useReducedMotion();
  return (
    <section className="console-panel console-drivers">
      <div className="console-panel-heading">
        <h3><Braces aria-hidden="true" /> Feature contributions</h3>
        <span>Sample log-odds</span>
      </div>
      <ul>
        {factors.map(({ label, impact }, index) => (
          <li key={label}>
            <span>{label}</span>
            <span className="console-driver-track" aria-hidden="true">
              <motion.span initial={reduce ? false : { scaleX: 0 }}
                animate={{ scaleX: impact / factors[0].impact }}
                transition={{ duration: reduce ? 0 : 0.65, delay: reduce ? 0 : index * 0.07, ease }} />
            </span>
            <strong>+{impact.toFixed(2)}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DashboardPreview() {
  const [view, setView] = useState<"clinician" | "patient">("clinician");
  const [selectedMonth, setSelectedMonth] = useState(trend.length - 1);
  const reduce = useReducedMotion();
  const panelId = useId();

  return (
    <section id="preview" className="hero-console" aria-label="Patient Risk Console interactive preview" tabIndex={-1}>
      <div className="console-header">
        <div className="console-title">
          <motion.span className="console-brand"
            initial={false} animate={{ y: reduce ? 0 : [0, -3, 0] }}
            transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : 0.37 }}>
            <Activity aria-hidden="true" />
          </motion.span>
          <div>
            <h2>Patient Risk Console</h2>
            <p>Illustrative example, not real data</p>
          </div>
        </div>
        <div className="console-toggle" role="group" aria-label="Choose preview audience">
          <button type="button" aria-pressed={view === "clinician"} aria-controls={panelId}
            onClick={() => setView("clinician")}><Stethoscope aria-hidden="true" /> Clinician View</button>
          <button type="button" aria-pressed={view === "patient"} aria-controls={panelId}
            onClick={() => setView("patient")}><UserRound aria-hidden="true" /> Patient View</button>
        </div>
      </div>
      <div className="console-content">
        <div className="console-metrics">
          <div className="console-panel console-risk">
            <RiskGauge />
            <div>
              <h3>Risk score</h3>
              <span className="console-risk-badge"><span /> Moderate</span>
            </div>
          </div>
          {sampleMarkers.map(({ label, value, unit }, index) => {
            const Icon = markerIcons[index];
            return (
              <div className="console-panel console-metric" key={label}>
                <span className="console-metric-label"><Icon aria-hidden="true" /> {label}</span>
                <p><strong>{value}</strong><small>{unit}</small></p>
              </div>
            );
          })}
        </div>
        <div id={panelId} className="console-view">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={view}
              initial={reduce ? false : { opacity: 0, y: 7 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 1 } : { opacity: 0, y: -5 }}
              transition={{ duration: reduce ? 0 : 0.18, ease }}
              className={view === "clinician" ? "console-detail-grid" : "console-patient"}>
              {view === "clinician" ? (
                <><SampleTrend selected={selectedMonth} onSelect={setSelectedMonth} /><FeatureContributions /></>
              ) : (
                <div className="console-panel console-patient-panel">
                  <span className="console-brand"><UserRound aria-hidden="true" /></span>
                  <div>
                    <h3>What does moderate mean?</h3>
                    <p>This example falls in the middle of the research score range. The score and its contributing factors can help someone ask more informed questions.</p>
                  </div>
                  <ul aria-label="Main factors in this example">
                    <li>Average blood sugar <span>HbA1c</span></li>
                    <li>Body mass index <span>BMI</span></li>
                    <li>Blood sugar at measurement <span>Blood glucose</span></li>
                  </ul>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <p className="console-footer"><span /> Synthetic example <span className="console-footer-divider" /> Predefined sample values</p>
      </div>
    </section>
  );
}

export default function HeroSection() {
  const reduce = useReducedMotion();
  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduce ? 0 : 0.55, delay: reduce ? 0 : delay, ease },
  });

  return (
    <section className="landing-hero" aria-labelledby="landing-title">
      <motion.div className="landing-hero-art" aria-hidden="true"
        style={{ backgroundImage: `url("${clinicalWave}")` }}
        initial={reduce ? false : { scale: 1.035 }} animate={{ scale: 1 }}
        transition={{ duration: reduce ? 0 : 1.4, ease }} />
      <div className="landing-shell hero-grid">
        <div className="hero-copy">
          <motion.p {...fade()} className="hero-label"><Braces aria-hidden="true" /> Open-source clinical decision support</motion.p>
          <h1 id="landing-title">
            <motion.span {...fade(0.06)}>See Beyond the Numbers.</motion.span>{" "}
            <motion.span {...fade(0.14)}>Understand the Risk.</motion.span>
          </h1>
          <motion.p {...fade(0.22)} className="hero-description">
            Explore interpretable diabetes risk assessment and see which health markers shape the score in clinician and patient views.
          </motion.p>
          <motion.div {...fade(0.29)} className="hero-actions">
            <a href="#preview" className="landing-button landing-button-primary">Explore the Platform <ArrowRight aria-hidden="true" /></a>
            <a href={repositoryUrl} target="_blank" rel="noreferrer" className="landing-button landing-button-secondary"><Github aria-hidden="true" /> Explore on GitHub</a>
          </motion.div>
          <motion.p {...fade(0.35)} className="hero-disclaimer">
            <Info aria-hidden="true" /> Educational and research prototype. For demonstration use only.
          </motion.p>
        </div>
        <motion.div {...fade(0.18)} className="hero-preview-wrap">
          <DashboardPreview />
        </motion.div>
      </div>
      <div className="landing-shell hero-scroll-row">
        <a href="#workflow"><ArrowDown aria-hidden="true" /> How the score is made</a>
      </div>
    </section>
  );
}
