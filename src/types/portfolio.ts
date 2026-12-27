export interface NavItem {
  id: string;
  label: string;
  visible: boolean;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface SiteConfig {
  siteName: string;
  logoText: string;
  logoUrl: string;
  bannerUrl: string;
  profilePhotoUrl: string;
  heroWelcome: string;
  heroTitle: string;
  heroSubtitle: string;
  heroIntro: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  aboutTitle: string;
  aboutBio: string;
  aboutHighlights: string[];
  locationCountry: string;
  locationProvince: string;
  locationDistrict: string;
  locationMunicipality: string;
  schoolName: string;
  contactEmail: string;
  mapQuery: string;
  footerNote: string;
  copyrightText: string;
  themeAccent: string;
  themeSecondary: string;
  defaultTheme: 'dark' | 'light';
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  customDomain: string;
  navItems: NavItem[];
  socialLinks: SocialLink[];
  updatedAt?: unknown;
}

export interface EducationItem {
  id: string;
  institution: string;
  program: string;
  period: string;
  location: string;
  description: string;
  highlights: string[];
  order: number;
  updatedAt?: unknown;
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  level: number;
  summary: string;
  order: number;
  updatedAt?: unknown;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  imageUrl: string;
  tags: string[];
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
  year: string;
  order: number;
  updatedAt?: unknown;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  caption: string;
  location: string;
  date: string;
  imageUrl: string;
  order: number;
  updatedAt?: unknown;
}

export interface AchievementItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
  category: string;
  description: string;
  order: number;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt?: unknown;
}

export interface PortfolioData {
  config: SiteConfig;
  education: EducationItem[];
  skills: SkillItem[];
  projects: ProjectItem[];
  gallery: GalleryItem[];
  achievements: AchievementItem[];
}
