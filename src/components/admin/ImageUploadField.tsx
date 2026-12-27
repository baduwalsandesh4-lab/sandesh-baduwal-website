import React, { useRef, useState } from 'react';
import { Upload, Loader2, X } from 'lucide-react';
import { SafeImage } from '../SafeImage';
import { uploadPortfolioImage } from '../../lib/portfolioService';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  folder: string;
  adminToken: string | null;
  onChange: (url: string) => void;
  aspectClass?: string;
  helperText?: string;
}

export function ImageUploadField({
  label,
  value,
  folder,
  adminToken,
  onChange,
  aspectClass = 'aspect-[16/9]',
  helperText,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await uploadPortfolioImage(file, folder, adminToken);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div
          className={`w-full sm:w-44 shrink-0 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700/80 ${aspectClass}`}
        >
          <SafeImage src={value} alt={label} fallbackLabel="No image" className="w-full h-full object-cover" />
        </div>

        <div className="flex-1 w-full space-y-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Paste image URL or upload a file"
            className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-[#050b18] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900 dark:bg-blue-600 text-white hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  Upload Image
                </>
              )}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>

          {helperText && (
            <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
          )}
          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
      </div>
    </div>
  );
}
