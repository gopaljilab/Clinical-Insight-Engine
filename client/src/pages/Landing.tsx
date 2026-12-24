import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useLocation } from "wouter";
import {
  ArrowRight, CheckCircle2, ChevronRight, Database, EyeOff, Github, Layers3,
  Linkedin, Menu, MessageSquare, ScanText, Unplug, UsersRound, X,
} from "lucide-react";
import CTASection from "@/components/landing/CTASection";
import FeaturesSection from "@/components/landing/FeaturesSection";
import HeroSection from "@/components/landing/HeroSection";
import LandingIntro from "@/components/landing/LandingIntro";
import ModelTransparency from "@/components/landing/ModelTransparency";
import StatsSection from "@/components/landing/StatsSection";
import { FaqItem, Reveal, ScrollProgress, ScrollRiskStory, StaggerGroup, StaggerItem } from "@/components/landing/ScrollEffects";
import { repositoryUrl } from "@/components/landing/content";
import ThemeToggle from "@/components/ThemeToggle";
import "@/components/landing/landing.css";

const navLinks = [
  { id: "features", label: "Features" },
  { id: "workflow", label: "How It Works" },
  { id: "architecture", label: "Model & Privacy" },
  { id: "faq", label: "FAQ" },
];

const problems = [
  { icon: EyeOff, title: "Opaque predictions", description: "A score alone gives readers little insight into which inputs shaped it." },
  { icon: Unplug, title: "Fragmented clinical information", description: "Relevant markers can be spread across forms, files, and records." },
  { icon: ScanText, title: "Difficult-to-understand outputs", description: "Technical results can be hard to discuss with patients." },
];

const solutions = [
  { icon: Layers3, title: "Interpretable logistic regression", description: "See the contribution of each encoded input alongside the score." },
  { icon: Database, title: "Structured clinical inputs", description: "Review routine markers in one consistent assessment." },
  { icon: UsersRound, title: "Clinician and patient views", description: "Choose detailed model output or a plain-language explanation." },
];

const faqs = [
  {
    question: "Can I use this to diagnose diabetes?",
    answer: "Clinical Insight Engine is an educational and research prototype. Its bundled model uses synthetic training records. A healthcare professional should interpret clinical findings and make a diagnosis.",
  },
  {
    question: "How is the score calculated?",
    answer: "The model encodes and scales the inputs, then applies balanced logistic regression. It presents a research score between 0 and 100 alongside a category and feature contributions.",
  },
  {
    question: "What data formats can I use?",
    answer: "The platform supports assessment forms, CSV batch import, and FHIR R4 bundles with supported Patient, Observation, and DocumentReference resources.",
  },
  {
    question: "Can I export and share an assessment?",
    answer: "You can export assessment history as CSV or generate PDF reports. Clinicians can also explicitly share individual assessments with a verified patient portal account.",
  },
  {
    question: "How is sensitive information handled?",
    answer: "The prototype includes access controls and optional redaction for sensitive text patterns. Use synthetic or appropriately de-identified inputs for demonstrations.",
  },
  {
    question: "Which languages are available?",
    answer: "The application includes English, Spanish, French, Hindi, Chinese, and Arabic interface translations.",
  },
];

function BrandMark() {
  return (
    <a href="#top" className="landing-brand" aria-label="Clinical Insight Engine home">
      <img src="/icon-only.svg" alt="" width="37" height="37" />
      <span>Clinical Insight <strong>Engine</strong></span>
    </a>
  );
}

function LandingNavigation({ onLogin }: { onLogin: () => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>();
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const top = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!top.current || typeof IntersectionObserver === "undefined") return;
    const headerObserver = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      setScrolled(!entry.isIntersecting);
      if (entry.isIntersecting) setActive(undefined);
    });
    headerObserver.observe(top.current);
    const sectionObserver = new IntersectionObserver((entries) => {
      const current = entries.filter((entry) => entry.isIntersecting).at(-1);
      if (current) setActive(current.target.id);
    }, { rootMargin: "-90px 0px -55% 0px" });
    navLinks.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
    return () => {
      headerObserver.disconnect();
      sectionObserver.disconnect();
    };
  }, []);

  function login() {
    setOpen(false);
    onLogin();
  }

  function handleEscape(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && open) {
      setOpen(false);
      menuButton.current?.focus();
    }
  }

  const renderLinks = () => navLinks.map(({ id, label }) => (
    <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}
      onClick={() => { setActive(id); setOpen(false); }}>{label}</a>
  ));

  return (
    <>
      <span id="top" className="landing-top-sentinel" aria-hidden="true" ref={top} />
      <header className="landing-header" data-scrolled={scrolled} onKeyDown={handleEscape}>
        <nav className="landing-shell landing-nav" aria-label="Primary navigation">
          <BrandMark />
          <div className="landing-nav-links">{renderLinks()}</div>
          <div className="landing-nav-actions">
            <ThemeToggle />
            <button type="button" className="landing-nav-login" onClick={login}>Login</button>
            <button type="button" className="landing-button landing-button-primary landing-nav-cta"
              onClick={login}>Get Started <ChevronRight aria-hidden="true" /></button>
            <button type="button" ref={menuButton} className="landing-menu-button" onClick={() => setOpen(!open)}
              aria-expanded={open} aria-controls="landing-mobile-nav"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}>
              {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </nav>
        {open && (
          <nav id="landing-mobile-nav" className="landing-mobile-nav" aria-label="Mobile navigation">
            {renderLinks()}
            <button type="button" onClick={login}>Login</button>
            <button type="button" onClick={login} className="landing-button landing-button-primary">Get Started <ArrowRight aria-hidden="true" /></button>
          </nav>
        )}
      </header>
    </>
  );
}

function ProblemSolution() {
  const columns = [
    { label: "The problem", icon: EyeOff, items: problems, variant: "problem" },
    { label: "Our approach", icon: CheckCircle2, items: solutions, variant: "solution" },
  ];
  return (
    <section className="landing-section" aria-labelledby="problem-title">
      <div className="landing-shell">
        <Reveal className="landing-section-heading">
          <p className="landing-kicker">Why it matters</p>
          <h2 id="problem-title" className="landing-heading">A clearer way to understand risk.</h2>
          <p className="landing-intro">A useful assessment explains how it reached a result and makes that result easier to discuss.</p>
        </Reveal>
        <StaggerGroup className="landing-compare-grid">
          {columns.map(({ label, icon: HeaderIcon, items, variant }) => (
            <StaggerItem key={variant} className="landing-compare-wrap">
              <article className={`landing-compare landing-compare-${variant}`}>
                <div className="landing-compare-label"><HeaderIcon aria-hidden="true" /> <h3>{label}</h3></div>
                <ul>
                  {items.map(({ icon: Icon, title, description }) => (
                    <li key={title}>
                      <Icon aria-hidden="true" />
                      <div><h4>{title}</h4><p>{description}</p></div>
                    </li>
                  ))}
                </ul>
              </article>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}

function LandingFooter() {
  const socialLinks = [
    { label: "GitHub", href: repositoryUrl, icon: Github },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/guptagopal001/", icon: Linkedin },
    { label: "GitHub Issues", href: `${repositoryUrl}/issues`, icon: MessageSquare },
  ];

  return (
    <footer className="landing-footer">
      <div className="landing-shell landing-footer-grid">
        <div>
          <BrandMark />
          <p>Diabetes risk exploration for research and education.</p>
        </div>
        <nav aria-label="Footer navigation">
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms">Terms</a>
          <a href={`${repositoryUrl}/issues`} target="_blank" rel="noreferrer">Contact</a>
        </nav>
        <div className="landing-socials">
          {socialLinks.map(({ label, href, icon: Icon }) => (
            <a key={label} aria-label={label} href={href} target="_blank" rel="noreferrer"><Icon aria-hidden="true" /></a>
          ))}
        </div>
      </div>
    </footer>
  );
}

export default function Landing() {
  const [, setLocation] = useLocation();
  const openLogin = () => setLocation("/login");

  return (
    <div className="premium-landing">
      <LandingIntro />
      <a href="#landing-main" className="landing-skip">Skip to content</a>
      <ScrollProgress />
      <LandingNavigation onLogin={openLogin} />
      <main id="landing-main" tabIndex={-1}>
        <HeroSection />
        <StatsSection />
        <ProblemSolution />
        <ScrollRiskStory />
        <FeaturesSection />
        <ModelTransparency />
        <section id="faq" className="landing-section landing-section-tinted" aria-labelledby="faq-title">
          <div className="landing-shell landing-faq-grid">
            <Reveal className="landing-section-heading">
              <p className="landing-kicker">FAQ</p>
              <h2 id="faq-title" className="landing-heading">Common questions.</h2>
              <p className="landing-intro">What to expect from the model and the workspace.</p>
            </Reveal>
            <Reveal className="landing-faq-entries">
              {faqs.map(({ question, answer }) => <FaqItem key={question} question={question}>{answer}</FaqItem>)}
            </Reveal>
          </div>
        </section>
        <CTASection onLogin={openLogin} />
      </main>
      <LandingFooter />
    </div>
  );
}
