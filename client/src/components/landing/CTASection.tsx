import { ArrowRight, BookOpen, MessageSquare } from "lucide-react";
import { Reveal } from "./ScrollEffects";
import { repositoryUrl } from "./content";

export default function CTASection({ onLogin }: { onLogin: () => void }) {
  return (
    <section id="contact" className="landing-section landing-cta-section" aria-labelledby="landing-cta-title">
      <div className="landing-shell">
        <Reveal className="landing-cta">
          <div>
            <h2 id="landing-cta-title">Take a closer look at the score.</h2>
            <p>Open the workspace or explore the documentation to see how an assessment comes together.</p>
          </div>
          <div className="landing-cta-actions">
            <button type="button" onClick={onLogin} className="landing-button landing-button-primary">
              Get Started <ArrowRight aria-hidden="true" />
            </button>
            <a href={`${repositoryUrl}#readme`} target="_blank" rel="noreferrer" className="landing-button landing-button-secondary">
              <BookOpen aria-hidden="true" /> Read the docs
            </a>
          </div>
        </Reveal>
        <a href={`${repositoryUrl}/issues`} target="_blank" rel="noreferrer" className="landing-demo-link">
          <MessageSquare aria-hidden="true" /> Ask a question or request a demo on GitHub <ArrowRight aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
