import Head from 'next/head'
import Link from 'next/link'

const SERVICES = [
  { icon: '🧭', title: 'AI Strategy & Readiness Consulting', desc: 'We assess your data, systems and processes, then map a pragmatic AI roadmap — what to build first, what to buy, and what to skip.' },
  { icon: '🤖', title: 'Generative AI & Agentic Engineering', desc: 'Multi-step, tool-using AI agents built on Claude, OpenAI, Gemini, Grok and open-weight models — designed to act, not just chat.' },
  { icon: '📚', title: 'Custom LLM & RAG Development', desc: 'Fine-tuning and Retrieval-Augmented Generation pipelines that ground every answer in your own enterprise knowledge.' },
  { icon: '🛡️', title: 'AI Governance & Compliance', desc: 'Guardrails, audit trails and policy enforcement so your AI deployments meet enterprise and regulatory requirements from day one.' },
  { icon: '⚙️', title: 'Data Engineering & MLOps', desc: 'The data foundation, pipelines and MLOps practices that keep AI systems reliable, observable and cost-efficient in production.' },
  { icon: '🧑\u200d💻', title: 'Forward Deployed Engineering', desc: 'Trained, certified Forward Deployed Engineers (FDEs) who embed with your team to design, build and ship custom AI solutions on your infrastructure.' },
]

const ENGAGEMENT_MODELS = [
  { icon: '🚀', title: 'Dedicated AI Team', desc: 'A ready FDE pod — engineers, architects and AI specialists — embedded with your team for the life of the engagement.' },
  { icon: '📦', title: 'Project-Based Delivery', desc: 'Fixed scope, fixed ship date. We define the outcome up front and are accountable for it after go-live, not just a strategy deck.' },
  { icon: '🔗', title: 'Team Extension', desc: 'Augment your existing engineering or data science team with ThinkMindLabs AI talent, on demand, for as long as you need it.' },
]

const INDUSTRIES = [
  { icon: '🏥', title: 'Healthcare', desc: 'Clinical AI agents and documentation support, built on the same stack powering AgentForDoc.ai.' },
  { icon: '🏦', title: 'BFSI & Enterprise', desc: 'Sovereign, compliant voice and agent deployments for regulated enterprises — the foundation behind Pravakta.ai.' },
  { icon: '🛍️', title: 'Retail & D2C', desc: 'Conversational commerce and customer engagement agents, the same category TalkBuy.ai is built for.' },
  { icon: '🏪', title: 'SMB & Local Business', desc: 'Fast, affordable AI agents for small and growing businesses — the model behind Talkbu.com.' },
]

export default function Services() {
  return (
    <>
      <Head>
        <title>AI Consulting, Engineering & Delivery Services — ThinkMindLabs</title>
        <meta name="description" content="ThinkMindLabs AI Consulting, Engineering, Development and Delivery services for enterprise and growth-stage businesses in India and globally — strategy, agentic AI, RAG, governance and Forward Deployed Engineering." />
      </Head>

      <div className="page-hero">
        <div className="container">
          <span className="section-label">Services</span>
          <h1 className="section-title" style={{ fontSize: 'clamp(48px, 6vw, 80px)', marginBottom: 14 }}>
            AI Consulting,<br /><em>Engineering & Delivery.</em>
          </h1>
          <p className="section-body" style={{ maxWidth: 640 }}>
            Beyond our products, ThinkMindLabs runs a hands-on AI consulting and engineering practice — helping enterprise and growth-stage businesses across India and the globe go from AI idea to production, with a team trained and certified across every major LLM.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 24 }}>
            <Link href="/consult" className="btn btn-orange">Get an AI Solution Brief →</Link>
            <Link href="/contact" className="btn btn-ghost" style={{ border: '1px solid rgba(255,255,255,0.12)', color: 'var(--color-text-primary)' }}>Talk to Our Team →</Link>
          </div>
        </div>
      </div>

      {/* Service pillars */}
      <section className="section" style={{ paddingTop: 48 }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <span className="section-label">What We Do</span>
            <h2 className="section-title">Six capabilities.<br /><em>One accountable team.</em></h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }} className="values-grid">
            {SERVICES.map(s => (
              <div key={s.title} style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-xl)', padding: '22px 20px', transition: 'border-color 0.3s ease' }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(255,98,0,0.3)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--color-border)'}
              >
                <div style={{ fontSize: 26, marginBottom: 12 }}>{s.icon}</div>
                <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 6, letterSpacing: '-0.01em' }}>{s.title}</p>
                <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', lineHeight: 1.65 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Engagement models */}
      <section className="section" style={{ background: 'linear-gradient(to bottom, transparent, rgba(255,98,0,0.02), transparent)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <span className="section-label">How We Engage</span>
            <h2 className="section-title">Pick the model<br /><em>that fits your team.</em></h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }} className="values-grid">
            {ENGAGEMENT_MODELS.map(m => (
              <div key={m.title} style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-xl)', padding: '22px 20px' }}>
                <div style={{ fontSize: 26, marginBottom: 12 }}>{m.icon}</div>
                <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 6, letterSpacing: '-0.01em' }}>{m.title}</p>
                <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', lineHeight: 1.65 }}>{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Industries */}
      <section className="section">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <span className="section-label">Industries We Serve</span>
            <h2 className="section-title">Sector expertise,<br /><em>built into the stack.</em></h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }} className="about-grid-4">
            {INDUSTRIES.map(i => (
              <div key={i.title} style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-xl)', padding: '28px 24px' }}>
                <div style={{ fontSize: 32, marginBottom: 16 }}>{i.icon}</div>
                <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 8, letterSpacing: '-0.01em' }}>{i.title}</p>
                <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', lineHeight: 1.65 }}>{i.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="container">
          <h2 className="cta-title">Have a problem<br />worth <em>solving?</em></h2>
          <p className="cta-subtitle">Describe it in our AI Solution Brief tool, or talk to our team directly — wherever you are in India or around the globe.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/consult" className="btn btn-orange" style={{ padding: '14px 32px', fontSize: 15 }}>Get an AI Solution Brief →</Link>
            <Link href="/contact" className="btn btn-ghost" style={{ border: '1px solid rgba(255,255,255,0.12)', padding: '14px 24px', color: 'var(--color-text-primary)' }}>Contact Us →</Link>
          </div>
        </div>
      </section>

      <style dangerouslySetInnerHTML={{
        __html: `
        @media (max-width: 900px) {
          .about-grid-4 { grid-template-columns: repeat(2, 1fr) !important; }
          .values-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 600px) {
          .about-grid-4 { grid-template-columns: 1fr !important; }
          .values-grid { grid-template-columns: 1fr !important; }
        }
      `}} />
    </>
  )
}
