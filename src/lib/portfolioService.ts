import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from './firebase';
import {
  SiteConfig,
  EducationItem,
  SkillItem,
  ProjectItem,
  GalleryItem,
  AchievementItem,
  ContactMessage,
  PortfolioData,
} from '../types/portfolio';
import {
  DEFAULT_SITE_CONFIG,
  DEFAULT_EDUCATION,
  DEFAULT_SKILLS,
  DEFAULT_PROJECTS,
  DEFAULT_GALLERY,
  DEFAULT_ACHIEVEMENTS,
} from '../data/defaults';
import {
  siteConfigSchema,
  educationSchema,
  skillSchema,
  projectSchema,
  gallerySchema,
  achievementSchema,
  contactMessageSchema,
  makeSafeId,
} from './validation';

function mergeSiteConfig(raw: Partial<SiteConfig> | undefined): SiteConfig {
  if (!raw) return DEFAULT_SITE_CONFIG;
  const legacyPortrait = '/src/assets/images/sandesh_portrait_1798392420853.jpg';
  const profilePhotoUrl =
    !raw.profilePhotoUrl || raw.profilePhotoUrl === legacyPortrait
      ? DEFAULT_SITE_CONFIG.profilePhotoUrl
      : raw.profilePhotoUrl;
  return {
    ...DEFAULT_SITE_CONFIG,
    ...raw,
    profilePhotoUrl,
    aboutHighlights: Array.isArray(raw.aboutHighlights)
      ? raw.aboutHighlights.slice(0, 8)
      : DEFAULT_SITE_CONFIG.aboutHighlights,
    navItems:
      Array.isArray(raw.navItems) && raw.navItems.length > 0
        ? raw.navItems.slice(0, 10)
        : DEFAULT_SITE_CONFIG.navItems,
    socialLinks: Array.isArray(raw.socialLinks)
      ? raw.socialLinks.slice(0, 8)
      : DEFAULT_SITE_CONFIG.socialLinks,
  };
}

export async function fetchCollectionList<T extends { id: string }>(
  colName: string,
  fallback: T[],
  orderField: string = 'order',
  dir: 'asc' | 'desc' = 'asc'
): Promise<T[]> {
  try {
    const q = query(collection(db, colName), orderBy(orderField, dir), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return fallback;
    return snap.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id } as T));
  } catch (error) {
    // Gracefully fall back for public visitors if rules/connectivity fail
    console.warn(`Could not read ${colName} from Firestore, using defaults:`, error);
    return fallback;
  }
}

export async function fetchPublicPortfolioData(): Promise<PortfolioData> {
  let config = DEFAULT_SITE_CONFIG;
  try {
    const snap = await getDoc(doc(db, 'siteConfig', 'published'));
    if (snap.exists()) {
      config = mergeSiteConfig(snap.data() as Partial<SiteConfig>);
    }
  } catch (error) {
    console.warn('Could not read siteConfig/published, using defaults:', error);
  }

  const [education, skills, projects, gallery, achievements] = await Promise.all([
    fetchCollectionList<EducationItem>('education', DEFAULT_EDUCATION),
    fetchCollectionList<SkillItem>('skills', DEFAULT_SKILLS),
    fetchCollectionList<ProjectItem>('projects', DEFAULT_PROJECTS),
    fetchCollectionList<GalleryItem>('gallery', DEFAULT_GALLERY),
    fetchCollectionList<AchievementItem>('achievements', DEFAULT_ACHIEVEMENTS),
  ]);

  return { config, education, skills, projects, gallery, achievements };
}

// Single-document real-time listener for instant public updates when the owner publishes
export function subscribeToPublishedConfig(
  onUpdate: (config: SiteConfig, updatedKey: string) => void
): () => void {
  const ref = doc(db, 'siteConfig', 'published');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Partial<SiteConfig> & { updatedAt?: { seconds?: number } };
        const ts =
          data.updatedAt && typeof data.updatedAt === 'object' && 'seconds' in data.updatedAt
            ? String(data.updatedAt.seconds)
            : String(Date.now());
        onUpdate(mergeSiteConfig(data), ts);
      }
    },
    (error) => {
      console.warn('Published config listener paused:', error.message);
    }
  );
}

export async function fetchDraftOrPublishedConfig(): Promise<{
  config: SiteConfig;
  hasDraft: boolean;
}> {
  try {
    const draftSnap = await getDoc(doc(db, 'siteConfig', 'draft'));
    if (draftSnap.exists()) {
      return {
        config: mergeSiteConfig(draftSnap.data() as Partial<SiteConfig>),
        hasDraft: true,
      };
    }
  } catch (error) {
    console.warn('Draft read unavailable:', error);
  }
  try {
    const pubSnap = await getDoc(doc(db, 'siteConfig', 'published'));
    if (pubSnap.exists()) {
      return {
        config: mergeSiteConfig(pubSnap.data() as Partial<SiteConfig>),
        hasDraft: false,
      };
    }
  } catch (error) {
    console.warn('Published read unavailable:', error);
  }
  return { config: DEFAULT_SITE_CONFIG, hasDraft: false };
}

function buildConfigPayload(config: SiteConfig) {
  const validated = siteConfigSchema.parse({
    siteName: config.siteName.trim(),
    logoText: config.logoText.trim(),
    logoUrl: config.logoUrl.trim(),
    bannerUrl: config.bannerUrl.trim(),
    profilePhotoUrl: config.profilePhotoUrl.trim(),
    heroWelcome: config.heroWelcome.trim(),
    heroTitle: config.heroTitle.trim(),
    heroSubtitle: config.heroSubtitle.trim(),
    heroIntro: config.heroIntro.trim(),
    heroCtaPrimary: config.heroCtaPrimary.trim(),
    heroCtaSecondary: config.heroCtaSecondary.trim(),
    aboutTitle: config.aboutTitle.trim(),
    aboutBio: config.aboutBio.trim(),
    aboutHighlights: config.aboutHighlights.filter((s) => s.trim().length > 0).slice(0, 8),
    locationCountry: config.locationCountry.trim(),
    locationProvince: config.locationProvince.trim(),
    locationDistrict: config.locationDistrict.trim(),
    locationMunicipality: config.locationMunicipality.trim(),
    schoolName: config.schoolName.trim(),
    contactEmail: config.contactEmail.trim(),
    mapQuery: config.mapQuery.trim(),
    footerNote: config.footerNote.trim(),
    copyrightText: config.copyrightText.trim(),
    themeAccent: config.themeAccent.trim(),
    themeSecondary: config.themeSecondary.trim(),
    defaultTheme: config.defaultTheme,
    seoTitle: config.seoTitle.trim(),
    seoDescription: config.seoDescription.trim(),
    seoKeywords: config.seoKeywords.trim(),
    customDomain: config.customDomain.trim(),
    navItems: config.navItems.slice(0, 10),
    socialLinks: config.socialLinks.filter((l) => l.label.trim() && l.url.trim()).slice(0, 8),
  });
  return {
    ...validated,
    updatedAt: serverTimestamp(),
  };
}

export async function saveConfigDraft(config: SiteConfig): Promise<void> {
  const path = 'siteConfig/draft';
  try {
    await setDoc(doc(db, 'siteConfig', 'draft'), buildConfigPayload(config));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function publishConfig(config: SiteConfig): Promise<void> {
  const path = 'siteConfig/published';
  try {
    const payload = buildConfigPayload(config);
    const batch = writeBatch(db);
    batch.set(doc(db, 'siteConfig', 'published'), payload);
    batch.set(doc(db, 'siteConfig', 'draft'), payload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Explicit one-click initializer from inside /admin (never auto-runs on mount)
export async function seedDefaultPortfolioToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    const cfg = buildConfigPayload(DEFAULT_SITE_CONFIG);
    batch.set(doc(db, 'siteConfig', 'published'), cfg);
    batch.set(doc(db, 'siteConfig', 'draft'), cfg);

    for (const item of DEFAULT_EDUCATION) {
      const { id, ...rest } = item;
      batch.set(doc(db, 'education', makeSafeId(id)), { ...rest, updatedAt: serverTimestamp() });
    }
    for (const item of DEFAULT_SKILLS) {
      const { id, ...rest } = item;
      batch.set(doc(db, 'skills', makeSafeId(id)), { ...rest, updatedAt: serverTimestamp() });
    }
    for (const item of DEFAULT_PROJECTS) {
      const { id, ...rest } = item;
      batch.set(doc(db, 'projects', makeSafeId(id)), { ...rest, updatedAt: serverTimestamp() });
    }
    for (const item of DEFAULT_GALLERY) {
      const { id, ...rest } = item;
      batch.set(doc(db, 'gallery', makeSafeId(id)), { ...rest, updatedAt: serverTimestamp() });
    }
    for (const item of DEFAULT_ACHIEVEMENTS) {
      const { id, ...rest } = item;
      batch.set(doc(db, 'achievements', makeSafeId(id)), { ...rest, updatedAt: serverTimestamp() });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}

// Education CRUD
export async function saveEducationItem(item: EducationItem): Promise<void> {
  const id = makeSafeId(item.id || item.institution);
  const path = `education/${id}`;
  try {
    const validated = educationSchema.parse({
      institution: item.institution.trim(),
      program: item.program.trim(),
      period: item.period.trim(),
      location: item.location.trim(),
      description: item.description.trim(),
      highlights: item.highlights.filter((h) => h.trim()).slice(0, 8),
      order: Number(item.order) || 1,
    });
    await setDoc(doc(db, 'education', id), { ...validated, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCollectionItem(colName: string, id: string): Promise<void> {
  const safeId = makeSafeId(id);
  const path = `${colName}/${safeId}`;
  try {
    await deleteDoc(doc(db, colName, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Skills CRUD
export async function saveSkillItem(item: SkillItem): Promise<void> {
  const id = makeSafeId(item.id || item.name);
  const path = `skills/${id}`;
  try {
    const validated = skillSchema.parse({
      name: item.name.trim(),
      category: item.category.trim(),
      level: Math.min(100, Math.max(0, Number(item.level) || 0)),
      summary: item.summary.trim(),
      order: Number(item.order) || 1,
    });
    await setDoc(doc(db, 'skills', id), { ...validated, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Projects CRUD
export async function saveProjectItem(item: ProjectItem): Promise<void> {
  const id = makeSafeId(item.id || item.title);
  const path = `projects/${id}`;
  try {
    const validated = projectSchema.parse({
      title: item.title.trim(),
      category: item.category.trim(),
      summary: item.summary.trim(),
      description: item.description.trim(),
      imageUrl: item.imageUrl.trim(),
      tags: item.tags.filter((t) => t.trim()).slice(0, 8),
      liveUrl: item.liveUrl.trim(),
      repoUrl: item.repoUrl.trim(),
      featured: Boolean(item.featured),
      year: item.year.trim(),
      order: Number(item.order) || 1,
    });
    await setDoc(doc(db, 'projects', id), { ...validated, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Gallery CRUD
export async function saveGalleryItem(item: GalleryItem): Promise<void> {
  const id = makeSafeId(item.id || item.title);
  const path = `gallery/${id}`;
  try {
    const validated = gallerySchema.parse({
      title: item.title.trim(),
      category: item.category.trim(),
      caption: item.caption.trim(),
      location: item.location.trim(),
      date: item.date.trim(),
      imageUrl: item.imageUrl.trim(),
      order: Number(item.order) || 1,
    });
    await setDoc(doc(db, 'gallery', id), { ...validated, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Achievements CRUD
export async function saveAchievementItem(item: AchievementItem): Promise<void> {
  const id = makeSafeId(item.id || item.title);
  const path = `achievements/${id}`;
  try {
    const validated = achievementSchema.parse({
      title: item.title.trim(),
      issuer: item.issuer.trim(),
      year: item.year.trim(),
      category: item.category.trim(),
      description: item.description.trim(),
      order: Number(item.order) || 1,
    });
    await setDoc(doc(db, 'achievements', id), { ...validated, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Contact Messages (Public submit, Owner-only read/update/delete)
export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const validated = contactMessageSchema.parse(input);
  const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `contactMessages/${id}`;
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      ...validated,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchContactMessages(): Promise<ContactMessage[]> {
  const path = 'contactMessages';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<ContactMessage, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markContactMessageRead(id: string, read: boolean): Promise<void> {
  const safeId = makeSafeId(id);
  const path = `contactMessages/${safeId}`;
  try {
    await updateDoc(doc(db, 'contactMessages', safeId), { read });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Image upload: tries Firebase Storage first when authenticated as owner, falls back to authenticated backend upload
export async function uploadPortfolioImage(
  file: File,
  folder: string,
  adminBearerToken: string | null
): Promise<string> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please choose a JPEG, PNG, WebP, or GIF image.');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('Image must be smaller than 4 MB.');
  }

  const safeFolder = folder.replace(/[^a-zA-Z0-9_\-]/g, '');
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  // Try Firebase Storage first
  try {
    const fileRef = storageRef(storage, `portfolio/${safeFolder}/${filename}`);
    await uploadBytes(fileRef, file, { contentType: file.type });
    return await getDownloadURL(fileRef);
  } catch (storageErr) {
    console.warn('Firebase Storage upload unavailable, falling back to secure server upload:', storageErr);
  }

  // Fallback to authenticated Express endpoint
  if (!adminBearerToken) {
    throw new Error('Please sign in to upload images.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminBearerToken}`,
    },
    body: JSON.stringify({ dataUrl, mimeType: file.type }),
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error || 'Image upload failed.');
  }

  const payload = (await res.json()) as { url: string };
  return payload.url;
}
