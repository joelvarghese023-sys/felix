"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { PlayableTrack } from "@/types/database";
import { useToast } from "@/components/ui/toast";

export type RepeatMode = "off" | "track" | "queue";
export type PlayerPresentation = "bar" | "mini" | "expanded";
export type VisualizerMode = "bars" | "circular" | "oscilloscope" | "particles" | "goldline";

interface PlayerContextValue {
  currentTrack: PlayableTrack | null;
  queue: PlayableTrack[];
  currentIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  error: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  presentation: PlayerPresentation;
  visualizerMode: VisualizerMode;
  visualizerIntensity: number;
  analyserNode: AnalyserNode | null;
  visualizerSupported: boolean;
  favouriteTrackIds: Set<string>;
  playTrack: (track: PlayableTrack, newQueue?: PlayableTrack[], sourceContext?: string) => void;
  playQueue: (tracks: PlayableTrack[], startIndex?: number, sourceContext?: string) => void;
  togglePlay: () => void;
  pause: () => void;
  nextTrack: () => void;
  previousTrack: () => void;
  seek: (seconds: number) => void;
  addToQueue: (track: PlayableTrack) => void;
  playNext: (track: PlayableTrack) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  setPresentation: (mode: PlayerPresentation) => void;
  setVisualizerMode: (mode: VisualizerMode) => void;
  setVisualizerIntensity: (val: number) => void;
  toggleFavourite: (trackId: string) => Promise<void>;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

function getSessionId(): string {
  if (typeof window === "undefined") return "ssr-session";
  try {
    let sid = sessionStorage.getItem("musicbyfelix-session-id");
    if (!sid) {
      sid = crypto.randomUUID();
      sessionStorage.setItem("musicbyfelix-session-id", sid);
    }
    return sid;
  } catch {
    return "anon-session";
  }
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { notify } = useToast();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);

  const [queue, setQueue] = useState<PlayableTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.88);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  const [presentation, setPresentation] = useState<PlayerPresentation>("bar");
  const [visualizerMode, setVisualizerModeState] = useState<VisualizerMode>("bars");
  const [visualizerIntensity, setVisualizerIntensity] = useState(1);
  const [visualizerSupported, setVisualizerSupported] = useState(true);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [favouriteTrackIds, setFavouriteTrackIds] = useState<Set<string>>(new Set());

  const sourceContextRef = useRef<string>("catalogue");
  const accumulatedDeltaRef = useRef<number>(0);
  const lastTickTimeRef = useRef<number>(0);
  const currentTrack = currentIndex >= 0 ? queue[currentIndex] || null : null;

  // Fetch initial listener favourites if signed in
  useEffect(() => {
    lastTickTimeRef.current = Date.now();
    fetch("/api/listener/favourites")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.favouriteTrackIds) {
          setFavouriteTrackIds(new Set(data.favouriteTrackIds));
        }
      })
      .catch(() => {});

    queueMicrotask(() => {
      try {
        const savedVol = localStorage.getItem("musicbyfelix-volume");
        if (savedVol) {
          const num = Number(savedVol);
          if (Number.isFinite(num) && num >= 0 && num <= 1) setVolumeState(num);
        }
        const savedVis = localStorage.getItem("musicbyfelix-visualizer") as VisualizerMode | null;
        if (savedVis) setVisualizerModeState(savedVis);
      } catch {
        // Ignore storage access errors
      }
    });
  }, []);

  const ensureWebAudioAnalyser = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || typeof window === "undefined") return;
    if (audioCtxRef.current && analyserRef.current) {
      if (audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume().catch(() => {});
      }
      return;
    }

    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) {
        setVisualizerSupported(false);
        return;
      }
      const ctx = new Ctx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;

      if (!sourceNodeRef.current) {
        sourceNodeRef.current = ctx.createMediaElementSource(audio);
        sourceNodeRef.current.connect(analyser);
        analyser.connect(ctx.destination);
      }

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      setAnalyserNode(analyser);
      setVisualizerSupported(true);
    } catch {
      setVisualizerSupported(false);
    }
  }, []);

  const sendPlaybackHeartbeat = useCallback(
    (track: PlayableTrack, pos: number, delta: number, completed: boolean) => {
      if (delta <= 0 && !completed) return;
      fetch("/api/analytics/playback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: getSessionId(),
          trackId: track.id,
          positionSeconds: Math.max(0, pos),
          deltaSeconds: Math.min(60, Math.max(0, delta)),
          completed,
          sourceContext: sourceContextRef.current,
        }),
      }).catch(() => {});
    },
    []
  );

  // Create authoritative global audio element once on mount
  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.crossOrigin = "anonymous";
    audio.volume = volume;
    audioRef.current = audio;

    const handlePauseByComparison = () => {
      audio.pause();
    };
    window.addEventListener("musicbyfelix:pause-main-player", handlePauseByComparison);

    return () => {
      window.removeEventListener("musicbyfelix:pause-main-player", handlePauseByComparison);
      audio.pause();
      audio.src = "";
      audioCtxRef.current?.close().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const selectIndexAndLoad = useCallback(
    (track: PlayableTrack, autoPlay: boolean) => {
      const audio = audioRef.current;
      if (!audio) return;

      setError(null);
      setIsBuffering(true);
      window.dispatchEvent(new CustomEvent("musicbyfelix:pause-comparison"));

      const resolvedSrc = track.streamUrl;
      if (audio.src !== new URL(resolvedSrc, window.location.origin).toString()) {
        audio.src = resolvedSrc;
      }

      // Restore previous listening position if partially played (and not near end)
      try {
        const savedPos = Number(localStorage.getItem(`musicbyfelix-pos-${track.id}`) || 0);
        if (savedPos > 3 && savedPos < (track.durationSeconds || 9999) - 5) {
          audio.currentTime = savedPos;
          setCurrentTime(savedPos);
        } else {
          audio.currentTime = 0;
          setCurrentTime(0);
        }
      } catch {
        audio.currentTime = 0;
      }

      setDuration(track.durationSeconds || 0);

      if (autoPlay) {
        ensureWebAudioAnalyser();
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            setIsBuffering(false);
            lastTickTimeRef.current = Date.now();
          })
          .catch((err) => {
            setIsPlaying(false);
            setIsBuffering(false);
            setError(
              err instanceof Error ? err.message : "Playback requires user interaction."
            );
          });
      }
    },
    [ensureWebAudioAnalyser]
  );

  const nextTrack = useCallback(() => {
    if (queue.length === 0) return;
    if (repeatMode === "track" && currentTrack) {
      seekTrackStart();
      return;
    }

    let nextIdx = currentIndex + 1;
    if (shuffle && queue.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * queue.length);
      } while (nextIdx === currentIndex);
    } else if (nextIdx >= queue.length) {
      if (repeatMode === "queue") {
        nextIdx = 0;
      } else {
        setIsPlaying(false);
        return;
      }
    }

    setCurrentIndex(nextIdx);
    const target = queue[nextIdx];
    if (target) selectIndexAndLoad(target, true);

    function seekTrackStart() {
      const audio = audioRef.current;
      if (!audio) return;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  }, [currentIndex, currentTrack, queue, repeatMode, selectIndexAndLoad, shuffle]);

  const previousTrack = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 4) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (queue.length === 0) return;
    const prevIdx = currentIndex > 0 ? currentIndex - 1 : queue.length - 1;
    setCurrentIndex(prevIdx);
    const target = queue[prevIdx];
    if (target) selectIndexAndLoad(target, true);
  }, [currentIndex, queue, selectIndexAndLoad]);

  // Bind audio element lifecycle events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      const now = Date.now();
      const ct = audio.currentTime;
      setCurrentTime(ct);
      if (currentTrack && !audio.paused) {
        const dt = (now - lastTickTimeRef.current) / 1000;
        if (dt > 0 && dt < 5) {
          accumulatedDeltaRef.current += dt;
        }
        lastTickTimeRef.current = now;

        if (accumulatedDeltaRef.current >= 10) {
          const batch = accumulatedDeltaRef.current;
          accumulatedDeltaRef.current = 0;
          sendPlaybackHeartbeat(currentTrack, ct, batch, false);
        }

        try {
          localStorage.setItem(`musicbyfelix-pos-${currentTrack.id}`, String(Math.floor(ct)));
        } catch {
          // Ignore
        }
      }
    };

    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      setIsBuffering(false);
    };

    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    const onPlay = () => {
      setIsPlaying(true);
      lastTickTimeRef.current = Date.now();
    };
    const onPause = () => {
      setIsPlaying(false);
      if (currentTrack && accumulatedDeltaRef.current >= 1) {
        const batch = accumulatedDeltaRef.current;
        accumulatedDeltaRef.current = 0;
        sendPlaybackHeartbeat(currentTrack, audio.currentTime, batch, false);
      }
    };
    const onEnded = () => {
      if (currentTrack) {
        const batch = accumulatedDeltaRef.current;
        accumulatedDeltaRef.current = 0;
        sendPlaybackHeartbeat(currentTrack, audio.duration || currentTrack.durationSeconds, batch, true);
        try {
          localStorage.removeItem(`musicbyfelix-pos-${currentTrack.id}`);
        } catch {
          // Ignore
        }
      }
      nextTrack();
    };
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setError("Audio stream temporarily unavailable or interrupted.");
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, [currentTrack, nextTrack, sendPlaybackHeartbeat]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration || seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      window.dispatchEvent(new CustomEvent("musicbyfelix:pause-comparison"));
      ensureWebAudioAnalyser();
      audio.play().catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to resume playback");
      });
    } else {
      audio.pause();
    }
  }, [currentTrack, ensureWebAudioAnalyser]);

  const playTrack = useCallback(
    (track: PlayableTrack, newQueue?: PlayableTrack[], sourceContext?: string) => {
      if (sourceContext) sourceContextRef.current = sourceContext;
      if (currentTrack?.id === track.id && !newQueue) {
        togglePlay();
        return;
      }

      if (newQueue && newQueue.length > 0) {
        const idx = newQueue.findIndex((t) => t.id === track.id);
        setQueue(newQueue);
        const resolvedIdx = idx >= 0 ? idx : 0;
        setCurrentIndex(resolvedIdx);
        selectIndexAndLoad(newQueue[resolvedIdx] || track, true);
      } else {
        const existingIdx = queue.findIndex((t) => t.id === track.id);
        if (existingIdx >= 0) {
          setCurrentIndex(existingIdx);
          selectIndexAndLoad(track, true);
        } else {
          const nextQueue = [...queue, track];
          setQueue(nextQueue);
          setCurrentIndex(nextQueue.length - 1);
          selectIndexAndLoad(track, true);
        }
      }
    },
    [currentTrack?.id, queue, selectIndexAndLoad, togglePlay]
  );

  const playQueue = useCallback(
    (tracks: PlayableTrack[], startIndex = 0, sourceContext?: string) => {
      if (tracks.length === 0) return;
      if (sourceContext) sourceContextRef.current = sourceContext;
      const safeIndex = Math.max(0, Math.min(startIndex, tracks.length - 1));
      setQueue(tracks);
      setCurrentIndex(safeIndex);
      const target = tracks[safeIndex];
      if (target) selectIndexAndLoad(target, true);
    },
    [selectIndexAndLoad]
  );

  const addToQueue = useCallback(
    (track: PlayableTrack) => {
      setQueue((prev) => {
        if (prev.some((t) => t.id === track.id)) return prev;
        return [...prev, track];
      });
      notify({ title: "Added to queue", description: track.title, type: "info" });
    },
    [notify]
  );

  const playNext = useCallback(
    (track: PlayableTrack) => {
      setQueue((prev) => {
        const filtered = prev.filter((t) => t.id !== track.id);
        const insertAt = Math.max(0, currentIndex + 1);
        filtered.splice(insertAt, 0, track);
        return filtered;
      });
      notify({ title: "Playing next", description: track.title, type: "info" });
    },
    [currentIndex, notify]
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      setQueue((prev) => {
        const copy = [...prev];
        copy.splice(index, 1);
        return copy;
      });
      if (index < currentIndex) {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (index === currentIndex) {
        setCurrentIndex(-1);
        pause();
      }
    },
    [currentIndex, pause]
  );

  const reorderQueue = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      setQueue((prev) => {
        const copy = [...prev];
        const [moved] = copy.splice(fromIndex, 1);
        if (!moved) return prev;
        copy.splice(toIndex, 0, moved);
        return copy;
      });
      if (fromIndex === currentIndex) {
        setCurrentIndex(toIndex);
      } else if (fromIndex < currentIndex && toIndex >= currentIndex) {
        setCurrentIndex((i) => i - 1);
      } else if (fromIndex > currentIndex && toIndex <= currentIndex) {
        setCurrentIndex((i) => i + 1);
      }
    },
    [currentIndex]
  );

  const clearQueue = useCallback(() => {
    pause();
    setQueue([]);
    setCurrentIndex(-1);
  }, [pause]);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
      audioRef.current.muted = clamped === 0;
    }
    try {
      localStorage.setItem("musicbyfelix-volume", String(clamped));
    } catch {
      // Ignore
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) audioRef.current.muted = next;
      return next;
    });
  }, []);

  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((m) => (m === "off" ? "queue" : m === "queue" ? "track" : "off"));
  }, []);

  const setVisualizerMode = useCallback((mode: VisualizerMode) => {
    setVisualizerModeState(mode);
    try {
      localStorage.setItem("musicbyfelix-visualizer", mode);
    } catch {
      // Ignore
    }
    fetch("/api/listener/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences: { visualizerMode: mode } }),
    }).catch(() => {});
  }, []);

  const toggleFavourite = useCallback(
    async (trackId: string) => {
      try {
        const res = await fetch("/api/listener/favourites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "track", targetId: trackId }),
        });
        if (res.status === 401) {
          notify({
            title: "Sign in to save favourites",
            description: "Create a free listener account to build your collection.",
            type: "info",
          });
          return;
        }
        const data = await res.json();
        if (res.ok) {
          setFavouriteTrackIds((prev) => {
            const next = new Set(prev);
            if (data.favourited) next.add(trackId);
            else next.delete(trackId);
            return next;
          });
          notify({
            title: data.favourited ? "Saved to favourites" : "Removed from favourites",
            type: "success",
          });
        }
      } catch {
        notify({ title: "Could not update favourite", type: "error" });
      }
    },
    [notify]
  );

  // Media Session API integration for lock-screen and headphone controls
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !currentTrack) {
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artistName,
        album: currentTrack.albumTitle || "musicbyfelix",
        artwork: currentTrack.artworkUrl
          ? [{ src: currentTrack.artworkUrl, sizes: "512x512", type: "image/jpeg" }]
          : [],
      });
      navigator.mediaSession.setActionHandler("play", () => togglePlay());
      navigator.mediaSession.setActionHandler("pause", () => pause());
      navigator.mediaSession.setActionHandler("nexttrack", () => nextTrack());
      navigator.mediaSession.setActionHandler("previoustrack", () => previousTrack());
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        if (typeof details.seekTime === "number") seek(details.seekTime);
      });
      navigator.mediaSession.setActionHandler("seekbackward", (details) => {
        seek((audioRef.current?.currentTime || 0) - (details.seekOffset || 10));
      });
      navigator.mediaSession.setActionHandler("seekforward", (details) => {
        seek((audioRef.current?.currentTime || 0) + (details.seekOffset || 10));
      });
    } catch {
      // Ignore partial browser MediaSession support
    }
  }, [currentTrack, nextTrack, pause, previousTrack, seek, togglePlay]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!currentTrack) return;

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        seek((audioRef.current?.currentTime || 0) + 5);
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        seek((audioRef.current?.currentTime || 0) - 5);
      } else if (e.key.toLowerCase() === "m") {
        toggleMute();
      } else if (e.key.toLowerCase() === "f") {
        setPresentation((p) => (p === "expanded" ? "bar" : "expanded"));
      } else if (e.shiftKey && e.key.toLowerCase() === "n") {
        nextTrack();
      } else if (e.shiftKey && e.key.toLowerCase() === "p") {
        previousTrack();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentTrack, nextTrack, previousTrack, seek, toggleMute, togglePlay]);

  const value = useMemo<PlayerContextValue>(
    () => ({
      currentTrack,
      queue,
      currentIndex,
      isPlaying,
      isBuffering,
      error,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      presentation,
      visualizerMode,
      visualizerIntensity,
      analyserNode,
      visualizerSupported,
      favouriteTrackIds,
      playTrack,
      playQueue,
      togglePlay,
      pause,
      nextTrack,
      previousTrack,
      seek,
      addToQueue,
      playNext,
      removeFromQueue,
      reorderQueue,
      clearQueue,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeatMode,
      setPresentation,
      setVisualizerMode,
      setVisualizerIntensity,
      toggleFavourite,
    }),
    [
      currentTrack,
      queue,
      currentIndex,
      isPlaying,
      isBuffering,
      error,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      presentation,
      visualizerMode,
      visualizerIntensity,
      analyserNode,
      visualizerSupported,
      favouriteTrackIds,
      playTrack,
      playQueue,
      togglePlay,
      pause,
      nextTrack,
      previousTrack,
      seek,
      addToQueue,
      playNext,
      removeFromQueue,
      reorderQueue,
      clearQueue,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeatMode,
      setVisualizerMode,
      toggleFavourite,
    ]
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
}
