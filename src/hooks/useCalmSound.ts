"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { BREATH_MS } from "@/lib/unwind";

const CHIME_GAP_SECONDS = 0.18;

interface Sound {
  audio: AudioContext;
  master: GainNode;
  chimes: GainNode;
  lastChimeAt: number;
}

function createSound(): Sound {
  const audio = new AudioContext();
  const master = audio.createGain();
  master.gain.setValueAtTime(0, audio.currentTime);
  master.gain.linearRampToValueAtTime(0.5, audio.currentTime + 2);
  master.connect(audio.destination);

  // A quiet, steady chord.
  for (const frequency of [130.81, 196, 261.63]) {
    const tone = audio.createOscillator();
    const level = audio.createGain();
    tone.frequency.value = frequency;
    level.gain.value = 0.035;
    tone.connect(level).connect(master);
    tone.start();
  }

  // Soft noise that swells once per breath, like the sea.
  const length = audio.sampleRate * 4;
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    samples[index] = Math.random() * 2 - 1;
  }
  const noise = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const sea = audio.createGain();
  const swell = audio.createOscillator();
  const swellDepth = audio.createGain();
  noise.buffer = buffer;
  noise.loop = true;
  filter.type = "lowpass";
  filter.frequency.value = 420;
  sea.gain.value = 0.07;
  swell.frequency.value = 1000 / BREATH_MS;
  swellDepth.gain.value = 0.05;
  noise.connect(filter).connect(sea).connect(master);
  swell.connect(swellDepth).connect(sea.gain);
  noise.start();
  swell.start();

  // Chimes with a gentle echo.
  const chimes = audio.createGain();
  const echo = audio.createDelay(1);
  const echoLevel = audio.createGain();
  echo.delayTime.value = 0.42;
  echoLevel.gain.value = 0.35;
  chimes.connect(master);
  chimes.connect(echo).connect(echoLevel).connect(master);
  echoLevel.connect(echo);

  return { audio, master, chimes, lastChimeAt: 0 };
}

/**
 * Calm generated sound: off until asked for, and silent in a hidden tab. With
 * `autoStart` it was asked for on the settings page. Browsers only allow sound
 * after a tap or a key, so it may wait for the first one.
 */
export function useCalmSound(autoStart: boolean) {
  const soundRef = useRef<Sound | null>(null);
  const [isOn, setIsOn] = useState(false);

  const stop = useCallback(() => {
    const sound = soundRef.current;
    soundRef.current = null;
    if (sound === null) {
      return;
    }
    const { audio, master } = sound;
    master.gain.cancelScheduledValues(audio.currentTime);
    master.gain.setTargetAtTime(0, audio.currentTime, 0.1);
    window.setTimeout(() => void audio.close().catch(() => undefined), 500);
  }, []);

  const start = useCallback(() => {
    if (soundRef.current !== null) {
      return;
    }
    try {
      soundRef.current = createSound();
      setIsOn(true);
    } catch {
      // No audio on this device: the page works the same without it.
      setIsOn(false);
    }
  }, []);

  const toggle = useCallback(() => {
    if (soundRef.current === null) {
      start();
    } else {
      stop();
      setIsOn(false);
    }
  }, [start, stop]);

  useEffect(() => {
    if (!autoStart) {
      return undefined;
    }
    const waiting = new AbortController();
    function begin(event: Event) {
      waiting.abort();
      // The sound button does its own work.
      if (!(
        event.target instanceof Element && event.target.closest("button")
      )) {
        start();
      }
    }
    let timer = 0;
    if (navigator.userActivation?.hasBeenActive) {
      timer = window.setTimeout(start, 0);
    } else {
      for (const type of ["pointerup", "keydown"]) {
        document.addEventListener(type, begin, { signal: waiting.signal });
      }
    }
    return () => {
      window.clearTimeout(timer);
      waiting.abort();
    };
  }, [autoStart, start]);

  const chime = useCallback((frequency: number) => {
    const sound = soundRef.current;
    if (sound === null) {
      return;
    }
    const { audio, chimes } = sound;
    const now = audio.currentTime;
    if (now - sound.lastChimeAt < CHIME_GAP_SECONDS) {
      return;
    }
    sound.lastChimeAt = now;
    const tone = audio.createOscillator();
    const level = audio.createGain();
    tone.frequency.value = frequency;
    level.gain.setValueAtTime(0.0001, now);
    level.gain.exponentialRampToValueAtTime(0.09, now + 0.03);
    level.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    tone.connect(level).connect(chimes);
    tone.start(now);
    tone.stop(now + 2.3);
  }, []);

  useEffect(() => {
    function handleVisibility() {
      const audio = soundRef.current?.audio;
      if (audio) {
        void (document.hidden ? audio.suspend() : audio.resume()).catch(
          () => undefined,
        );
      }
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      stop();
      setIsOn(false);
    };
  }, [stop]);

  return { isOn, toggle, chime };
}
