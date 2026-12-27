import {
  SiteConfig,
  EducationItem,
  SkillItem,
  ProjectItem,
  GalleryItem,
  AchievementItem,
  PortfolioData,
} from '../types/portfolio';

export const AUTHORIZED_OWNER_EMAIL = 'sandeshbaduwal18@gmail.com';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  siteName: 'Sandesh Bdl Education',
  logoText: 'Sandesh Bdl',
  logoUrl: '',
  bannerUrl: '/src/assets/images/hero_banner_1798392420321.jpg',
  profilePhotoUrl: '/assets/aistudio/selfish_ba79c0b9.png',
  heroWelcome: 'Welcome to My Personal Website',
  heroTitle: "I'm Sandesh Baduwal",
  heroSubtitle: 'Student | Creative Learner | Technology Enthusiast',
  heroIntro:
    'Building thoughtful digital projects, exploring modern web technology, and documenting my learning journey from Godaghodi Municipality, Kailali, Sudurpashchim, Nepal.',
  heroCtaPrimary: 'Explore Projects',
  heroCtaSecondary: 'Contact Me',
  aboutTitle: 'Curiosity, craft, and continuous learning',
  aboutBio:
    "I am Sandesh Baduwal, a dedicated student at Ghoda Ghodi Multiple Campus – GMC School in Godaghodi Municipality, Kailali, Nepal. Under the personal learning banner Sandesh Bdl Education, I explore web technologies, visual design, digital literacy, and creative problem solving.\n\nI enjoy turning ideas into clean, accessible websites and sharing practical resources that help fellow students learn with clarity and confidence. Living in Sudurpashchim Province inspires me to stay grounded in community while aiming high in global technology.",
  aboutHighlights: [
    'Focused on modern web development & responsive interface design',
    'Committed to student-led educational sharing through Sandesh Bdl Education',
    'Passionate about photography, digital storytelling, and clean visual craft',
    'Rooted in Godaghodi Municipality, Kailali, Sudurpashchim, Nepal',
  ],
  locationCountry: 'Nepal',
  locationProvince: 'Sudurpashchim',
  locationDistrict: 'Kailali',
  locationMunicipality: 'Godaghodi Municipality',
  schoolName: 'Ghoda Ghodi Multiple Campus – GMC School',
  contactEmail: 'sandeshbaduwal18@gmail.com',
  mapQuery: 'Ghoda Ghodi Multiple Campus GMC School Godaghodi Municipality Kailali Nepal',
  footerNote:
    'Personal portfolio and educational space of Sandesh Baduwal, crafted in Kailali, Nepal.',
  copyrightText: '© 2026 Sandesh Baduwal · Sandesh Bdl Education',
  themeAccent: '#2563eb',
  themeSecondary: '#38bdf8',
  defaultTheme: 'dark',
  seoTitle: 'Sandesh Baduwal — Sandesh Bdl Education',
  seoDescription:
    'Personal portfolio of Sandesh Baduwal — student, creative learner, and technology enthusiast from Godaghodi Municipality, Kailali, Nepal.',
  seoKeywords:
    'Sandesh Baduwal, Sandesh Bdl Education, Nepal, Sudurpashchim, Kailali, Godaghodi, GMC School, Ghoda Ghodi Multiple Campus, Portfolio',
  customDomain: 'sandeshbaduwal.com.np',
  navItems: [
    { id: 'home', label: 'Home', visible: true },
    { id: 'about', label: 'About Me', visible: true },
    { id: 'education', label: 'Education', visible: true },
    { id: 'skills', label: 'My Skills', visible: true },
    { id: 'projects', label: 'My Projects', visible: true },
    { id: 'gallery', label: 'My Gallery', visible: true },
    { id: 'achievements', label: 'My Achievements', visible: true },
    { id: 'contact', label: 'Contact Me', visible: true },
  ],
  socialLinks: [
    { label: 'Email', url: 'mailto:sandeshbaduwal18@gmail.com' },
    { label: 'Website', url: 'https://sandeshbaduwal.com.np' },
  ],
};

export const DEFAULT_EDUCATION: EducationItem[] = [
  {
    id: 'gmc-campus',
    institution: 'Ghoda Ghodi Multiple Campus – GMC School',
    program: 'Academic Studies & Technology Track',
    period: '2024 – Present',
    location: 'Godaghodi Municipality, Kailali, Nepal',
    description:
      'Active student pursuing academic excellence alongside computer fundamentals, collaborative study initiatives, and digital creativity.',
    highlights: [
      'Participated in campus technology and presentation sessions',
      'Collaborated on peer learning notes and digital study resources',
      'Explored structured web design and productivity tools',
    ],
    order: 1,
  },
  {
    id: 'foundation-school',
    institution: 'Secondary Academic Foundation',
    program: 'Science, Mathematics & Computer Studies',
    period: '2020 – 2023',
    location: 'Kailali District, Sudurpashchim, Nepal',
    description:
      'Built strong analytical foundations across mathematics, English communication, science, and introductory computing.',
    highlights: [
      'Developed interest in creative media and presentation design',
      'Consistent participation in school academic competitions',
    ],
    order: 2,
  },
];

export const DEFAULT_SKILLS: SkillItem[] = [
  {
    id: 'web-design',
    name: 'Responsive Web Design',
    category: 'Technology',
    level: 85,
    summary: 'Designing clean, fast HTML, CSS, and mobile-first web layouts.',
    order: 1,
  },
  {
    id: 'frontend-basics',
    name: 'Modern Web Frameworks',
    category: 'Technology',
    level: 78,
    summary: 'Building interactive interfaces with JavaScript, React, and Tailwind CSS.',
    order: 2,
  },
  {
    id: 'digital-media',
    name: 'Visual & Graphic Design',
    category: 'Creative',
    level: 82,
    summary: 'Crafting clear presentations, posters, banners, and cohesive layouts.',
    order: 3,
  },
  {
    id: 'photography',
    name: 'Photography & Visual Storytelling',
    category: 'Creative',
    level: 76,
    summary: 'Capturing landscapes, campus moments, and everyday stories around Kailali.',
    order: 4,
  },
  {
    id: 'research',
    name: 'Academic Research & Writing',
    category: 'Learning',
    level: 88,
    summary: 'Organizing clear study guides, notes, and structured educational summaries.',
    order: 5,
  },
  {
    id: 'communication',
    name: 'Presentation & Collaboration',
    category: 'Learning',
    level: 84,
    summary: 'Communicating technical and creative ideas clearly with peers and educators.',
    order: 6,
  },
];

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 'sandesh-bdl-hub',
    title: 'Sandesh Bdl Education Hub',
    category: 'Education',
    summary:
      'A structured personal learning portal featuring clean study guides, campus updates, and interactive web resources.',
    description:
      'Built to bring together educational notes, student project showcases, and curated technology tutorials under one fast, responsive website with live content management.',
    imageUrl: '/src/assets/images/project_learning_portal_1798392420036.jpg',
    tags: ['Education', 'React', 'Firebase'],
    liveUrl: 'https://sandeshbaduwal.com.np',
    repoUrl: '',
    featured: true,
    year: '2026',
    order: 1,
  },
  {
    id: 'godaghodi-campus-guide',
    title: 'Godaghodi Campus Map Guide',
    category: 'Web Tool',
    summary:
      'Interactive digital location showcase connecting visitors directly to GMC School and Ghoda Ghodi Multiple Campus.',
    description:
      'Combines verified Google Maps Platform location discovery with clear municipal directions across Godaghodi Municipality, Kailali.',
    imageUrl: '/src/assets/images/project_campus_guide_1798392421189.jpg',
    tags: ['Google Maps', 'UI Design', 'Campus'],
    liveUrl: '',
    repoUrl: '',
    featured: true,
    year: '2026',
    order: 2,
  },
  {
    id: 'study-notes-system',
    title: 'Digital Study Notes Archive',
    category: 'Productivity',
    summary:
      'Minimalist topic organizer designed for fast exam review, structured summaries, and distraction-free reading.',
    description:
      'Created to help students organize key chapters, formulas, and visual mind maps with effortless dark and light mode reading comfort.',
    imageUrl: '',
    tags: ['Organization', 'Markdown', 'Accessibility'],
    liveUrl: '',
    repoUrl: '',
    featured: false,
    year: '2025',
    order: 3,
  },
];

export const DEFAULT_GALLERY: GalleryItem[] = [
  {
    id: 'kailali-morning',
    title: 'Morning Calm in Kailali',
    category: 'Nature',
    caption: 'Sunrise reflections across the tranquil wetlands and forest canopy of western Nepal.',
    location: 'Godaghodi, Kailali, Nepal',
    date: '2026',
    imageUrl: '/src/assets/images/gallery_campus_nature_1798392422554.jpg',
    order: 1,
  },
  {
    id: 'horizon-study',
    title: 'Blue Hour Horizon',
    category: 'Architecture',
    caption: 'A quiet twilight study vista framing the foothills with electric blue evening skies.',
    location: 'Sudurpashchim, Nepal',
    date: '2026',
    imageUrl: '/src/assets/images/hero_banner_1798392420321.jpg',
    order: 2,
  },
  {
    id: 'creative-workspace',
    title: 'Creative Study Desk',
    category: 'Workspace',
    caption: 'Notebooks, digital design curves, and visual storytelling tools during an evening workshop.',
    location: 'Kailali, Nepal',
    date: '2025',
    imageUrl: '/src/assets/images/project_creative_studio_1798392421356.jpg',
    order: 3,
  },
  {
    id: 'portal-preview',
    title: 'Interface Exploration',
    category: 'Design',
    caption: 'Exploring dark navy glass surfaces and electric blue contrast systems for web learning.',
    location: 'Digital Studio',
    date: '2026',
    imageUrl: '/src/assets/images/project_learning_portal_1798392420036.jpg',
    order: 4,
  },
];

export const DEFAULT_ACHIEVEMENTS: AchievementItem[] = [
  {
    id: 'portfolio-launch',
    title: 'Launched Sandesh Bdl Education Platform',
    issuer: 'Personal Initiative',
    year: '2026',
    category: 'Technology',
    description:
      'Designed, structured, and launched a full personal website with live cloud publishing and custom administrative controls.',
    order: 1,
  },
  {
    id: 'campus-digital-recognition',
    title: 'Active Student Contributor in Digital Presentations',
    issuer: 'Ghoda Ghodi Multiple Campus – GMC School',
    year: '2025',
    category: 'Academic',
    description:
      'Recognized by peers and instructors for clear visual presentations and thoughtful use of modern digital study tools.',
    order: 2,
  },
  {
    id: 'community-learning',
    title: 'Peer Knowledge Sharing & Study Guides',
    issuer: 'Student Learning Circle',
    year: '2025',
    category: 'Leadership',
    description:
      'Helped organize concise digital notes and collaborative revision sessions for classmates in Godaghodi Municipality.',
    order: 3,
  },
];

export const DEFAULT_PORTFOLIO_DATA: PortfolioData = {
  config: DEFAULT_SITE_CONFIG,
  education: DEFAULT_EDUCATION,
  skills: DEFAULT_SKILLS,
  projects: DEFAULT_PROJECTS,
  gallery: DEFAULT_GALLERY,
  achievements: DEFAULT_ACHIEVEMENTS,
};
