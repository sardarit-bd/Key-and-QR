'use client';

import dynamic from 'next/dynamic';
import { useState, useRef, useEffect, useCallback } from 'react';
import useEditorStore from './editorStore';
import adminMusicService from '@/services/dashboard-service/admin-music.service';
import { stopAllAudio } from '@/lib/audioCoordinator';
import toast from 'react-hot-toast';
import { Music, Upload, Play, Pause, Loader2, Volume2, Library, Trash2 } from 'lucide-react';

const MusicLibraryPickerModal = dynamic(() => import('./MusicLibraryPickerModal'), { ssr: false });

function FieldLabel({ children }) {
  return (
    <label className="block text-[10px] font-medium text-foreground-tertiary uppercase tracking-widest mb-1.5">
      {children}
    </label>
  );
}

export default function AudioProperties({ selectedEl }) {
  const patchElementData = useEditorStore((s) => s.patchElementData);
  const removeElement = useEditorStore((s) => s.removeElement);
  const activeDesignVersion = useEditorStore((s) => s.activeDesignVersion);
  const incrementVersion = useEditorStore((s) => s.incrementVersion);
  const pushHistory = useEditorStore((s) => s.pushHistory);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const fileInputRef = useRef(null);
  const audioRef = useRef(null);

  const id = selectedEl?.id;
  const audioData = selectedEl?.audioData || {};
  const audioUrl = audioData.source || '';
  const musicAssetId = audioData.musicAssetId || null;
  const title = audioData.title || '';
  const autoplay = audioData.autoplay ?? false;
  const loop = audioData.loop ?? false;
  const volume = audioData.volume ?? 1;
  const designLabel = activeDesignVersion === 'mobile' ? 'Mobile' : 'Desktop';

  // Sync volume of audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume, audioUrl]);

  // Pause preview player if URL changes or selected item changes
  useEffect(() => {
    setPlaying(false);
    setUploadError(null);
    if (audioRef.current) {
      audioRef.current.pause();
    }
  }, [audioUrl, id]);

  const applyAudioProps = useCallback(
    (props) => {
      if (!id) return;
      patchElementData(id, 'audioData', props);
      pushHistory();
      incrementVersion();
    },
    [id, patchElementData, incrementVersion, pushHistory]
  );

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
  const ALLOWED_EXTENSIONS = ['.mp3', '.wav', '.aac', '.m4a', '.ogg', '.flac'];

  const handleFileChange = async (e) => {
    if (uploading) return;
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value so selecting the same file later triggers onChange
    e.target.value = '';

    const hasValidExtension = ALLOWED_EXTENSIONS.some((ext) =>
      file.name.toLowerCase().endsWith(ext)
    );
    const isAudioMime = file.type.startsWith('audio/');

    if (!isAudioMime && !hasValidExtension) {
      const msg = 'Please select a valid audio file (MP3, WAV, AAC, M4A, OGG, FLAC)';
      toast.error(msg);
      setUploadError(msg);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      const msg = `File is too large (${sizeMb} MB). Maximum allowed size is 10 MB.`;
      toast.error(msg);
      setUploadError(msg);
      return;
    }

    setUploadError(null);
    setUploading(true);

    try {
      const response = await adminMusicService.uploadMusic({ file });
      const uploadedAsset = response?.data?.asset;
      const isDuplicate = Boolean(response?.data?.duplicate);

      if (response?.success && uploadedAsset?.url) {
        const nextTitle = title || uploadedAsset.title || file.name.replace(/\.[^/.]+$/, '');
        // Preserves existing autoplay, loop, volume, and custom title
        applyAudioProps({
          musicAssetId: uploadedAsset._id,
          source: uploadedAsset.url,
          title: nextTitle,
        });
        toast.success(
          isDuplicate
            ? 'Existing Music Library track matched and attached.'
            : 'Audio uploaded to Music Library and attached.'
        );
      } else {
        throw new Error(response?.message || 'Invalid response from server');
      }
    } catch (err) {
      console.error('[AudioUpload]', err);
      let userMessage = err?.response?.data?.message;
      if (!userMessage) {
        if (err?.response?.status === 500 || err?.response?.status === 413) {
          userMessage = 'Audio upload failed. The file may exceed the 10 MB limit or have an unsupported format.';
        } else {
          userMessage = 'Audio upload failed. Please try again.';
        }
      }
      setUploadError(userMessage);
      toast.error(userMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleSelectFromLibrary = (asset) => {
    if (!asset?.url) return;
    // Preserve existing autoplay, loop, and volume; only fill title if currently empty or replacing a library track
    const nextTitle = !title || musicAssetId ? asset.title : title;
    applyAudioProps({
      musicAssetId: asset._id,
      source: asset.url,
      title: nextTitle,
    });
    setConfirmRemove(false);
    toast.success(`Attached "${asset.title}" to ${designLabel} audio`);
  };

  const handleConfirmRemove = () => {
    if (!id) return;
    stopAllAudio();
    removeElement(id);
    setConfirmRemove(false);
    toast.success(`Removed audio from ${designLabel} layout`);
  };

  const togglePlayback = () => {
    if (!audioRef.current || !audioUrl) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      stopAllAudio();
      audioRef.current.play()
        .then(() => setPlaying(true))
        .catch(err => {
          console.error(err);
          toast.error('Failed to play audio preview');
        });
    }
  };

  return (
    <div className="space-y-5">
      {/* Audio player block */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <FieldLabel>Audio Track ({designLabel})</FieldLabel>
          {audioUrl && (
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary/10 text-primary">
              {musicAssetId ? 'Music Library' : 'Direct URL'}
            </span>
          )}
        </div>
        <div className="p-3.5 rounded-xl border border-border bg-muted flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            <Music size={18} className="text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-foreground truncate">
              {title || 'No audio selected'}
            </p>
            <p className="text-[10px] text-foreground-tertiary truncate">
              {audioUrl ? 'Ready to play' : 'Choose from library or upload'}
            </p>
          </div>
          {audioUrl && (
            <button
              type="button"
              onClick={togglePlayback}
              className="w-8 h-8 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground flex items-center justify-center shadow cursor-pointer transition-colors"
            >
              {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} className="ml-0.5" fill="currentColor" />}
            </button>
          )}
        </div>
        {audioUrl && (
          <audio
            ref={audioRef}
            src={audioUrl}
            loop={loop}
            preload="none"
            onEnded={() => setPlaying(false)}
            className="hidden"
          />
        )}
      </div>

      {/* Choose from Centralized Music Library + Upload New Audio */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          disabled={uploading}
          className="w-full h-9 flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
        >
          <Library size={13} />
          <span>{audioUrl ? 'Replace from Music Library' : 'Choose from Music Library'}</span>
        </button>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="audio/*,.mp3,.wav,.aac,.m4a,.ogg,.flac"
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full h-9 flex items-center justify-center gap-2 rounded-lg border border-border bg-background hover:bg-muted text-foreground-secondary text-xs font-medium cursor-pointer transition-colors disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              <span>Uploading Audio...</span>
            </>
          ) : (
            <>
              <Upload size={13} />
              <span>{audioUrl ? 'Upload New Audio File' : 'Upload Audio File'}</span>
            </>
          )}
        </button>

        {audioUrl && (
          confirmRemove ? (
            <div className="p-2.5 rounded-lg border border-destructive/30 bg-destructive/10 flex items-center justify-between gap-2">
              <span className="text-[11px] text-destructive font-medium">
                Remove {designLabel.toLowerCase()} audio?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleConfirmRemove}
                  className="px-2 py-1 rounded bg-destructive text-destructive-foreground text-[11px] font-semibold cursor-pointer"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemove(false)}
                  className="px-2 py-1 rounded border border-border bg-background text-[11px] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRemove(true)}
              className="w-full h-8 flex items-center justify-center gap-1.5 rounded-lg border border-destructive/25 text-destructive hover:bg-destructive/10 text-xs font-medium cursor-pointer transition-colors"
            >
              <Trash2 size={12} />
              <span>Remove Assigned Audio</span>
            </button>
          )
        )}

        <p className="mt-1.5 text-[10px] text-foreground-tertiary">
          Supported: MP3, WAV, AAC, M4A, OGG, FLAC (Max 10 MB)
        </p>
        {uploadError && (
          <div className="mt-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-[11px] text-red-600 dark:text-red-400 flex items-center justify-between">
            <span>{uploadError}</span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="underline font-medium hover:opacity-80 ml-2 shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {pickerOpen && (
        <MusicLibraryPickerModal
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          selectedMusicAssetId={musicAssetId}
          designLabel={designLabel}
          onSelect={handleSelectFromLibrary}
        />
      )}

      {/* Title */}
      <div>
        <FieldLabel>Track Title</FieldLabel>
        <input
          type="text"
          value={title}
          onChange={(e) => applyAudioProps({ title: e.target.value })}
          placeholder="e.g. Morning Inspiration"
          className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
        />
      </div>

      {/* Autoplay & Loop toggles */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-foreground">Autoplay</p>
            <p className="text-[10px] text-foreground-tertiary">Start playing automatically on scan</p>
          </div>
          <input
            type="checkbox"
            checked={autoplay}
            onChange={(e) => applyAudioProps({ autoplay: e.target.checked })}
            className="w-4 h-4 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-foreground">Loop Track</p>
            <p className="text-[10px] text-foreground-tertiary">Restart automatically when ended</p>
          </div>
          <input
            type="checkbox"
            checked={loop}
            onChange={(e) => applyAudioProps({ loop: e.target.checked })}
            className="w-4 h-4 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
          />
        </div>
      </div>

      {/* Volume slider */}
      <div>
        <FieldLabel>Volume</FieldLabel>
        <div className="flex items-center gap-2.5 h-9">
          <Volume2 size={14} className="text-foreground-tertiary shrink-0" />
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(volume * 100)}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (Number.isFinite(val)) {
                applyAudioProps({ volume: val / 100 });
              }
            }}
            className="w-full h-1.5 bg-muted rounded cursor-pointer accent-primary"
          />
          <span className="text-[10px] font-mono w-8 text-right shrink-0">
            {Math.round(volume * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
}
