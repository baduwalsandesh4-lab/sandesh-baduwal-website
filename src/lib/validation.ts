import { z } from 'zod';

// URL validator strictly blocking javascript: and data: schemes
export function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (url.length > 600) return false;
  return url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/');
}

export function sanitizeHref(url: string | undefined): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  ) {
    return trimmed;
  }
  return '#';
}

export function makeSafeId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `item-${Date.now()}`;
}

export const navItemSchema = z.object({
  id: z.string().min(1).max(40).regex(/^[a-zA-Z0-9_\-]+$/),
  label: z.string().min(1).max(40),
  visible: z.boolean(),
});

export const socialLinkSchema = z.object({
  label: z.string().min(1).max(40),
  url: z.string().max(400).refine((v) => !v || isSafeUrl(v) || v.startsWith('mailto:'), {
    message: 'Enter a valid https://, http://, or mailto: link',
  }),
});

export const siteConfigSchema = z.object({
  siteName: z.string().min(1).max(100),
  logoText: z.string().min(1).max(40),
  logoUrl: z.string().max(600).refine(isSafeUrl, 'Use https://, http://, or uploaded path'),
  bannerUrl: z.string().max(600).refine(isSafeUrl, 'Use https://, http://, or uploaded path'),
  profilePhotoUrl: z.string().max(600).refine(isSafeUrl, 'Use https://, http://, or uploaded path'),
  heroWelcome: z.string().min(1).max(120),
  heroTitle: z.string().min(1).max(120),
  heroSubtitle: z.string().min(1).max(180),
  heroIntro: z.string().max(1200),
  heroCtaPrimary: z.string().max(60),
  heroCtaSecondary: z.string().max(60),
  aboutTitle: z.string().max(120),
  aboutBio: z.string().max(3000),
  aboutHighlights: z.array(z.string().max(240)).max(8),
  locationCountry: z.string().max(80),
  locationProvince: z.string().max(80),
  locationDistrict: z.string().max(80),
  locationMunicipality: z.string().max(120),
  schoolName: z.string().max(160),
  contactEmail: z.string().min(3).max(160).email(),
  mapQuery: z.string().max(240),
  footerNote: z.string().max(400),
  copyrightText: z.string().max(160),
  themeAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex color like #2563eb'),
  themeSecondary: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex color like #38bdf8'),
  defaultTheme: z.enum(['dark', 'light']),
  seoTitle: z.string().max(120),
  seoDescription: z.string().max(320),
  seoKeywords: z.string().max(400),
  customDomain: z.string().max(120),
  navItems: z.array(navItemSchema).max(10),
  socialLinks: z.array(socialLinkSchema).max(8),
});

export const educationSchema = z.object({
  institution: z.string().min(1).max(160),
  program: z.string().min(1).max(160),
  period: z.string().min(1).max(60),
  location: z.string().max(160),
  description: z.string().max(1200),
  highlights: z.array(z.string().max(240)).max(8),
  order: z.number().min(0).max(1000),
});

export const skillSchema = z.object({
  name: z.string().min(1).max(100),
  category: z.string().min(1).max(80),
  level: z.number().min(0).max(100),
  summary: z.string().max(400),
  order: z.number().min(0).max(1000),
});

export const projectSchema = z.object({
  title: z.string().min(1).max(140),
  category: z.string().min(1).max(80),
  summary: z.string().min(1).max(360),
  description: z.string().max(2000),
  imageUrl: z.string().max(600).refine(isSafeUrl, 'Use https://, http://, or uploaded path'),
  tags: z.array(z.string().max(40)).max(8),
  liveUrl: z.string().max(400).refine(isSafeUrl, 'Use https:// or http://'),
  repoUrl: z.string().max(400).refine(isSafeUrl, 'Use https:// or http://'),
  featured: z.boolean(),
  year: z.string().max(20),
  order: z.number().min(0).max(1000),
});

export const gallerySchema = z.object({
  title: z.string().min(1).max(140),
  category: z.string().min(1).max(80),
  caption: z.string().max(600),
  location: z.string().max(140),
  date: z.string().max(40),
  imageUrl: z.string().min(1).max(600).refine(isSafeUrl, 'Use https://, http://, or uploaded path'),
  order: z.number().min(0).max(1000),
});

export const achievementSchema = z.object({
  title: z.string().min(1).max(160),
  issuer: z.string().min(1).max(140),
  year: z.string().min(1).max(20),
  category: z.string().max(80),
  description: z.string().max(1000),
  order: z.number().min(0).max(1000),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  subject: z.string().trim().min(1, 'Please enter a subject').max(180),
  message: z.string().trim().min(1, 'Please write a message').max(2500),
});
