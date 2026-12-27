import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sun,
  Moon,
  Menu,
  X,
  ArrowRight,
  ExternalLink,
  Mail,
  MapPin,
  GraduationCap,
  Award,
  Send,
  CheckCircle2,
  AlertCircle,
  Lock,
} from 'lucide-react';
import {
  PortfolioData,
  ProjectItem,
  GalleryItem,
} from '../types/portfolio';
import { SafeImage } from './SafeImage';
import { CampusMap } from './CampusMap';
import { submitContactMessage } from '../lib/portfolioService';
import { sanitizeHref } from '../lib/validation';
import { parseFirestoreErrorMessage } from '../lib/firebase';

interface PortfolioViewProps {
  data: PortfolioData;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigateAdmin: () => void;
  previewMode?: boolean;
  onExitPreview?: () => void;
}

export function PortfolioView({
  data,
  theme,
  onToggleTheme,
  onNavigateAdmin,
  previewMode = false,
  onExitPreview,
}: PortfolioViewProps) {
  const { config, education, skills, projects, gallery, achievements } = data;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [skillFilter, setSkillFilter] = useState('All');
  const [projectFilter, setProjectFilter] = useState('All');
  const [galleryFilter, setGalleryFilter] = useState('All');

  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const [formState, setFormState] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{ type: 'idle' | 'success' | 'error'; message: string }>({
    type: 'idle',
    message: '',
  });

  const visibleNavItems = useMemo(
    () => config.navItems.filter((item) => item.visible),
    [config.navItems]
  );

  const skillCategories = useMemo(
    () => ['All', ...Array.from(new Set(skills.map((s) => s.category)))],
    [skills]
  );
  const projectCategories = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.category)))],
    [projects]
  );
  const galleryCategories = useMemo(
    () => ['All', ...Array.from(new Set(gallery.map((g) => g.category)))],
    [gallery]
  );

  const filteredSkills =
    skillFilter === 'All' ? skills : skills.filter((s) => s.category === skillFilter);
  const filteredProjects =
    projectFilter === 'All' ? projects : projects.filter((p) => p.category === projectFilter);
  const filteredGallery =
    galleryFilter === 'All' ? gallery : gallery.filter((g) => g.category === galleryFilter);

  const fullLocationLabel = [
    config.locationMunicipality,
    config.locationDistrict,
    config.locationProvince,
    config.locationCountry,
  ]
    .filter(Boolean)
    .join(', ');

  // Track active section while scrolling
  useEffect(() => {
    const sections = visibleNavItems
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [visibleNavItems]);

  // ESC closes modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProject(null);
        setLightboxItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) {
      setSubmitStatus({
        type: 'success',
        message: 'Preview mode active — messages are sent when viewing the live site.',
      });
      return;
    }
    setSubmitting(true);
    setSubmitStatus({ type: 'idle', message: '' });
    try {
      await submitContactMessage(formState);
      setFormState({ name: '', email: '', subject: '', message: '' });
      setSubmitStatus({
        type: 'success',
        message: 'Thank you for reaching out. Your message has been delivered securely.',
      });
    } catch (err) {
      setSubmitStatus({
        type: 'error',
        message: parseFirestoreErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#050b18] text-slate-900 dark:text-slate-100 transition-colors duration-300">
      {/* Preview mode bar */}
      {previewMode && onExitPreview && (
        <div className="sticky top-0 z-50 bg-blue-700 text-white px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm">
          <span className="font-medium">
            Draft Preview Mode — Showing unpublished edits
          </span>
          <button
            type="button"
            onClick={onExitPreview}
            className="px-3 py-1 rounded-md bg-white/15 hover:bg-white/25 font-medium transition-colors whitespace-nowrap shrink-0"
          >
            Back to Admin
          </button>
        </div>
      )}

      {/* Top Navigation */}
      <header
        className={`sticky ${previewMode ? 'top-[40px]' : 'top-0'} z-40 glass-nav`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Brand Zone */}
          <button
            type="button"
            onClick={() => scrollToSection('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
          >
            {config.logoUrl && (
              <SafeImage
                src={config.logoUrl}
                alt={config.siteName}
                fallbackIcon="avatar"
                fallbackLabel={config.logoText}
                className="w-7 h-7 rounded-md object-cover"
              />
            )}
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {config.siteName}
            </span>
          </button>

          {/* Desktop Navigation (8 sections, single-line concise links) */}
          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-5 text-[13px] font-medium"
          >
            {visibleNavItems.map((item) => {
              const shortLabel = item.label.replace(/^My\s+/i, '').replace(/\s+Me$/i, '');
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded ${
                    isActive
                      ? 'text-blue-600 dark:text-sky-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {shortLabel}
                  {isActive && (
                    <span
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Action Zone */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="xl:hidden w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              aria-label="Mobile navigation"
              className="xl:hidden border-t border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#050b18]/95 backdrop-blur-xl"
            >
              <div className="max-w-7xl mx-auto px-4 py-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {visibleNavItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className={`px-3 py-2.5 rounded-lg text-left text-sm font-medium transition-colors whitespace-nowrap ${
                      activeSection === item.id
                        ? 'bg-blue-600/10 text-blue-700 dark:bg-sky-500/15 dark:text-sky-300'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* 1. HOME / HERO SECTION */}
        <section
          id="home"
          className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800/60"
        >
          {/* Welcome Banner Backdrop */}
          <div className="absolute inset-0">
            <SafeImage
              src={config.bannerUrl}
              alt="Personal portfolio atmospheric backdrop"
              className="w-full h-full object-cover opacity-20 dark:opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-50/80 via-slate-50/90 to-slate-50 dark:from-[#050b18]/75 dark:via-[#050b18]/85 dark:to-[#050b18]" />
          </div>

          {/* Animated electric-blue atmospheric orbs (compositor-only) */}
          <div
            aria-hidden="true"
            className="hero-orb pointer-events-none absolute -top-24 -left-24 w-[32rem] h-[32rem] rounded-full blur-[110px]"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          />
          <div
            aria-hidden="true"
            className="hero-orb-delayed pointer-events-none absolute top-20 -right-24 w-[28rem] h-[28rem] rounded-full blur-[120px] opacity-40"
            style={{ backgroundColor: 'var(--accent-secondary)' }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-stretch">
              {/* Left Typographic Anchor */}
              <motion.div
                initial={{ opacity: 1, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7 flex flex-col justify-center"
              >
                <p
                  className="text-sm font-medium tracking-wide mb-4"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  {config.heroWelcome}
                </p>

                <h1
                  className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.06]"
                  style={{ fontSize: 'clamp(2.5rem, 5.2vw, 4.25rem)', textWrap: 'balance' }}
                >
                  {config.heroTitle}
                </h1>

                <p className="mt-5 text-lg sm:text-xl font-medium text-slate-700 dark:text-slate-200 tracking-tight">
                  {config.heroSubtitle}
                </p>

                <p className="mt-6 text-base text-slate-600 dark:text-slate-300/90 leading-relaxed max-w-2xl">
                  {config.heroIntro}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => scrollToSection('projects')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    {config.heroCtaPrimary || 'Explore Projects'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('contact')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold glass-panel text-slate-900 dark:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap shrink-0"
                  >
                    {config.heroCtaSecondary || 'Contact Me'}
                  </button>
                </div>

                {/* Quiet inline origin metadata (zero pills) */}
                <div className="mt-10 pt-6 border-t border-slate-300/70 dark:border-slate-700/60 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <span>{config.schoolName}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {config.locationMunicipality}, {config.locationDistrict}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{config.locationCountry}</span>
                </div>
              </motion.div>

              {/* Right Portrait Showcase */}
              <motion.div
                initial={{ opacity: 1, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5 flex"
              >
                <div className="relative w-full aspect-[3/4] sm:aspect-[4/5] lg:aspect-auto lg:min-h-[460px] rounded-2xl overflow-hidden glass-panel shadow-2xl shadow-blue-950/15 dark:shadow-black/45">
                  <SafeImage
                    src={config.profilePhotoUrl}
                    alt={`Portrait of ${config.heroTitle.replace(/^I'm\s+/i, '')}`}
                    fallbackIcon="avatar"
                    fallbackLabel="SB"
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-6">
                    <p className="text-base font-semibold text-white">
                      Sandesh Baduwal
                    </p>
                    <p className="text-xs text-slate-200/90 mt-0.5">
                      {config.logoText} · {config.locationDistrict}, {config.locationCountry}
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Full-width concise identity row below hero split */}
            <div className="mt-14 pt-8 border-t border-slate-200/90 dark:border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Personal Brand</p>
                <p className="mt-1 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                  {config.siteName}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Campus</p>
                <p className="mt-1 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                  GMC School
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Province & District</p>
                <p className="mt-1 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                  {config.locationProvince}, {config.locationDistrict}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Projects & Works</p>
                <p className="mt-1 text-sm sm:text-base font-semibold font-mono-data text-slate-900 dark:text-slate-100">
                  {projects.length} projects · {achievements.length} milestones
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. ABOUT ME */}
        <section id="about" className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="font-editorial italic text-base text-blue-600 dark:text-sky-400 mb-2">
                About Me
              </p>
              <h2
                className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight"
                style={{ textWrap: 'balance' }}
              >
                {config.aboutTitle}
              </h2>
              <div className="mt-8 space-y-3 text-sm border-t border-slate-200 dark:border-slate-800 pt-6">
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">Name</span>
                  <span className="font-medium text-right">Sandesh Baduwal</span>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">Municipality</span>
                  <span className="font-medium text-right">{config.locationMunicipality}</span>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">District</span>
                  <span className="font-medium text-right">{config.locationDistrict}</span>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">Province</span>
                  <span className="font-medium text-right">{config.locationProvince}</span>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">Country</span>
                  <span className="font-medium text-right">{config.locationCountry}</span>
                </div>
                <div className="flex justify-between gap-4 py-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Email</span>
                  <a
                    href={`mailto:${config.contactEmail}`}
                    className="font-medium text-blue-600 dark:text-sky-400 hover:underline text-right break-all"
                  >
                    {config.contactEmail}
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-4 text-base text-slate-700 dark:text-slate-300 leading-relaxed max-w-[68ch]">
                {config.aboutBio
                  .split('\n')
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
              </div>

              {config.aboutHighlights.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {config.aboutHighlights.map((item, idx) => (
                    <div key={idx} className="glass-panel rounded-xl p-5">
                      <p className="font-mono-data text-xs text-blue-600 dark:text-sky-400 mb-2">
                        {String(idx + 1).padStart(2, '0')}.
                      </p>
                      <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                        {item}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 3. EDUCATION */}
        <section
          id="education"
          className="py-20 sm:py-24 border-t border-slate-200/80 dark:border-slate-800/60 bg-white/50 dark:bg-[#071022]/60"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="font-editorial italic text-base text-blue-600 dark:text-sky-400 mb-2">
                Education
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Academic journey
              </h2>
            </div>

            <div className="space-y-6">
              {education.map((edu, index) => (
                <article
                  key={edu.id}
                  className="glass-panel rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6"
                >
                  <div className="lg:col-span-4 space-y-1">
                    <div className="flex items-center gap-2 text-blue-600 dark:text-sky-400 text-xs font-mono-data">
                      <GraduationCap className="w-4 h-4" />
                      <span>{edu.period}</span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white pt-1">
                      {edu.institution}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{edu.location}</p>
                  </div>
                  <div className="lg:col-span-8 space-y-4">
                    <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
                      {String(index + 1).padStart(2, '0')}. {edu.program}
                    </p>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      {edu.description}
                    </p>
                    {edu.highlights.length > 0 && (
                      <ul className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
                        {edu.highlights.map((h, i) => (
                          <li
                            key={i}
                            className="text-sm text-slate-600 dark:text-slate-400 flex items-start gap-2.5"
                          >
                            <span aria-hidden="true" className="text-blue-600 dark:text-sky-400">
                              —
                            </span>
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 4. MY SKILLS */}
        <section id="skills" className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <div>
              <p className="font-editorial italic text-base text-blue-600 dark:text-sky-400 mb-2">
                My Skills
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Capabilities & tools
              </h2>
            </div>

            {skillCategories.length > 2 && (
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/70">
                {skillCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSkillFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      skillFilter === cat
                        ? 'bg-white dark:bg-[#0a1428] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSkills.map((skill) => (
              <div key={skill.id} className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <span>{skill.category}</span>
                    <span className="font-mono-data font-medium text-slate-800 dark:text-slate-200">
                      {skill.level}%
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{skill.name}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    {skill.summary}
                  </p>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(0, skill.level))}%`,
                      background: `linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. MY PROJECTS */}
        <section
          id="projects"
          className="py-20 sm:py-24 border-t border-slate-200/80 dark:border-slate-800/60 bg-white/50 dark:bg-[#071022]/60"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
              <div>
                <p className="font-editorial italic text-base text-blue-600 dark:text-sky-400 mb-2">
                  My Projects
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Selected work
                </h2>
              </div>

              {projectCategories.length > 2 && (
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/70">
                  {projectCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setProjectFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        projectFilter === cat
                          ? 'bg-white dark:bg-[#0a1428] text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProjects.map((project) => (
                <article
                  key={project.id}
                  onClick={() => setSelectedProject(project)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedProject(project);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  className="group glass-panel rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-transform duration-200 hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    <SafeImage
                      src={project.imageUrl}
                      alt={project.title}
                      fallbackLabel={project.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6 flex flex-col flex-1 justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                        <span>{project.category}</span>
                        {project.year && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-data">{project.year}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors">
                        {project.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                        {project.summary}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 dark:border-slate-800/70 text-xs">
                      <span className="text-slate-500 dark:text-slate-400 truncate pr-3">
                        {project.tags.slice(0, 3).join(' · ')}
                      </span>
                      <span className="font-semibold text-blue-600 dark:text-sky-400 whitespace-nowrap shrink-0">
                        View details
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. MY GALLERY */}
        <section id="gallery" className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <div>
              <p className="font-editorial italic text-base text-blue-600 dark:text-sky-400 mb-2">
                My Gallery
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Captured moments
              </h2>
            </div>

            {galleryCategories.length > 2 && (
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/70">
                {galleryCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGalleryFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      galleryFilter === cat
                        ? 'bg-white dark:bg-[#0a1428] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
            {filteredGallery.map((item, idx) => {
              const spanClass =
                idx === 0
                  ? 'lg:col-span-7 aspect-[16/10]'
                  : idx === 1
                    ? 'lg:col-span-5 aspect-[16/10] lg:aspect-auto lg:h-full'
                    : 'lg:col-span-6 aspect-[16/10]';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className={`group relative rounded-2xl overflow-hidden text-left border border-slate-200 dark:border-slate-800/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${spanClass}`}
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    fallbackLabel={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent flex flex-col justify-end p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-xs text-slate-200/85">
                      <span>{item.category}</span>
                      {item.date && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-data">{item.date}</span>
                        </>
                      )}
                    </div>
                    <p className="text-lg font-bold text-white mt-1">{item.title}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 7. MY ACHIEVEMENTS */}
        <section
          id="achievements"
          className="py-20 sm:py-24 border-t border-slate-200/80 dark:border-slate-800/60 bg-white/50 dark:bg-[#071022]/60"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="font-editorial italic text-base text-blue-600 dark:text-sky-400 mb-2">
                My Achievements
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Milestones & recognition
              </h2>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800/80 border-t border-b border-slate-200 dark:border-slate-800/80">
              {achievements.map((ach) => (
                <div
                  key={ach.id}
                  className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                >
                  <div className="md:col-span-2 flex items-center gap-2 text-sm font-mono-data text-blue-600 dark:text-sky-400">
                    <Award className="w-4 h-4 shrink-0" />
                    <span>{ach.year}</span>
                  </div>
                  <div className="md:col-span-4">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {ach.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {ach.issuer}
                      {ach.category ? ` · ${ach.category}` : ''}
                    </p>
                  </div>
                  <p className="md:col-span-6 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ach.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. CONTACT ME + GOOGLE MAPS */}
        <section id="contact" className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="font-editorial italic text-base text-blue-600 dark:text-sky-400 mb-2">
              Contact Me
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              Let’s connect
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Have a question, project idea, or educational collaboration in mind? Send a message below or reach out by email.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Contact Form */}
            <div className="lg:col-span-5 glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="space-y-3 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                  <a
                    href={`mailto:${config.contactEmail}`}
                    className="font-medium text-slate-800 dark:text-slate-200 hover:underline break-all"
                  >
                    {config.contactEmail}
                  </a>
                </div>
                <div className="flex items-start gap-3 text-sm">
                  <MapPin className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
                  <span className="text-slate-600 dark:text-slate-400">
                    {config.schoolName}, {fullLocationLabel}
                  </span>
                </div>
              </div>

              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={120}
                    value={formState.name}
                    onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#050b18] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={160}
                    value={formState.email}
                    onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#050b18] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    maxLength={180}
                    value={formState.subject}
                    onChange={(e) => setFormState((s) => ({ ...s, subject: e.target.value }))}
                    placeholder="How can we collaborate?"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#050b18] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    maxLength={2500}
                    value={formState.message}
                    onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                    placeholder="Write your message here..."
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#050b18] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                {submitStatus.type !== 'idle' && (
                  <div
                    role="status"
                    className={`flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed ${
                      submitStatus.type === 'success'
                        ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/25'
                        : 'bg-rose-500/10 text-rose-800 dark:text-rose-300 border border-rose-500/25'
                    }`}
                  >
                    {submitStatus.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{submitStatus.message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>

            {/* Interactive Google Map */}
            <div className="lg:col-span-7 glass-panel rounded-2xl p-5 sm:p-6">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Campus Location
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Interactive map showing {config.schoolName} in {config.locationMunicipality}.
                </p>
              </div>
              <CampusMap
                queryText={config.mapQuery}
                schoolName={config.schoolName}
                locationLabel={fullLocationLabel}
              />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-[#040914]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-md">
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {config.siteName}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {config.footerNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
              {config.socialLinks.map((link, idx) => (
                <a
                  key={idx}
                  href={sanitizeHref(link.url)}
                  target={link.url.startsWith('http') ? '_blank' : undefined}
                  rel={link.url.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="inline-flex items-center gap-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-sky-400 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                Admin
              </button>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200/70 dark:border-slate-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-500">
            <span>{config.copyrightText}</span>
            <span>{fullLocationLabel}</span>
          </div>
        </div>
      </footer>

      {/* Project Detail Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={selectedProject.title}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0a1428] border border-slate-200 dark:border-slate-700/80 shadow-2xl"
            >
              <div className="relative aspect-[16/9] w-full">
                <SafeImage
                  src={selectedProject.imageUrl}
                  alt={selectedProject.title}
                  fallbackLabel={selectedProject.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  aria-label="Close project details"
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-slate-950/70 text-white hover:bg-slate-950 inline-flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 sm:p-8 space-y-4">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{selectedProject.category}</span>
                  {selectedProject.year && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-data">{selectedProject.year}</span>
                    </>
                  )}
                </div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {selectedProject.title}
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {selectedProject.description || selectedProject.summary}
                </p>
                {selectedProject.tags.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
                    {selectedProject.tags.join(' · ')}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                  {selectedProject.liveUrl && (
                    <a
                      href={sanitizeHref(selectedProject.liveUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      Visit Project
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {selectedProject.repoUrl && (
                    <a
                      href={sanitizeHref(selectedProject.repoUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Source Code
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedProject(null)}
                    className="ml-auto px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gallery Lightbox */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxItem(null)}
            className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxItem.title}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close image viewer"
              className="fixed top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full space-y-4"
            >
              <div className="rounded-2xl overflow-hidden bg-slate-900 border border-white/10">
                <SafeImage
                  src={lightboxItem.imageUrl}
                  alt={lightboxItem.title}
                  fallbackLabel={lightboxItem.title}
                  className="w-full max-h-[75vh] object-contain mx-auto"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white px-1">
                <div>
                  <h3 className="text-lg font-bold">{lightboxItem.title}</h3>
                  {lightboxItem.caption && (
                    <p className="text-sm text-slate-300 mt-0.5">{lightboxItem.caption}</p>
                  )}
                </div>
                <p className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                  {[lightboxItem.location, lightboxItem.date].filter(Boolean).join(' · ')}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
