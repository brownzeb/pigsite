import { Check, Loader2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { auth } from '../firebase';
import { formatBytes, optimizeImageFile } from '../utils/format';

interface AdminImageUploaderProps {
  prefix: string;
  maxDimension?: number;
  buttonLabel?: string;
  onUploaded: (url: string, statsSummary: string) => void;
}

export function AdminImageUploader({
  prefix,
  maxDimension = 1280,
  buttonLabel = 'Upload & Optimize Photo',
  onUploaded,
}: AdminImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [lastStats, setLastStats] = useState('');

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const user = auth.currentUser;
      if (!user) {
        setError('Please sign in with your Google admin account first.');
        return;
      }
      const idToken = await user.getIdToken();
      const optimized = await optimizeImageFile(file, maxDimension, 0.82);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          prefix,
          dataBase64: optimized.dataBase64,
        }),
      });
      const data = (await res.json()) as {
        url?: string;
        bytes?: number;
        format?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        setError(data.error || 'Upload failed.');
        return;
      }
      const savedPct = Math.max(
        0,
        Math.round((1 - optimized.optimizedBytes / Math.max(1, optimized.originalBytes)) * 100)
      );
      const summary = `${formatBytes(optimized.originalBytes)} → ${formatBytes(
        data.bytes ?? optimized.optimizedBytes
      )} (${optimized.width}×${optimized.height} ${optimized.formatLabel}, ${savedPct}% smaller)`;
      setLastStats(summary);
      onUploaded(data.url, summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-1.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] text-xs font-semibold text-[#181A16] hover:bg-[#ECE9E1] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B4D3E]" />
        ) : (
          <Upload className="w-3.5 h-3.5 text-[#1B4D3E]" />
        )}
        <span>{busy ? 'Optimizing & Uploading...' : buttonLabel}</span>
      </button>

      {lastStats && (
        <p className="text-[11px] font-mono text-[#1B4D3E] flex items-center gap-1">
          <Check className="w-3 h-3 shrink-0" />
          <span>{lastStats}</span>
        </p>
      )}
      {error && <p className="text-[11px] text-red-700">{error}</p>}
    </div>
  );
}
