import { useState } from 'react';
import { Plus, Trash2, Pencil, Check, Mail, MailOpen } from 'lucide-react';
import {
  EducationItem,
  SkillItem,
  ProjectItem,
  GalleryItem,
  AchievementItem,
  ContactMessage,
} from '../../types/portfolio';
import {
  saveEducationItem,
  saveSkillItem,
  saveProjectItem,
  saveGalleryItem,
  saveAchievementItem,
  deleteCollectionItem,
  markContactMessageRead,
} from '../../lib/portfolioService';
import { parseFirestoreErrorMessage } from '../../lib/firebase';
import { ImageUploadField } from './ImageUploadField';
import { SafeImage } from '../SafeImage';

interface NotifyFn {
  (type: 'success' | 'error', msg: string): void;
}

const inputCls =
  'w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-[#050b18] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500';
const labelCls = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1';

/* ============ EDUCATION ============ */
export function EducationEditor({
  items,
  onChange,
  notify,
  canWrite,
}: {
  items: EducationItem[];
  onChange: (next: EducationItem[]) => void;
  notify: NotifyFn;
  canWrite: boolean;
}) {
  const [editing, setEditing] = useState<EducationItem | null>(null);
  const [highlightsText, setHighlightsText] = useState('');
  const [busy, setBusy] = useState(false);

  const startNew = () => {
    setEditing({
      id: `edu-${Date.now()}`,
      institution: '',
      program: '',
      period: '',
      location: 'Godaghodi Municipality, Kailali, Nepal',
      description: '',
      highlights: [],
      order: items.length + 1,
    });
    setHighlightsText('');
  };

  const startEdit = (item: EducationItem) => {
    setEditing({ ...item });
    setHighlightsText(item.highlights.join('\n'));
  };

  const handleSave = async () => {
    if (!editing) return;
    if (!canWrite) {
      notify('error', 'Sign in with sandeshbaduwal18@gmail.com via Google to save to Firestore.');
      return;
    }
    setBusy(true);
    try {
      const nextItem: EducationItem = {
        ...editing,
        highlights: highlightsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8),
      };
      await saveEducationItem(nextItem);
      const exists = items.some((i) => i.id === nextItem.id);
      const nextList = exists
        ? items.map((i) => (i.id === nextItem.id ? nextItem : i))
        : [...items, nextItem];
      onChange(nextList.sort((a, b) => a.order - b.order));
      setEditing(null);
      notify('success', 'Education record saved.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canWrite) {
      notify('error', 'Sign in with sandeshbaduwal18@gmail.com via Google to delete items.');
      return;
    }
    setBusy(true);
    try {
      await deleteCollectionItem('education', id);
      onChange(items.filter((i) => i.id !== id));
      notify('success', 'Education record deleted.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">Education</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage your schools, campus records, and academic highlights.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Education
        </button>
      </div>

      {editing && (
        <div className="glass-panel rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Institution Name</label>
              <input
                className={inputCls}
                value={editing.institution}
                onChange={(e) => setEditing({ ...editing, institution: e.target.value })}
                placeholder="Ghoda Ghodi Multiple Campus – GMC School"
              />
            </div>
            <div>
              <label className={labelCls}>Program / Level</label>
              <input
                className={inputCls}
                value={editing.program}
                onChange={(e) => setEditing({ ...editing, program: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Period</label>
              <input
                className={inputCls}
                value={editing.period}
                onChange={(e) => setEditing({ ...editing, period: e.target.value })}
                placeholder="2024 – Present"
              />
            </div>
            <div>
              <label className={labelCls}>Location</label>
              <input
                className={inputCls}
                value={editing.location}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea
              rows={3}
              className={inputCls}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-3">
              <label className={labelCls}>Highlights (one per line, max 8)</label>
              <textarea
                rows={3}
                className={inputCls}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Order</label>
              <input
                type="number"
                className={inputCls}
                value={editing.order}
                onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              Save Item
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="text-sm font-bold">{item.institution}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {item.program} · {item.period}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => startEdit(item)}
                className="p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                aria-label="Edit education"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDelete(item.id)}
                className="p-2 rounded-lg hover:bg-rose-500/15 text-rose-600 dark:text-rose-400"
                aria-label="Delete education"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============ SKILLS ============ */
export function SkillsEditor({
  items,
  onChange,
  notify,
  canWrite,
}: {
  items: SkillItem[];
  onChange: (next: SkillItem[]) => void;
  notify: NotifyFn;
  canWrite: boolean;
}) {
  const [editing, setEditing] = useState<SkillItem | null>(null);
  const [busy, setBusy] = useState(false);

  const startNew = () => {
    setEditing({
      id: `skill-${Date.now()}`,
      name: '',
      category: 'Technology',
      level: 80,
      summary: '',
      order: items.length + 1,
    });
  };

  const handleSave = async () => {
    if (!editing) return;
    if (!canWrite) {
      notify('error', 'Sign in with sandeshbaduwal18@gmail.com via Google to save to Firestore.');
      return;
    }
    setBusy(true);
    try {
      await saveSkillItem(editing);
      const exists = items.some((i) => i.id === editing.id);
      const nextList = exists
        ? items.map((i) => (i.id === editing.id ? editing : i))
        : [...items, editing];
      onChange(nextList.sort((a, b) => a.order - b.order));
      setEditing(null);
      notify('success', 'Skill saved.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canWrite) {
      notify('error', 'Sign in with sandeshbaduwal18@gmail.com via Google to delete items.');
      return;
    }
    setBusy(true);
    try {
      await deleteCollectionItem('skills', id);
      onChange(items.filter((i) => i.id !== id));
      notify('success', 'Skill deleted.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">My Skills</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add, organize, and update proficiency levels.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Skill
        </button>
      </div>

      {editing && (
        <div className="glass-panel rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Skill Name</label>
              <input
                className={inputCls}
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <input
                className={inputCls}
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                placeholder="Technology, Creative, Learning..."
              />
            </div>
            <div>
              <label className={labelCls}>Level ({editing.level}%)</label>
              <input
                type="range"
                min={0}
                max={100}
                value={editing.level}
                onChange={(e) => setEditing({ ...editing, level: Number(e.target.value) })}
                className="w-full accent-blue-600 mt-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-3">
              <label className={labelCls}>Short Summary</label>
              <input
                className={inputCls}
                value={editing.summary}
                onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Order</label>
              <input
                type="number"
                className={inputCls}
                value={editing.order}
                onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              Save Skill
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="glass-panel rounded-xl p-4 flex items-center justify-between gap-4"
          >
            <div>
              <p className="text-sm font-bold">{item.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {item.category} · <span className="font-mono-data">{item.level}%</span>
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setEditing({ ...item })}
                className="p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                aria-label="Edit skill"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDelete(item.id)}
                className="p-2 rounded-lg hover:bg-rose-500/15 text-rose-600 dark:text-rose-400"
                aria-label="Delete skill"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============ PROJECTS ============ */
export function ProjectsEditor({
  items,
  onChange,
  notify,
  canWrite,
  adminToken,
}: {
  items: ProjectItem[];
  onChange: (next: ProjectItem[]) => void;
  notify: NotifyFn;
  canWrite: boolean;
  adminToken: string | null;
}) {
  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [tagsText, setTagsText] = useState('');
  const [busy, setBusy] = useState(false);

  const startNew = () => {
    setEditing({
      id: `proj-${Date.now()}`,
      title: '',
      category: 'Education',
      summary: '',
      description: '',
      imageUrl: '',
      tags: [],
      liveUrl: '',
      repoUrl: '',
      featured: false,
      year: String(new Date().getFullYear()),
      order: items.length + 1,
    });
    setTagsText('');
  };

  const startEdit = (item: ProjectItem) => {
    setEditing({ ...item });
    setTagsText(item.tags.join(', '));
  };

  const handleSave = async () => {
    if (!editing) return;
    if (!canWrite) {
      notify('error', 'Sign in with sandeshbaduwal18@gmail.com via Google to save to Firestore.');
      return;
    }
    setBusy(true);
    try {
      const nextItem: ProjectItem = {
        ...editing,
        tags: tagsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8),
      };
      await saveProjectItem(nextItem);
      const exists = items.some((i) => i.id === nextItem.id);
      const nextList = exists
        ? items.map((i) => (i.id === nextItem.id ? nextItem : i))
        : [...items, nextItem];
      onChange(nextList.sort((a, b) => a.order - b.order));
      setEditing(null);
      notify('success', 'Project saved.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canWrite) {
      notify('error', 'Sign in with sandeshbaduwal18@gmail.com via Google to delete projects.');
      return;
    }
    setBusy(true);
    try {
      await deleteCollectionItem('projects', id);
      onChange(items.filter((i) => i.id !== id));
      notify('success', 'Project deleted.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">My Projects</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add, edit, delete, and upload cover images for portfolio projects.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Project
        </button>
      </div>

      {editing && (
        <div className="glass-panel rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className={labelCls}>Project Title</label>
              <input
                className={inputCls}
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <input
                className={inputCls}
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Summary</label>
            <input
              className={inputCls}
              value={editing.summary}
              onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Full Description</label>
            <textarea
              rows={3}
              className={inputCls}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />
          </div>
          <ImageUploadField
            label="Project Cover Image"
            value={editing.imageUrl}
            folder="projects"
            adminToken={adminToken}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
            aspectClass="aspect-[4/3]"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Tags (comma separated)</label>
              <input
                className={inputCls}
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="React, Firebase, Design"
              />
            </div>
            <div>
              <label className={labelCls}>Live URL</label>
              <input
                className={inputCls}
                value={editing.liveUrl}
                onChange={(e) => setEditing({ ...editing, liveUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div>
              <label className={labelCls}>Year / Order</label>
              <div className="flex gap-2">
                <input
                  className={inputCls}
                  value={editing.year}
                  onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                  placeholder="2026"
                />
                <input
                  type="number"
                  className={`${inputCls} w-20`}
                  value={editing.order}
                  onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={editing.featured}
              onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              className="rounded accent-blue-600"
            />
            Mark as Featured Project
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              Save Project
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="glass-panel rounded-xl p-4 flex items-center gap-4"
          >
            <div className="w-20 aspect-[4/3] rounded-lg overflow-hidden shrink-0">
              <SafeImage src={item.imageUrl} alt={item.title} fallbackLabel={item.title} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{item.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {item.category} · {item.year} {item.featured ? '· Featured' : ''}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => startEdit(item)}
                className="p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                aria-label="Edit project"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDelete(item.id)}
                className="p-2 rounded-lg hover:bg-rose-500/15 text-rose-600 dark:text-rose-400"
                aria-label="Delete project"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============ GALLERY ============ */
export function GalleryEditor({
  items,
  onChange,
  notify,
  canWrite,
  adminToken,
}: {
  items: GalleryItem[];
  onChange: (next: GalleryItem[]) => void;
  notify: NotifyFn;
  canWrite: boolean;
  adminToken: string | null;
}) {
  const [editing, setEditing] = useState<GalleryItem | null>(null);
  const [busy, setBusy] = useState(false);

  const startNew = () => {
    setEditing({
      id: `gal-${Date.now()}`,
      title: '',
      category: 'Nature',
      caption: '',
      location: 'Kailali, Nepal',
      date: String(new Date().getFullYear()),
      imageUrl: '',
      order: items.length + 1,
    });
  };

  const handleSave = async () => {
    if (!editing) return;
    if (!canWrite) {
      notify('error', 'Sign in with sandeshbaduwal18@gmail.com via Google to save to Firestore.');
      return;
    }
    setBusy(true);
    try {
      await saveGalleryItem(editing);
      const exists = items.some((i) => i.id === editing.id);
      const nextList = exists
        ? items.map((i) => (i.id === editing.id ? editing : i))
        : [...items, editing];
      onChange(nextList.sort((a, b) => a.order - b.order));
      setEditing(null);
      notify('success', 'Gallery item saved.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canWrite) {
      notify('error', 'Sign in with sandeshbaduwal18@gmail.com via Google to delete gallery items.');
      return;
    }
    setBusy(true);
    try {
      await deleteCollectionItem('gallery', id);
      onChange(items.filter((i) => i.id !== id));
      notify('success', 'Gallery item removed.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">My Gallery</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upload, replace, and caption photographs displayed on your website.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Photo
        </button>
      </div>

      {editing && (
        <div className="glass-panel rounded-xl p-5 space-y-4">
          <ImageUploadField
            label="Photograph"
            value={editing.imageUrl}
            folder="gallery"
            adminToken={adminToken}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Title</label>
              <input
                className={inputCls}
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <input
                className={inputCls}
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Date</label>
              <input
                className={inputCls}
                value={editing.date}
                onChange={(e) => setEditing({ ...editing, date: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className={labelCls}>Caption</label>
              <input
                className={inputCls}
                value={editing.caption}
                onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Location</label>
              <input
                className={inputCls}
                value={editing.location}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              Save Photo
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={item.id} className="glass-panel rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/10] w-full">
              <SafeImage src={item.imageUrl} alt={item.title} fallbackLabel={item.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{item.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {item.category} · {item.date}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing({ ...item })}
                  className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800"
                  aria-label="Edit photo"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-600 dark:text-rose-400"
                  aria-label="Delete photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============ ACHIEVEMENTS ============ */
export function AchievementsEditor({
  items,
  onChange,
  notify,
  canWrite,
}: {
  items: AchievementItem[];
  onChange: (next: AchievementItem[]) => void;
  notify: NotifyFn;
  canWrite: boolean;
}) {
  const [editing, setEditing] = useState<AchievementItem | null>(null);
  const [busy, setBusy] = useState(false);

  const startNew = () => {
    setEditing({
      id: `ach-${Date.now()}`,
      title: '',
      issuer: '',
      year: String(new Date().getFullYear()),
      category: 'Academic',
      description: '',
      order: items.length + 1,
    });
  };

  const handleSave = async () => {
    if (!editing) return;
    if (!canWrite) {
      notify('error', 'Sign in with sandeshbaduwal18@gmail.com via Google to save to Firestore.');
      return;
    }
    setBusy(true);
    try {
      await saveAchievementItem(editing);
      const exists = items.some((i) => i.id === editing.id);
      const nextList = exists
        ? items.map((i) => (i.id === editing.id ? editing : i))
        : [...items, editing];
      onChange(nextList.sort((a, b) => a.order - b.order));
      setEditing(null);
      notify('success', 'Achievement saved.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canWrite) {
      notify('error', 'Sign in with sandeshbaduwal18@gmail.com via Google to delete items.');
      return;
    }
    setBusy(true);
    try {
      await deleteCollectionItem('achievements', id);
      onChange(items.filter((i) => i.id !== id));
      notify('success', 'Achievement deleted.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">My Achievements</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage recognitions, honors, and personal milestones.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Achievement
        </button>
      </div>

      {editing && (
        <div className="glass-panel rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Title</label>
              <input
                className={inputCls}
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Issued By</label>
              <input
                className={inputCls}
                value={editing.issuer}
                onChange={(e) => setEditing({ ...editing, issuer: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <input
                className={inputCls}
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Year</label>
              <input
                className={inputCls}
                value={editing.year}
                onChange={(e) => setEditing({ ...editing, year: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea
              rows={3}
              className={inputCls}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              Save Achievement
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="glass-panel rounded-xl p-4 flex items-center justify-between gap-4"
          >
            <div>
              <p className="text-sm font-bold">{item.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {item.issuer} · {item.year}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setEditing({ ...item })}
                className="p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                aria-label="Edit achievement"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDelete(item.id)}
                className="p-2 rounded-lg hover:bg-rose-500/15 text-rose-600 dark:text-rose-400"
                aria-label="Delete achievement"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============ CONTACT MESSAGES ============ */
export function MessagesViewer({
  messages,
  onChange,
  onRefresh,
  notify,
  canWrite,
}: {
  messages: ContactMessage[];
  onChange: (next: ContactMessage[]) => void;
  onRefresh: () => void;
  notify: NotifyFn;
  canWrite: boolean;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const toggleRead = async (msg: ContactMessage) => {
    if (!canWrite) return;
    setBusyId(msg.id);
    try {
      await markContactMessageRead(msg.id, !msg.read);
      onChange(messages.map((m) => (m.id === msg.id ? { ...m, read: !m.read } : m)));
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canWrite) return;
    setBusyId(id);
    try {
      await deleteCollectionItem('contactMessages', id);
      onChange(messages.filter((m) => m.id !== id));
      notify('success', 'Message deleted.');
    } catch (err) {
      notify('error', parseFirestoreErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">Contact Messages</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Private inbox visible only to the verified owner ({messages.length} total).
          </p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={onRefresh}
            className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            Refresh
          </button>
        )}
      </div>

      {!canWrite ? (
        <div className="glass-panel rounded-xl p-6 text-sm text-slate-600 dark:text-slate-400">
          Sign in with your authorized Google account (<span className="font-semibold text-slate-900 dark:text-white">sandeshbaduwal18@gmail.com</span>) inside the Security & Account tab to read private visitor messages.
        </div>
      ) : messages.length === 0 ? (
        <div className="glass-panel rounded-xl p-6 text-sm text-slate-600 dark:text-slate-400">
          No messages received yet.
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => (
            <div key={msg.id} className="glass-panel rounded-xl p-5 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {!msg.read ? '[Unread] ' : ''}
                    {msg.subject}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {msg.name} ·{' '}
                    <a href={`mailto:${msg.email}`} className="text-blue-600 dark:text-sky-400 hover:underline">
                      {msg.email}
                    </a>
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === msg.id}
                    onClick={() => toggleRead(msg)}
                    className="p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                    aria-label={msg.read ? 'Mark unread' : 'Mark read'}
                  >
                    {msg.read ? <Mail className="w-4 h-4" /> : <MailOpen className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === msg.id}
                    onClick={() => handleDelete(msg.id)}
                    className="p-2 rounded-lg hover:bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    aria-label="Delete message"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {msg.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
