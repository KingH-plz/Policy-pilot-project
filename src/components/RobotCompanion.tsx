import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, MapPin, Palette, Play, Square, Volume2, VolumeX, X } from 'lucide-react';
import { AppScreen } from '../types/compliance';
import { COLOR_SCHEMES } from '../services/colorThemes';

interface RobotCompanionProps {
  screen: AppScreen;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  visible: boolean;
  onSetVisible: (visible: boolean) => void;
  onOpenThemes: () => void;
}

const SCREEN_GREETINGS: Record<AppScreen, string> = {
  landing:
    'Hi, I am your PolicyPilot assistant. Move your mouse over any panel and I will walk you through it, or click me to start a full guided tour of the page.',
  login:
    'Welcome back. You can sign in with your account here, or pick a demo Reviewer or Admin profile to jump straight in.',
  register:
    'Let us get you set up. Create a new reviewer account here to start uploading and checking compliance proposals.',
  studio:
    'You are in the three-step Studio. Describe a compliance condition, upload a document to inspect it in its original layout, and review or approve suggested fixes.',
  workspace:
    'Welcome to the Agent Workspace. Here you can inspect flagged clauses side by side with exact rule citations and AI rewrite suggestions.',
  dashboard:
    'This is your Compliance Dashboard, where you can track overall scores, active reviews, and recent team activity at a glance.',
  new:
    'Ready to start a new check. Draft a proposal with AI or upload a document to evaluate it against your active policies.',
  knowledge:
    'Welcome to the Knowledge Base. Browse the compliance frameworks and active rules powering your checks.',
  audit:
    'This is the Audit Log. Review past approvals and export signed compliance certificates anytime.',
};

const MAX_SPEECH_CHARS = 900;
const CHUNK_TARGET_CHARS = 260;

function cleanSpeechText(raw: string, maxChars = MAX_SPEECH_CHARS): string {
  const clean = raw
    .replace(/\s+/g, ' ')
    .replace(/[•·|›»→←↑↓]+/g, ', ')
    .replace(/\s*,\s*,+/g, ', ')
    .trim();
  if (!clean) return '';
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars);
  const sentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? ')
  );
  if (sentenceEnd >= maxChars * 0.45) {
    return slice.slice(0, sentenceEnd + 1).trim();
  }
  const wordEnd = slice.lastIndexOf(' ');
  return (wordEnd > 40 ? slice.slice(0, wordEnd) : slice).trim();
}

function splitIntoSpeechChunks(text: string): string[] {
  const cleaned = cleanSpeechText(text);
  if (!cleaned) return [];
  if (cleaned.length <= CHUNK_TARGET_CHARS) return [cleaned];

  const rawSentences = cleaned.match(/[^.!?]+[.!?]*/g) || [cleaned];
  const chunks: string[] = [];
  let buffer = '';

  const pushLongPart = (part: string) => {
    let remaining = part.trim();
    while (remaining.length > CHUNK_TARGET_CHARS) {
      const slice = remaining.slice(0, CHUNK_TARGET_CHARS);
      const breakAt = Math.max(
        slice.lastIndexOf(', '),
        slice.lastIndexOf('; '),
        slice.lastIndexOf(' ')
      );
      const cut = breakAt > 40 ? breakAt : CHUNK_TARGET_CHARS;
      chunks.push(remaining.slice(0, cut).trim());
      remaining = remaining.slice(cut).replace(/^[,;\s]+/, '').trim();
    }
    if (remaining) chunks.push(remaining);
  };

  for (const s of rawSentences) {
    const sentence = s.trim();
    if (!sentence) continue;
    if (!buffer) {
      if (sentence.length > CHUNK_TARGET_CHARS) {
        pushLongPart(sentence);
      } else {
        buffer = sentence;
      }
    } else if ((buffer + ' ' + sentence).length <= CHUNK_TARGET_CHARS) {
      buffer = `${buffer} ${sentence}`;
    } else {
      chunks.push(buffer);
      if (sentence.length > CHUNK_TARGET_CHARS) {
        pushLongPart(sentence);
        buffer = '';
      } else {
        buffer = sentence;
      }
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

function extractCleanElementText(el: Element, skipButtons = false): string {
  const parts: string[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'svg' || tag === 'noscript') {
        return NodeFilter.FILTER_REJECT;
      }
      if (parent.closest('[aria-hidden="true"], [data-robot-ignore="true"], svg')) {
        return NodeFilter.FILTER_REJECT;
      }
      if (skipButtons && parent.closest('button, a[role="button"]')) {
        return NodeFilter.FILTER_REJECT;
      }
      const txt = node.textContent?.trim();
      return txt ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });

  let totalLen = 0;
  let current = walker.nextNode();
  while (current && totalLen < MAX_SPEECH_CHARS + 80) {
    const chunk = (current.textContent || '').replace(/\s+/g, ' ').trim();
    if (chunk && parts[parts.length - 1] !== chunk) {
      parts.push(chunk);
      totalLen += chunk.length + 1;
    }
    current = walker.nextNode();
  }

  return cleanSpeechText(
    parts.join('. ').replace(/([.!?])\.\s+/g, '$1 ').replace(/:\.\s+/g, ': ')
  );
}

function getDomDepth(el: Element): number {
  let depth = 0;
  let cur: Element | null = el;
  while (cur) {
    depth += 1;
    cur = cur.parentElement;
  }
  return depth;
}

function isReadablePanel(el: Element): boolean {
  const tag = el.tagName.toLowerCase();
  if (tag === 'html' || tag === 'body' || tag === 'main' || tag === 'header' || tag === 'footer') {
    return false;
  }
  if (
    tag === 'article' ||
    tag === 'li' ||
    tag === 'tr' ||
    tag === 'blockquote' ||
    el.hasAttribute('data-robot-panel') ||
    el.classList.contains('surface-card')
  ) {
    const rect = el.getBoundingClientRect();
    return rect.width > 40 && rect.height > 20 && rect.height <= 680;
  }
  const role = el.getAttribute('role');
  if (role === 'listitem' || role === 'alert' || role === 'status' || role === 'dialog') {
    const rect = el.getBoundingClientRect();
    return rect.width > 40 && rect.height > 20 && rect.height <= 680;
  }
  if (tag === 'div' || tag === 'aside' || tag === 'section') {
    const rect = el.getBoundingClientRect();
    if (rect.width < 90 || rect.height < 40 || rect.height > 480 || rect.width > 740) {
      return false;
    }
    const cls = typeof el.className === 'string' ? el.className : '';
    if (/\b(border|rounded-2xl|rounded-3xl|rounded-xl|shadow)\b/.test(cls)) {
      return true;
    }
  }
  return false;
}

function findClosestReadablePanel(target: Element): Element | null {
  let cur: Element | null = target;
  let steps = 0;
  while (cur && steps < 8) {
    if (isReadablePanel(cur)) {
      return cur;
    }
    cur = cur.parentElement;
    steps += 1;
  }
  return null;
}

interface HoveredInfo {
  key: string;
  label: string;
  el: Element;
}

function describeHoveredElement(target: Element | null): HoveredInfo | null {
  if (!target) return null;
  if (target.closest('[data-robot-ignore="true"]')) return null;

  // 1. Direct interactive control (button, link, input, tab, etc.)
  const interactive = target.closest(
    'button, a, [role="button"], input, textarea, select, [role="tab"], summary'
  );
  if (interactive) {
    const ownTip = interactive.getAttribute('data-robot-tip')?.trim();
    if (ownTip) {
      const text = cleanSpeechText(ownTip);
      if (text) return { key: `tip:${text}`, label: text, el: interactive };
    }

    const tag = interactive.tagName.toLowerCase();
    const aria = interactive.getAttribute('aria-label')?.trim();
    const title = interactive.getAttribute('title')?.trim();
    const placeholder = interactive.getAttribute('placeholder')?.trim();

    if (tag === 'input' || tag === 'textarea' || tag === 'select') {
      const desc = cleanSpeechText(aria || title || placeholder || `${tag} field`, 120);
      return {
        key: `inp:${desc}`,
        label: `Here you can enter your ${desc.toLowerCase()}.`,
        el: interactive,
      };
    }

    const visibleText = extractCleanElementText(interactive, false);
    const label = cleanSpeechText(aria || visibleText || title || '', 140);
    if (!label) return null;
    if (tag === 'a') {
      return {
        key: `act:${label}`,
        label: `This link opens ${label}.`,
        el: interactive,
      };
    }
    const cleanBtn = label.replace(/[.!?]+$/, '');
    const spoken =
      cleanBtn.length <= 36
        ? `Click here to ${cleanBtn.charAt(0).toLowerCase() + cleanBtn.slice(1)}.`
        : cleanBtn;
    return { key: `act:${cleanBtn}`, label: spoken, el: interactive };
  }

  // 2. Compare closest custom [data-robot-tip] vs closest readable panel vs text leaf
  const customTipEl = target.closest('[data-robot-tip]');
  const textLeaf = target.closest('h1, h2, h3, h4, p, blockquote, label, dt, dd');
  const panelEl = findClosestReadablePanel(target);

  const tipDepth = customTipEl ? getDomDepth(customTipEl) : -1;
  const panelDepth = panelEl ? getDomDepth(panelEl) : -1;
  const leafDepth = textLeaf ? getDomDepth(textLeaf) : -1;

  // Prefer reading what is written inside the hovered panel/card
  if (panelEl && panelDepth >= tipDepth) {
    if (panelEl.hasAttribute('data-robot-tip') && panelDepth === tipDepth) {
      const tip = cleanSpeechText(panelEl.getAttribute('data-robot-tip') || '');
      if (tip) return { key: `panel-tip:${tip}`, label: tip, el: panelEl };
    }
    const panelText = extractCleanElementText(panelEl, true);
    if (panelText && panelText.length >= 4) {
      return { key: `panel:${panelText}`, label: panelText, el: panelEl };
    }
  }

  if (customTipEl && tipDepth >= leafDepth) {
    const tip = cleanSpeechText(customTipEl.getAttribute('data-robot-tip') || '');
    if (tip) return { key: `tip:${tip}`, label: tip, el: customTipEl };
  }

  if (textLeaf) {
    const leafText = extractCleanElementText(textLeaf, true);
    if (leafText && leafText.length >= 3) {
      return { key: `txt:${leafText}`, label: leafText, el: textLeaf };
    }
  }

  return null;
}

export function RobotCompanion({
  screen,
  audioEnabled,
  onToggleAudio,
  visible,
  onSetVisible,
  onOpenThemes,
}: RobotCompanionProps) {
  const [roamEnabled, setRoamEnabled] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tipText, setTipText] = useState<string>(SCREEN_GREETINGS[screen]);
  const [tipVisible, setTipVisible] = useState(false);
  const [bubbleOnLeft, setBubbleOnLeft] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const eyeGroupRef = useRef<SVGGElement | null>(null);
  const tourActiveRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const skipNextDockRef = useRef(false);
  const suppressClickRef = useRef(false);
  const dragRafRef = useRef<number | null>(null);

  const posRef = useRef<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? Math.max(20, window.innerWidth - 126) : 1120,
    y: typeof window !== 'undefined' ? Math.max(96, window.innerHeight - 134) : 580,
  });

  const audioEnabledRef = useRef(audioEnabled);
  const roamEnabledRef = useRef(roamEnabled);
  const speechSupportedRef = useRef(speechSupported);

  const speechTokenRef = useRef(0);
  const lastSpokenKeyRef = useRef<string>('');
  const lastHoveredElRef = useRef<Element | null>(null);
  const lastRawTargetRef = useRef<EventTarget | null>(null);
  const bubbleOnLeftRef = useRef(true);
  const debounceTimerRef = useRef<number | null>(null);
  const speakDelayTimerRef = useRef<number | null>(null);
  const watchdogTimerRef = useRef<number | null>(null);
  const keepAliveTimerRef = useRef<number | null>(null);
  const hideTipTimerRef = useRef<number | null>(null);
  const lastMoveTimeRef = useRef<number>(0);
  const lastGlideTimeRef = useRef<number>(0);
  const gazeRafRef = useRef<number | null>(null);
  const pendingPointerRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    audioEnabledRef.current = audioEnabled;
  }, [audioEnabled]);

  useEffect(() => {
    roamEnabledRef.current = roamEnabled;
  }, [roamEnabled]);

  useEffect(() => {
    const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    setSpeechSupported(supported);
    speechSupportedRef.current = supported;
  }, []);

  const applyTransform = useCallback((x: number, y: number) => {
    posRef.current = { x, y };
    if (rootRef.current) {
      rootRef.current.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    }
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const nextLeft = x > w * 0.52;
    if (nextLeft !== bubbleOnLeftRef.current) {
      bubbleOnLeftRef.current = nextLeft;
      setBubbleOnLeft(nextLeft);
    }
  }, []);

  const clearSpeechTimers = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (speakDelayTimerRef.current !== null) {
      window.clearTimeout(speakDelayTimerRef.current);
      speakDelayTimerRef.current = null;
    }
    if (watchdogTimerRef.current !== null) {
      window.clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
    }
    if (keepAliveTimerRef.current !== null) {
      window.clearInterval(keepAliveTimerRef.current);
      keepAliveTimerRef.current = null;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    speechTokenRef.current += 1;
    tourActiveRef.current = false;
    setTourActive(false);
    isSpeakingRef.current = false;
    clearSpeechTimers();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // ignore
      }
    }
    setIsSpeaking(false);
  }, [clearSpeechTimers]);

  /**
   * Keeps the EXACT SAME default browser voice tone (no utter.voice / utter.lang override,
   * exact same rate=1.04, pitch=1.06, volume=0.92), plays sentences in smooth continuous
   * breaths, and optionally fires onFinished for hands-free guided tour narration.
   */
  const speakNow = useCallback(
    (rawText: string, force = false, onFinished?: () => void) => {
      if (!speechSupportedRef.current) {
        onFinished?.();
        return;
      }
      if (!force && !audioEnabledRef.current) {
        onFinished?.();
        return;
      }

      const chunks = splitIntoSpeechChunks(rawText);
      if (!chunks.length) {
        onFinished?.();
        return;
      }

      clearSpeechTimers();
      const token = ++speechTokenRef.current;

      const synth = window.speechSynthesis;
      const needsCancel = (() => {
        try {
          return synth.speaking || synth.pending;
        } catch {
          return false;
        }
      })();

      if (needsCancel) {
        try {
          synth.cancel();
        } catch {
          // ignore
        }
      }

      const startDelay = needsCancel ? 65 : 0;

      const finishAll = (completed: boolean) => {
        if (token !== speechTokenRef.current) return;
        clearSpeechTimers();
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        if (hideTipTimerRef.current) window.clearTimeout(hideTipTimerRef.current);
        hideTipTimerRef.current = window.setTimeout(() => {
          if (!isSpeakingRef.current && !tourActiveRef.current) {
            setTipVisible(false);
          }
        }, 2800);
        if (completed) {
          onFinished?.();
        }
      };

      const startKeepAlive = () => {
        if (keepAliveTimerRef.current !== null) return;
        keepAliveTimerRef.current = window.setInterval(() => {
          if (token !== speechTokenRef.current) {
            if (keepAliveTimerRef.current !== null) {
              window.clearInterval(keepAliveTimerRef.current);
              keepAliveTimerRef.current = null;
            }
            return;
          }
          try {
            if (synth.paused) synth.resume();
          } catch {
            // ignore
          }
        }, 2000);
      };

      const playChunk = (index: number) => {
        if (token !== speechTokenRef.current) return;
        if (!force && !audioEnabledRef.current) {
          finishAll(false);
          return;
        }
        if (index >= chunks.length) {
          finishAll(true);
          return;
        }

        const chunk = chunks[index];
        if (watchdogTimerRef.current !== null) {
          window.clearTimeout(watchdogTimerRef.current);
          watchdogTimerRef.current = null;
        }

        try {
          if (synth.paused) synth.resume();

          // Exact same default voice tone — do NOT override utter.voice or utter.lang!
          const utter = new SpeechSynthesisUtterance(chunk);
          utter.rate = 1.04;
          utter.pitch = 1.06;
          utter.volume = 0.92;

          let advanced = false;
          const next = () => {
            if (advanced || token !== speechTokenRef.current) return;
            advanced = true;
            if (watchdogTimerRef.current !== null) {
              window.clearTimeout(watchdogTimerRef.current);
              watchdogTimerRef.current = null;
            }
            if (index + 1 < chunks.length) {
              playChunk(index + 1);
            } else {
              finishAll(true);
            }
          };

          utter.onstart = () => {
            if (token !== speechTokenRef.current) return;
            isSpeakingRef.current = true;
            setIsSpeaking(true);
            setTipVisible(true);
            if (hideTipTimerRef.current) {
              window.clearTimeout(hideTipTimerRef.current);
              hideTipTimerRef.current = null;
            }
            startKeepAlive();
          };
          utter.onend = next;
          utter.onerror = (ev) => {
            if (token !== speechTokenRef.current) return;
            if (ev.error === 'canceled' || ev.error === 'interrupted') {
              finishAll(false);
            } else {
              next();
            }
          };

          const estChunkMs = Math.max(4800, Math.min(22000, chunk.length * 105));
          watchdogTimerRef.current = window.setTimeout(next, estChunkMs);

          synth.speak(utter);
        } catch {
          finishAll(false);
        }
      };

      speakDelayTimerRef.current = window.setTimeout(() => {
        speakDelayTimerRef.current = null;
        if (token !== speechTokenRef.current) return;
        playChunk(0);
      }, startDelay);
    },
    [clearSpeechTimers]
  );

  useEffect(() => {
    if (!visible) return;
    applyTransform(posRef.current.x, posRef.current.y);
  }, [visible, applyTransform]);

  // Screen change greeting
  useEffect(() => {
    const greeting = SCREEN_GREETINGS[screen];
    setTipText(greeting);
    setTipVisible(true);
    lastSpokenKeyRef.current = `screen:${screen}`;
    lastHoveredElRef.current = null;
    lastRawTargetRef.current = null;

    if (audioEnabledRef.current) {
      speakNow(greeting);
    }

    if (hideTipTimerRef.current) window.clearTimeout(hideTipTimerRef.current);
    hideTipTimerRef.current = window.setTimeout(() => {
      setTipVisible(false);
    }, 3600);

    return () => {
      if (hideTipTimerRef.current) window.clearTimeout(hideTipTimerRef.current);
    };
  }, [screen, speakNow]);

  // Clamp robot to viewport on resize
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      applyTransform(
        Math.min(Math.max(16, posRef.current.x), w - 118),
        Math.min(Math.max(84, posRef.current.y), h - 122)
      );
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, [applyTransform]);

  // Gentle idle roaming around screen margins
  useEffect(() => {
    if (!visible || !roamEnabled) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    const timer = window.setInterval(() => {
      if (isDraggingRef.current || Date.now() - lastMoveTimeRef.current < 4200) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const perches = [
        { x: w - 126, y: h - 134 },
        { x: w - 126, y: Math.max(118, Math.round(h * 0.44)) },
        { x: 20, y: h - 134 },
        { x: Math.max(20, w - 126), y: 108 },
      ];
      const next = perches[Math.floor(Math.random() * perches.length)];
      applyTransform(next.x, next.y);
    }, 7600);

    return () => window.clearInterval(timer);
  }, [roamEnabled, visible, applyTransform]);

  // Dock neatly when roam is disabled via the menu (skip snapping if user dragged the robot manually)
  useEffect(() => {
    if (!roamEnabled && visible) {
      if (skipNextDockRef.current) {
        skipNextDockRef.current = false;
        return;
      }
      applyTransform(
        Math.max(20, window.innerWidth - 122),
        Math.max(96, window.innerHeight - 132)
      );
    }
  }, [roamEnabled, visible, applyTransform]);

  // Zero-rerender pointer eye gaze + calm roaming + smart panel narration
  useEffect(() => {
    if (!visible) return;

    const flushGaze = () => {
      gazeRafRef.current = null;
      const pt = pendingPointerRef.current;
      if (!pt || !eyeGroupRef.current) return;

      const dx = pt.x - (posRef.current.x + 56);
      const dy = pt.y - (posRef.current.y + 30);
      const dist = Math.hypot(dx, dy) || 1;
      const ox = Math.max(-3.6, Math.min(3.6, (dx / dist) * 3.6));
      const oy = Math.max(-2.4, Math.min(2.4, (dy / dist) * 2.4));
      eyeGroupRef.current.style.transform = `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0)`;
    };

    const onPointerMove = (e: PointerEvent) => {
      lastMoveTimeRef.current = Date.now();
      pendingPointerRef.current = { x: e.clientX, y: e.clientY };
      if (gazeRafRef.current === null) {
        gazeRafRef.current = window.requestAnimationFrame(flushGaze);
      }
    };

    const onPointerOver = (e: PointerEvent) => {
      if (e.target === lastRawTargetRef.current) return;
      lastRawTargetRef.current = e.target;
      const target = e.target as Element | null;
      const info = describeHoveredElement(target);
      if (!info) return;

      if (info.el === lastHoveredElRef.current || info.key === lastSpokenKeyRef.current) {
        return;
      }

      lastHoveredElRef.current = info.el;
      lastSpokenKeyRef.current = info.key;

      setTipText(info.label);
      setTipVisible(true);

      // While a continuous Guided Tour is playing, let it finish smoothly unless user clicks Stop
      if (tourActiveRef.current) return;

      // Keep speech bubble up longer when not speaking so users can read calmly
      if (hideTipTimerRef.current) window.clearTimeout(hideTipTimerRef.current);
      if (!isSpeakingRef.current) {
        hideTipTimerRef.current = window.setTimeout(() => {
          if (!isSpeakingRef.current && !tourActiveRef.current) {
            setTipVisible(false);
          }
        }, 4200);
      }

      // Calmly glide to the opposite margin (throttled so it never jitters or blocks text)
      const now = Date.now();
      if (
        !isDraggingRef.current &&
        roamEnabledRef.current &&
        window.innerWidth >= 768 &&
        now - lastGlideTimeRef.current > 850
      ) {
        lastGlideTimeRef.current = now;
        const w = window.innerWidth;
        const h = window.innerHeight;
        const placeOnLeft = e.clientX > w * 0.5;
        const targetX = placeOnLeft ? 18 : w - 122;
        const targetY = Math.min(h - 134, Math.max(96, e.clientY - 40));
        applyTransform(targetX, targetY);
      }

      // Intentional hover dwell avoids cutting the assistant off mid-sentence during mouse sweeps
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      if (audioEnabledRef.current) {
        const textToSpeak = info.label;
        const dwellMs = isSpeakingRef.current ? 520 : 320;
        debounceTimerRef.current = window.setTimeout(() => {
          debounceTimerRef.current = null;
          if (!tourActiveRef.current) {
            speakNow(textToSpeak);
          }
        }, dwellMs);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerover', onPointerOver, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerover', onPointerOver);
      if (gazeRafRef.current !== null) {
        window.cancelAnimationFrame(gazeRafRef.current);
        gazeRafRef.current = null;
      }
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [visible, applyTransform, speakNow]);

  useEffect(() => {
    if (!audioEnabled) stopSpeech();
  }, [audioEnabled, stopSpeech]);

  useEffect(() => {
    if (!panelOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setPanelOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [panelOpen]);

  const handleRobotPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      // Only initiate dragging with left-click / primary touch (button 0)
      if (e.button !== 0) return;

      const startX = e.clientX;
      const startY = e.clientY;
      const offsetX = e.clientX - posRef.current.x;
      const offsetY = e.clientY - posRef.current.y;
      let latestX = posRef.current.x;
      let latestY = posRef.current.y;
      let didDrag = false;

      suppressClickRef.current = false;
      lastMoveTimeRef.current = Date.now();

      const flushDrag = () => {
        dragRafRef.current = null;
        applyTransform(latestX, latestY);
      };

      const onWindowMove = (ev: PointerEvent) => {
        if (!didDrag) {
          const moved = Math.hypot(ev.clientX - startX, ev.clientY - startY);
          if (moved < 5) return;
          didDrag = true;
          suppressClickRef.current = true;
          isDraggingRef.current = true;
          setIsDragging(true);
          setPanelOpen(false);
        }

        const w = window.innerWidth;
        const h = window.innerHeight;
        latestX = Math.min(Math.max(12, ev.clientX - offsetX), Math.max(12, w - 114));
        latestY = Math.min(Math.max(12, ev.clientY - offsetY), Math.max(12, h - 104));
        lastMoveTimeRef.current = Date.now();
        if (dragRafRef.current === null) {
          dragRafRef.current = window.requestAnimationFrame(flushDrag);
        }
      };

      const finishDrag = () => {
        window.removeEventListener('pointermove', onWindowMove);
        window.removeEventListener('pointerup', finishDrag);
        window.removeEventListener('pointercancel', finishDrag);
        if (dragRafRef.current !== null) {
          window.cancelAnimationFrame(dragRafRef.current);
          dragRafRef.current = null;
        }
        if (didDrag) {
          applyTransform(latestX, latestY);
          isDraggingRef.current = false;
          setIsDragging(false);
          // Keep the robot right where the user dropped it
          if (roamEnabledRef.current) {
            skipNextDockRef.current = true;
            setRoamEnabled(false);
          }
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 0);
        }
      };

      window.addEventListener('pointermove', onWindowMove, { passive: true });
      window.addEventListener('pointerup', finishDrag);
      window.addEventListener('pointercancel', finishDrag);
    },
    [applyTransform]
  );

  useEffect(() => {
    return () => {
      stopSpeech();
      if (hideTipTimerRef.current !== null) {
        window.clearTimeout(hideTipTimerRef.current);
        hideTipTimerRef.current = null;
      }
      if (dragRafRef.current !== null) {
        window.cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
    };
  }, [stopSpeech]);

  const handleToggleAudioClick = () => {
    const nextState = !audioEnabled;
    onToggleAudio();
    if (nextState) {
      const msg =
        'Hi! I am your PolicyPilot assistant. Move your mouse over any panel and I will walk you through it smoothly, or open my menu to start a continuous guided tour.';
      setTipText(msg);
      setTipVisible(true);
      speakNow(msg, true);
    } else {
      stopSpeech();
      setTipText('Audio guide muted.');
      setTipVisible(true);
    }
  };

  /**
   * Hands-free Continuous Guided Tour: walks smoothly through every major section
   * and card on the current screen from top to bottom like a live assistant narrator.
   */
  const handleTogglePageTour = () => {
    if (tourActiveRef.current) {
      stopSpeech();
      setTipText('Guided tour stopped. Hover anywhere to keep exploring.');
      setTipVisible(true);
      return;
    }

    if (!audioEnabledRef.current) {
      onToggleAudio();
    }
    setPanelOpen(false);

    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>(
        'main section h1, main section h2, [data-robot-tip], article, .surface-card'
      )
    ).filter((el) => {
      if (el.closest('[data-robot-ignore="true"], nav, header, footer')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 80 && r.height > 20;
    });

    const seen = new Set<string>();
    const stops: { el: HTMLElement; text: string }[] = [];

    for (const el of nodes) {
      const tip = el.getAttribute('data-robot-tip')?.trim();
      const raw = tip || extractCleanElementText(el, true);
      const text = cleanSpeechText(raw, 420);
      if (!text || text.length < 10) continue;
      const key = text.toLowerCase().slice(0, 60);
      if (seen.has(key)) continue;
      seen.add(key);
      stops.push({ el, text });
      if (stops.length >= 16) break;
    }

    if (!stops.length) {
      const msg = SCREEN_GREETINGS[screen];
      setTipText(msg);
      setTipVisible(true);
      speakNow(msg, true);
      return;
    }

    tourActiveRef.current = true;
    setTourActive(true);

    const walkStop = (idx: number) => {
      if (!tourActiveRef.current) return;
      if (idx >= stops.length) {
        tourActiveRef.current = false;
        setTourActive(false);
        const outro = 'That wraps up the tour of this screen. Feel free to hover over anything if you would like another look.';
        setTipText(outro);
        setTipVisible(true);
        speakNow(outro, true);
        return;
      }

      const stop = stops[idx];
      try {
        stop.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {
        // ignore
      }

      const rect = stop.el.getBoundingClientRect();
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w >= 768) {
        const placeOnLeft = rect.left + rect.width * 0.5 > w * 0.5;
        applyTransform(placeOnLeft ? 18 : w - 122, Math.min(h - 134, Math.max(96, h * 0.55)));
      }

      setTipText(stop.text);
      setTipVisible(true);
      speakNow(stop.text, true, () => {
        if (!tourActiveRef.current) return;
        // Brief natural breath between sections, then seamlessly continue
        debounceTimerRef.current = window.setTimeout(() => {
          debounceTimerRef.current = null;
          walkStop(idx + 1);
        }, 260);
      });
    };

    const intro = 'Sure, let me walk you through this page step by step.';
    setTipText(intro);
    setTipVisible(true);
    speakNow(intro, true, () => walkStop(0));
  };

  if (!visible) {
    return (
      <button
        type="button"
        data-robot-ignore="true"
        onClick={() => onSetVisible(true)}
        aria-label="Show PolicyPilot Robot Assistant"
        title="Show PolicyPilot Robot Assistant"
        className="fixed bottom-5 right-5 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-transparent p-0 drop-shadow-[0_10px_22px_rgba(37,99,235,0.28)] hover:scale-110 active:scale-95 transition-transform duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
      >
        <svg viewBox="56 5 68 54" className="h-14 w-14 overflow-visible" aria-hidden="true">
          <defs>
            <radialGradient id="ppMiniHeadWhite" cx="40%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#eef2f8" />
              <stop offset="100%" stopColor="#c4d0e0" />
            </radialGradient>
            <linearGradient id="ppMiniHeadVisor" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#050914" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="ppMiniHeadCyan" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#5eead4" />
            </linearGradient>
          </defs>

          {/* Side ear pods with cyan outer accent */}
          <rect
            x="60.2"
            y="24"
            width="6.8"
            height="17"
            rx="3.2"
            fill="url(#ppMiniHeadWhite)"
            stroke="#cbd5e1"
            strokeWidth="0.7"
          />
          <rect x="59.6" y="27" width="1.7" height="11" rx="0.85" fill="url(#ppMiniHeadCyan)" />
          <rect
            x="113"
            y="24"
            width="6.8"
            height="17"
            rx="3.2"
            fill="url(#ppMiniHeadWhite)"
            stroke="#cbd5e1"
            strokeWidth="0.7"
          />
          <rect x="118.7" y="27" width="1.7" height="11" rx="0.85" fill="url(#ppMiniHeadCyan)" />

          {/* Rounded 3D white helmet */}
          <ellipse
            cx="90"
            cy="32"
            rx="25.5"
            ry="23.5"
            fill="url(#ppMiniHeadWhite)"
            stroke="#cbd5e1"
            strokeWidth="0.85"
          />

          {/* Flat cyan forehead LED pill on top */}
          <rect x="83.5" y="9.2" width="13" height="3.2" rx="1.6" fill="url(#ppMiniHeadCyan)" />

          {/* Glossy dark visor with thin molded white bezel rim */}
          <rect
            x="69"
            y="18.5"
            width="42"
            height="27"
            rx="12"
            fill="url(#ppMiniHeadVisor)"
            stroke="#e5ecf6"
            strokeWidth="1.25"
          />

          {/* Two round cyan oval eyes (subtle blink) */}
          <g className="companion-eye">
            <ellipse cx="81.5" cy="28.2" rx="3.45" ry="3.65" fill="#5cd6f7" />
            <ellipse cx="98.5" cy="28.2" rx="3.45" ry="3.65" fill="#5cd6f7" />
          </g>

          {/* Thick curved happy cyan smile */}
          <path
            d="M81 35 Q90 42.6 99 35"
            stroke="#5cd6f7"
            strokeWidth="3.35"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </button>
    );
  }

  return (
    <div
      ref={rootRef}
      data-robot-ignore="true"
      className="fixed left-0 top-0 z-[58] select-none will-change-transform"
      style={{
        transform: `translate3d(${Math.round(posRef.current.x)}px, ${Math.round(posRef.current.y)}px, 0)`,
        transition: isDragging ? 'none' : 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Contextual Speech Bubble */}
      {(tipVisible || panelOpen) && (
        <div
          className={`pointer-events-none absolute bottom-full mb-2 w-60 sm:w-72 rounded-2xl border border-sky-400/35 bg-white/95 dark:bg-[#0B1224]/95 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-100 shadow-2xl shadow-blue-500/15 backdrop-blur-xl animate-fadeIn ${
            bubbleOnLeft ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-blue-600 dark:text-sky-300">
              {audioEnabled ? 'Pilot Voice Guide' : 'Pilot Assistant'}
            </span>
            {isSpeaking && (
              <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                <span className="w-0.5 h-2 rounded-full bg-sky-400 companion-sound-bar" />
                <span
                  className="w-0.5 h-3 rounded-full bg-blue-500 companion-sound-bar"
                  style={{ animationDelay: '0.14s' }}
                />
                <span
                  className="w-0.5 h-2 rounded-full bg-cyan-400 companion-sound-bar"
                  style={{ animationDelay: '0.28s' }}
                />
              </span>
            )}
          </div>
          <p className="line-clamp-4">{tipText}</p>
        </div>
      )}

      {/* Quick Control Popover */}
      {panelOpen && (
        <div
          className={`absolute top-1/2 -translate-y-1/2 w-52 rounded-2xl border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#0B1224]/95 p-2 shadow-2xl backdrop-blur-xl space-y-1 animate-fadeIn ${
            bubbleOnLeft ? 'right-full mr-3' : 'left-full ml-3'
          }`}
        >
          <button
            type="button"
            onClick={handleToggleAudioClick}
            className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
              audioEnabled
                ? 'bg-blue-600 text-white'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {audioEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              Audio Hover
            </span>
            <span className="font-mono text-[10px]">
              {speechSupported ? (audioEnabled ? 'ON' : 'OFF') : 'N/A'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleTogglePageTour}
            className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
              tourActive
                ? 'bg-emerald-600 text-white'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {tourActive ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 text-emerald-500 fill-current" />
              )}
              {tourActive ? 'Stop Tour' : 'Guided Tour'}
            </span>
            <span className="font-mono text-[10px] opacity-80">
              {tourActive ? 'LIVE' : 'AUTO'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setRoamEnabled((r) => !r)}
            className="w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              {roamEnabled ? (
                <Compass className="h-3.5 w-3.5 text-sky-500" />
              ) : (
                <MapPin className="h-3.5 w-3.5 text-sky-500" />
              )}
              {roamEnabled ? 'Roam Free' : 'Docked'}
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              {roamEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPanelOpen(false);
              onOpenThemes();
            }}
            className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
          >
            <Palette className="h-3.5 w-3.5 text-indigo-500" />
            Color Schemes ({COLOR_SCHEMES.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setPanelOpen(false);
              stopSpeech();
              onSetVisible(false);
            }}
            className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Hide Assistant
          </button>
        </div>
      )}

      {/* Miniature PolicyPilot Shield Robot matching the attached 3D Mascot */}
      <div className="relative companion-bob">
        <button
          type="button"
          onClick={() => {
            if (suppressClickRef.current) {
              suppressClickRef.current = false;
              return;
            }
            setPanelOpen((o) => !o);
          }}
          onPointerDown={handleRobotPointerDown}
          aria-label="Toggle PolicyPilot Robot Assistant controls"
          title="Click for controls • Drag to move"
          className={`group relative flex h-[88px] w-[106px] touch-none items-center justify-center focus:outline-none transition-transform duration-150 ${
            isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab'
          }`}
        >
          {/* Ambient Soft Hover Halo */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-0 top-4 rounded-full blur-xl opacity-45 group-hover:opacity-75 transition"
            style={{
              background:
                'radial-gradient(circle, rgba(56, 189, 248, 0.45) 0%, rgba(37, 99, 235, 0.16) 55%, transparent 75%)',
            }}
          />

          <svg
            viewBox="0 0 156 130"
            className="relative h-[88px] w-[106px] drop-shadow-[0_10px_18px_rgba(3,7,18,0.48)]"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="pp3dWhite" cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="58%" stopColor="#eef2f8" />
                <stop offset="100%" stopColor="#c4d0e0" />
              </radialGradient>
              <linearGradient id="pp3dBlue" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2f66f6" />
                <stop offset="55%" stopColor="#1d4ed8" />
                <stop offset="100%" stopColor="#16359c" />
              </linearGradient>
              <linearGradient id="pp3dVisor" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#050914" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <linearGradient id="pp3dShieldRim" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#93c5fd" />
                <stop offset="50%" stopColor="#60a5fa" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
              <linearGradient id="pp3dShieldFace" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#eef4fc" />
                <stop offset="100%" stopColor="#d4dfee" />
              </linearGradient>
              <linearGradient id="pp3dCyan" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#67e8f9" />
                <stop offset="50%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#5eead4" />
              </linearGradient>
            </defs>

            {/* Glowing Cyan Hover Halo Ring */}
            <ellipse
              cx="90"
              cy="121"
              rx="18"
              ry="4.2"
              fill="none"
              stroke="url(#pp3dCyan)"
              strokeWidth="3.2"
              className="pp-thruster-pulse"
            />
            <ellipse cx="90" cy="116" rx="10" ry="3.2" fill="#070d1d" />

            {/* Tapered White Lower Hover Cone */}
            <path
              d="M73 95 H107 L102 114 C102 116.5 78 116.5 78 114 Z"
              fill="url(#pp3dWhite)"
              stroke="#cbd5e1"
              strokeWidth="0.6"
            />

            {/* Royal Blue Waist Dome */}
            <path d="M74 96 C79 86 101 86 106 96 Z" fill="url(#pp3dBlue)" />

            {/* Left Arm (Viewer's Right) hanging with blue hand */}
            <g className={isSpeaking ? 'pp-arm-speaking' : ''}>
              <circle cx="118" cy="70" r="8.2" fill="url(#pp3dBlue)" />
              <path
                d="M112 66 C112 54 133 54 133 67 C128 65 118 65 112 66 Z"
                fill="url(#pp3dWhite)"
              />
              <path
                d="M123 68 L131 85"
                stroke="url(#pp3dWhite)"
                strokeWidth="10.5"
                strokeLinecap="round"
              />
              <circle cx="132" cy="87" r="6.4" fill="#0b1328" />
              <path
                d="M133 90 L138 109"
                stroke="url(#pp3dWhite)"
                strokeWidth="9.8"
                strokeLinecap="round"
              />
              <circle cx="140" cy="113" r="6.5" fill="url(#pp3dBlue)" />
            </g>

            {/* Right Arm (Viewer's Left) raised holding PolicyPilot shield */}
            <g>
              <circle cx="63" cy="70" r="8.2" fill="url(#pp3dBlue)" />
              <path
                d="M48 67 C48 54 69 54 69 66 C63 65 53 65 48 67 Z"
                fill="url(#pp3dWhite)"
              />
              <path
                d="M58 68 L50 87"
                stroke="url(#pp3dWhite)"
                strokeWidth="10.5"
                strokeLinecap="round"
              />
              <circle cx="49" cy="88" r="6.4" fill="#0b1328" />
              <path
                d="M47 88 L28 78"
                stroke="url(#pp3dWhite)"
                strokeWidth="9.8"
                strokeLinecap="round"
              />
              <g fill="url(#pp3dWhite)" stroke="#cbd5e1" strokeWidth="0.45">
                <ellipse cx="25" cy="76.5" rx="6.5" ry="2.8" />
                <rect x="20" y="71.5" width="2.2" height="5" rx="1.1" />
                <rect x="22.8" y="70.8" width="2.2" height="5.5" rx="1.1" />
                <rect x="25.6" y="71.2" width="2.2" height="5.2" rx="1.1" />
                <rect x="28.4" y="72.4" width="2.1" height="4.2" rx="1" />
              </g>
            </g>

            {/* Floating 3D PolicyPilot Shield Logo above palm */}
            <g className="pp-shield-bob">
              <path
                d="M28 25 C40 29.5 48 32 50.5 34.5 L50.5 48 C50.5 60 41.5 69.5 28 74.5 C14.5 69.5 5.5 60 5.5 48 L5.5 34.5 C8 32 16 29.5 28 25 Z"
                transform="translate(2.8, 0.4)"
                fill="#7dd3fc"
                opacity="0.92"
              />
              <path
                d="M28 25 C40 29.5 48 32 50.5 34.5 L50.5 48 C50.5 60 41.5 69.5 28 74.5 C14.5 69.5 5.5 60 5.5 48 L5.5 34.5 C8 32 16 29.5 28 25 Z"
                fill="url(#pp3dShieldRim)"
              />
              <path
                d="M28 32 C36 35.2 41.5 37 43 38.8 L43 48 C43 56.2 37 62.6 28 66.2 C19 62.6 13 56.2 13 48 L13 38.8 C14.5 37 20 35.2 28 32 Z"
                fill="url(#pp3dShieldFace)"
              />
              <path
                d="M20.5 49.5 L26 55 L36.5 43.2"
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Round White Spherical Torso / Chest */}
            <ellipse
              cx="90"
              cy="79"
              rx="25.5"
              ry="22.5"
              fill="url(#pp3dWhite)"
              stroke="#dbe4f0"
              strokeWidth="0.6"
            />

            {/* Royal Blue Neck Collar Ring */}
            <ellipse cx="90" cy="56.5" rx="15" ry="4.5" fill="url(#pp3dBlue)" />

            {/* Chest PolicyPilot Shield Emblem */}
            <g transform="translate(77, 67)">
              <path
                d="M13 0 C19 2.5 23 3.8 24.5 5.2 L24.5 12 C24.5 18 20 22.8 13 25.5 C6 22.8 1.5 18 1.5 12 L1.5 5.2 C3 3.8 7 2.5 13 0 Z"
                fill="url(#pp3dShieldRim)"
              />
              <path
                d="M13 3.6 C17 5.3 19.6 6.2 20.5 7.2 L20.5 12 C20.5 16.2 17.5 19.4 13 21.2 C8.5 19.4 5.5 16.2 5.5 12 L5.5 7.2 C6.4 6.2 9 5.3 13 3.6 Z"
                fill="url(#pp3dShieldFace)"
              />
              <path
                d="M9 12.6 L11.8 15.6 L17.3 9.4"
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Ear pods with cyan glowing outer trim */}
            <rect x="60.5" y="24" width="6.5" height="17" rx="3.2" fill="url(#pp3dWhite)" stroke="#d1dbe8" strokeWidth="0.6" />
            <rect x="60" y="27" width="1.6" height="11" rx="0.8" fill="url(#pp3dCyan)" />
            <rect x="113" y="24" width="6.5" height="17" rx="3.2" fill="url(#pp3dWhite)" stroke="#d1dbe8" strokeWidth="0.6" />
            <rect x="118.4" y="27" width="1.6" height="11" rx="0.8" fill="url(#pp3dCyan)" />

            {/* White rounded spherical helmet */}
            <ellipse
              cx="90"
              cy="32"
              rx="25.5"
              ry="23.5"
              fill="url(#pp3dWhite)"
              stroke="#dbe4f0"
              strokeWidth="0.6"
            />

            {/* Flat cyan forehead LED pill on top (no stick antenna) */}
            <rect x="83.5" y="9.2" width="13" height="3.2" rx="1.6" fill="url(#pp3dCyan)" />

            {/* Curved dark glossy visor + thin molded white rim */}
            <rect
              x="69"
              y="18.5"
              width="42"
              height="27"
              rx="12"
              fill="url(#pp3dVisor)"
              stroke="#e5ecf6"
              strokeWidth="1.2"
            />

            {/* Cursor-tracking round cyan eyes & wide happy smile (matching attached mascot) */}
            <g
              ref={eyeGroupRef}
              style={{
                transition: 'transform 110ms ease-out',
              }}
            >
              <g className="companion-eye">
                <ellipse cx="81.5" cy="28.2" rx="3.4" ry="3.6" fill="#5cd6f7" />
                <ellipse cx="98.5" cy="28.2" rx="3.4" ry="3.6" fill="#5cd6f7" />
              </g>
              <path
                d="M81 35 Q90 42.6 99 35"
                stroke="#5cd6f7"
                strokeWidth="3.3"
                strokeLinecap="round"
                fill="none"
                className={isSpeaking ? 'pp-mouth-talk' : ''}
              />
            </g>
          </svg>
        </button>

        {/* Direct 1-Click Audio Toggle Pill Badge */}
        <button
          type="button"
          onClick={handleToggleAudioClick}
          aria-label={audioEnabled ? 'Mute audio hover guide' : 'Enable audio hover guide'}
          title={
            audioEnabled
              ? 'Audio Hover Guide is ON — Click to mute'
              : 'Click to turn ON Audio Hover Guide'
          }
          className={`absolute bottom-0 right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white dark:border-[#070B14] shadow-md transition cursor-pointer ${
            audioEnabled
              ? 'bg-emerald-500 text-white'
              : 'bg-slate-800 text-slate-200 hover:bg-blue-600'
          }`}
        >
          {audioEnabled ? (
            <Volume2 className="h-3 w-3" />
          ) : (
            <VolumeX className="h-3 w-3" />
          )}
        </button>
      </div>
    </div>
  );
}
