import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Check, Code2, Download,
  Github, GraduationCap, Linkedin, Mail, MapPin, Network, Send, Server,
  Phone, ShieldCheck, Sparkles, Terminal, Wifi,
} from 'lucide-react';
import { Container } from '../components/Container';
import { Header } from '../components/Header';
import { ProjectCard } from '../components/ProjectCard';
import { SectionHeading } from '../components/SectionHeading';
import { verifiedPortfolio } from '../data/verifiedContent';
import { getAssetUrl, portfolioApi } from '../services/api';
import type { PortfolioContent } from '../types';

const focusAreas = [
  { icon: Network, title: 'Network fundamentals', text: 'TCP/IP, subnetting, and foundational network troubleshooting.' },
  { icon: Code2, title: 'Frontend development', text: 'Responsive web interfaces using HTML, CSS, and JavaScript.' },
  { icon: Server, title: 'IT systems', text: 'Core knowledge in operating systems, databases, and administration.' },
];

export function HomePage() {
  const [content, setContent] = useState<PortfolioContent>(verifiedPortfolio);
  const [contentSource, setContentSource] = useState<'local' | 'api'>('local');
  const [apiError, setApiError] = useState('');
  const [formState, setFormState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [menuRefresh, setMenuRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    portfolioApi.get().then((data) => {
      if (active) {
        setContent(data);
        setContentSource('api');
        setApiError('');
      }
    }).catch((error: unknown) => {
      if (active) setApiError(error instanceof Error ? error.message : 'Portfolio API is unavailable.');
    });
    return () => { active = false; };
  }, [menuRefresh]);

  const groupedSkills = useMemo(() => {
    return content.skills.reduce<Record<string, typeof content.skills>>((groups, skill) => {
      (groups[skill.category] ??= []).push(skill);
      return groups;
    }, {});
  }, [content.skills]);

  async function submitContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormState('sending');
    setFormError('');
    setFormSuccess('');
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await portfolioApi.sendMessage({
        name: String(data.get('name') ?? ''),
        email: String(data.get('email') ?? ''),
        subject: String(data.get('subject') ?? ''),
        message: String(data.get('message') ?? ''),
      });
      form.reset();
      setFormState('sent');
      setFormSuccess('Your message was received. Thank you for getting in touch.');
    } catch (error) {
      setFormState('error');
      setFormError(error instanceof Error ? error.message : 'Unable to send your message. Please try again.');
    }
  }

  const profile = content.settings;
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header />
      {apiError && (
        <div className="api-notice" role="status">
          <span>Live content unavailable ({apiError}); showing verified résumé details.</span>
          <button onClick={() => setMenuRefresh((value) => value + 1)}>Retry</button>
        </div>
      )}
      <main id="main-content">
        <section className="hero-section" id="home">
          <Container className="hero-grid">
            <motion.div className="hero-copy" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
              <span className="status-line"><span className="status-dot" /> Information Technology student · {profile.location}</span>
              <h1>Building a strong foundation in <span>networks & technology.</span></h1>
              <p className="hero-intro">{profile.bio}</p>
              <div className="hero-actions">
                <a className="button button-primary" href="#projects">Explore my work <ArrowRight size={17} /></a>
                <a className="button button-quiet" href="#contact">Get in touch <ArrowUpRight size={16} /></a>
              </div>
              <div className="hero-meta">
                <a href={profile.githubUrl} target="_blank" rel="noreferrer"><Github size={17} /> GitHub</a>
                <a href={profile.linkedinUrl} target="_blank" rel="noreferrer"><Linkedin size={17} /> LinkedIn</a>
                <a href={`mailto:${profile.email}`}><Mail size={17} /> Email</a>
              </div>
            </motion.div>
            <motion.div className="hero-visual" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.12 }}>
              <div className="visual-orbit orbit-one" />
              <div className="visual-orbit orbit-two" />
              <div className="portrait-frame">
                <img src="/photo_2026-05-10_10-00-05.jpg" alt={`Portrait of ${profile.fullName}`} fetchPriority="high" />
              </div>
              <div className="floating-label label-network"><Wifi size={16} /> Network engineering</div>
              <div className="floating-label label-code"><Terminal size={16} /> Learning by building</div>
              <div className="visual-caption"><span>BAHIR DAR, ETHIOPIA</span><span>INFORMATION TECHNOLOGY</span></div>
            </motion.div>
          </Container>
          <a className="scroll-cue" href="#about"><ArrowDown size={16} /> Scroll to explore</a>
        </section>

        <section className="section-block about-section" id="about">
          <Container className="about-grid">
            <div className="about-aside">
              <SectionHeading eyebrow="01 / A little about me" title="Curious by nature. Grounded in technology." />
              <p className="about-copy">{profile.bio}</p>
              <div className="location-chip"><MapPin size={16} /> {profile.location}</div>
            </div>
            <div className="about-facts">
              <div className="fact-card"><span className="fact-icon"><GraduationCap size={19} /></span><span className="fact-label">Currently</span><strong>BSc in Information Technology</strong><small>Bahir Dar University · In progress</small></div>
              <div className="fact-card"><span className="fact-icon"><Network size={19} /></span><span className="fact-label">Focus</span><strong>Computer networking</strong><small>TCP/IP, subnetting & troubleshooting</small></div>
              <div className="fact-card"><span className="fact-icon"><Sparkles size={19} /></span><span className="fact-label">Languages</span><strong>{profile.languages.join(' · ')}</strong><small>As listed in my résumé</small></div>
            </div>
          </Container>
        </section>

        <section className="section-block education-section" id="education">
          <Container>
            <SectionHeading eyebrow="02 / Education" title="Learning with purpose." description="My current academic path and the foundations I'm developing along the way." />
            <div className="education-list">
              {content.education.map((item) => (
                <article className="education-card" key={item.id}>
                  <div className="education-mark"><GraduationCap size={22} /></div>
                  <div className="education-main">
                    <div className="education-topline"><span>{item.location}</span><span>{item.startDate} — {item.endDate ?? 'Present'}</span></div>
                    <h3>{item.degree}</h3>
                    <p className="education-school">{item.institution}</p>
                    <p>{item.description}</p>
                    <span className="status-pill">{item.status}</span>
                  </div>
                </article>
              ))}
              {content.courses.length > 0 && (
                <div className="coursework-card">
                  <BookOpen size={19} />
                  <div><h3>Coursework & learning</h3><div className="tag-list">{content.courses.map((course) => <span className="tag" key={course}>{course}</span>)}</div></div>
                </div>
              )}
            </div>
          </Container>
        </section>

        <section className="section-block skills-section" id="skills">
          <Container>
            <SectionHeading eyebrow="03 / Technical skills" title="The tools and concepts I'm working with." description="Skills and subjects listed in my résumé—no proficiency scores or inflated ratings." />
            <div className="skills-grid">
              {Object.entries(groupedSkills).map(([category, skills]) => (
                <article className="skill-group" key={category}>
                  <div className="skill-group-head"><span className="skill-icon">{category === 'Networking' ? <Network size={19} /> : category === 'Frontend' ? <Code2 size={19} /> : <Server size={19} />}</span><h3>{category}</h3></div>
                  <div className="skill-tags">{skills.map((skill) => <span key={skill.id}>{skill.name}</span>)}</div>
                </article>
              ))}
            </div>
            <div className="tools-note"><ShieldCheck size={17} /><span>Focused on solid fundamentals, practical labs, and continuous learning.</span></div>
          </Container>
        </section>

        {content.experience.length > 0 && (
          <section className="section-block experience-section" id="experience">
            <Container>
              <SectionHeading eyebrow="04 / Experience" title="Experience" />
              <div className="timeline">
                {content.experience.map((item) => (
                  <article className="timeline-item" key={item.id}>
                    <span>{item.startDate} — {item.endDate ?? 'Present'}</span><h3>{item.role}</h3><strong>{item.company} · {item.location}</strong><p>{item.description}</p>
                  </article>
                ))}
              </div>
            </Container>
          </section>
        )}

        <section className="section-block projects-section" id="projects">
          <Container>
            <SectionHeading eyebrow="04 / Selected projects" title="Learning through real builds." description="Projects verified against the repositories on my GitHub account." />
            <div className="projects-grid">
              {content.projects.map((project, index) => <ProjectCard key={project.id} project={project} index={index} />)}
            </div>
            <a className="text-link github-link" href={profile.githubUrl} target="_blank" rel="noreferrer">Find me on GitHub <ArrowUpRight size={16} /></a>
          </Container>
        </section>

        <section className="section-block focus-section" id="services">
          <Container>
            <SectionHeading eyebrow="05 / Services & areas of focus" title="What I'm learning and can contribute." description="These are areas grounded in my résumé and current studies, not claims of professional service history." />
            <div className="focus-grid">
              {focusAreas.map(({ icon: Icon, title, text }) => <article className="focus-card" key={title}><span><Icon size={20} /></span><h3>{title}</h3><p>{text}</p></article>)}
            </div>
            <div className="interest-row"><strong>Areas of interest</strong>{profile.interests.map((interest) => <span className="tag" key={interest}>{interest}</span>)}</div>
          </Container>
        </section>

        <section className="section-block certifications-section" id="certifications">
          <Container>
            <SectionHeading eyebrow="06 / Certifications" title="Courses & credentials." description="Items named in my résumé. Credential links are shown only when available." />
            <div className="certification-list">
              {content.certifications.map((cert) => (
                <article className="certification-card" key={cert.id}>
                  <span className="cert-icon"><Check size={19} /></span>
                  <div><h3>{cert.name}</h3>{cert.issuer && <p>{cert.issuer}</p>}</div>
                  {cert.issuedAt && <span className="cert-date">{cert.issuedAt}</span>}
                  {cert.credentialUrl && <a href={cert.credentialUrl} target="_blank" rel="noreferrer" aria-label={`View ${cert.name} credential`}><ArrowUpRight size={18} /></a>}
                </article>
              ))}
            </div>
          </Container>
        </section>

        <section className="section-block resume-section" id="resume">
          <Container className="resume-card">
            <div><span className="eyebrow">07 / Résumé</span><h2>More about my background.</h2><p>Download the résumé used to verify the information on this page.</p></div>
            <a className="button button-primary" href={getAssetUrl(profile.resumePath) || '/Alemneh_Enawgaw_FlowCV_Resume_2026-05-06.pdf'} download><Download size={17} /> Download résumé</a>
          </Container>
        </section>

        <section className="section-block contact-section" id="contact">
          <Container className="contact-grid">
            <div className="contact-copy">
              <SectionHeading eyebrow="08 / Contact" title="Let's start a conversation." description="Open to connecting about technology, learning opportunities, or a project." />
              <a className="contact-email" href={`mailto:${profile.email}`}><Mail size={19} /> {profile.email} <ArrowUpRight size={16} /></a>
              <a className="contact-email contact-phone" href={`tel:${profile.phone}`}><Phone size={18} /> {profile.phone}</a>
              <div className="contact-socials">
                <a href={profile.githubUrl} target="_blank" rel="noreferrer"><Github size={18} /> GitHub <ArrowUpRight size={14} /></a>
                <a href={profile.linkedinUrl} target="_blank" rel="noreferrer"><Linkedin size={18} /> LinkedIn <ArrowUpRight size={14} /></a>
              </div>
            </div>
            <form className="contact-form" onSubmit={submitContact}>
              <div className="form-row"><label>Your name<input name="name" autoComplete="name" minLength={2} maxLength={100} required /></label><label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label></div>
              <label>Subject<input name="subject" minLength={4} maxLength={160} required /></label>
              <label>Message<textarea name="message" rows={5} minLength={10} maxLength={5000} required /></label>
              <button className="button button-primary submit-button" type="submit" disabled={formState === 'sending'}>{formState === 'sending' ? 'Sending…' : 'Send message'} <Send size={16} /></button>
              {formSuccess && <p className="form-feedback success" role="status">{formSuccess}</p>}
              {formError && <p className="form-feedback error" role="alert">{formError}</p>}
            </form>
          </Container>
        </section>
      </main>
      <footer className="site-footer">
        <Container className="footer-inner">
          <a className="brand" href="#home"><span className="brand-mark">A</span><span>alemneh<span className="brand-dot">.</span></span></a>
          <p>© {new Date().getFullYear()} {profile.fullName}. Built with care.</p>
          <a href="#home">Back to top <ArrowUpRight size={15} /></a>
        </Container>
      </footer>
      <span className="sr-only" aria-live="polite">{contentSource === 'api' ? 'Portfolio content updated.' : ''}</span>
    </>
  );
}
