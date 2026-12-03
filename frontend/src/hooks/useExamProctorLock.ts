import { useEffect, useRef } from 'react';

const PROCTOR_CHANNEL_NAME = 'strandpath_exam_proctor_v1';
const PROCTOR_STORAGE_PING_KEY = 'strandpath_exam_tab_ping';
const PROCTOR_VIOLATION_KEY = 'strandpath_proctor_violation_notice';

/**
 * Single shared ID per browser tab/window so multiple hooks in the same tab
 * (PortalShell + active Assessment page) never mistake each other for duplicate tabs.
 */
const CURRENT_WINDOW_TAB_ID = `win-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

let proctorDisarmedForSubmit = false;

export function disarmExamProctorForSubmission(): void {
  proctorDisarmedForSubmit = true;
}

export function saveProctorViolationNotice(message: string): void {
  try {
    sessionStorage.setItem(PROCTOR_VIOLATION_KEY, message);
    localStorage.setItem(PROCTOR_VIOLATION_KEY, message);
  } catch {
    // Ignore storage quota / SSR errors
  }
}

export function consumeProctorViolationNotice(): string | null {
  try {
    const msg =
      sessionStorage.getItem(PROCTOR_VIOLATION_KEY) ||
      localStorage.getItem(PROCTOR_VIOLATION_KEY);
    if (msg) {
      sessionStorage.removeItem(PROCTOR_VIOLATION_KEY);
      localStorage.removeItem(PROCTOR_VIOLATION_KEY);
    }
    return msg;
  } catch {
    return null;
  }
}

export async function requestExamFullscreen(): Promise<boolean> {
  try {
    if (document.fullscreenElement) return true;
    const el = document.documentElement;
    if (el.requestFullscreen) {
      await el.requestFullscreen();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function exitExamFullscreen(): void {
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen();
    }
  } catch {
    // Ignore fullscreen exit errors
  }
}

interface UseExamProctorLockOptions {
  enabled: boolean;
  onViolation: (reason: string) => void;
}

/**
 * Strict browser exam proctor lock for active student assessments.
 * Detects:
 *  - Opening a new tab, switching tabs, or minimizing the window (visibilitychange)
 *  - Switching apps / clicking outside the browser window (window blur)
 *  - Opening the site in a second browser tab (BroadcastChannel + localStorage ping)
 *  - Exiting fullscreen mode after fullscreen was entered (fullscreenchange)
 *  - Blocks right-click, copy/cut, and common new-tab/devtools shortcuts
 */
export function useExamProctorLock({ enabled, onViolation }: UseExamProctorLockOptions): void {
  const onViolationRef = useRef(onViolation);
  onViolationRef.current = onViolation;

  const triggeredRef = useRef(false);
  const wasFullscreenRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      triggeredRef.current = false;
      wasFullscreenRef.current = false;
      return;
    }

    proctorDisarmedForSubmit = false;
    triggeredRef.current = false;
    wasFullscreenRef.current = Boolean(document.fullscreenElement);

    // Short grace period so clicking "Start Assessment" + entering fullscreen never self-triggers
    let armed = false;
    const armTimer = window.setTimeout(() => {
      armed = true;
      if (document.fullscreenElement) {
        wasFullscreenRef.current = true;
      }
    }, 500);

    const triggerOnce = (reason: string) => {
      if (!armed || triggeredRef.current || proctorDisarmedForSubmit) return;
      triggeredRef.current = true;
      exitExamFullscreen();
      onViolationRef.current(reason);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerOnce('Switched tabs, opened a new tab, or minimized the browser window');
      }
    };

    const handleWindowBlur = () => {
      triggerOnce('Left the exam window or switched to another application');
    };

    const handleFullscreenChange = () => {
      if (document.fullscreenElement) {
        wasFullscreenRef.current = true;
      } else if (wasFullscreenRef.current) {
        triggerOnce('Exited fullscreen exam mode');
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      if (
        (isCtrlOrMeta && ['t', 'n', 'w', 'c', 'u', 'p'].includes(key)) ||
        (isCtrlOrMeta && e.shiftKey && ['i', 'j', 'c'].includes(key)) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
      }
    };

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(PROCTOR_CHANNEL_NAME);
        channel.postMessage({ type: 'EXAM_ACTIVE', tabId: CURRENT_WINDOW_TAB_ID });
        channel.onmessage = (event: MessageEvent<{ type?: string; tabId?: string }>) => {
          if (event.data?.tabId && event.data.tabId !== CURRENT_WINDOW_TAB_ID) {
            if (
              event.data.type === 'STUDENT_TAB_OPENED' ||
              event.data.type === 'EXAM_ACTIVE'
            ) {
              triggerOnce('Opened the platform in another browser tab during an active exam');
            }
          }
        };
      }
    } catch {
      channel = null;
    }

    const handleStoragePing = (e: StorageEvent) => {
      if (e.key === PROCTOR_STORAGE_PING_KEY && e.newValue) {
        if (!e.newValue.startsWith(CURRENT_WINDOW_TAB_ID)) {
          triggerOnce('Opened the platform in another browser tab during an active exam');
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('storage', handleStoragePing);

    return () => {
      window.clearTimeout(armTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('storage', handleStoragePing);
      channel?.close();
    };
  }, [enabled]);
}

/**
 * Broadcasts when a logged-in student opens a tab of this site so any active exam tab
 * detects duplicate tabs immediately, and logs out duplicate student tabs automatically.
 */
export function useStudentSingleTabGuard(
  enabled: boolean,
  onDuplicateTab: () => void
): void {
  const onDuplicateRef = useRef(onDuplicateTab);
  onDuplicateRef.current = onDuplicateTab;

  useEffect(() => {
    if (!enabled) return;

    let channel: BroadcastChannel | null = null;

    try {
      localStorage.setItem(PROCTOR_STORAGE_PING_KEY, `${CURRENT_WINDOW_TAB_ID}:${Date.now()}`);
    } catch {
      // Ignore storage errors
    }

    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(PROCTOR_CHANNEL_NAME);
        channel.postMessage({ type: 'STUDENT_TAB_OPENED', tabId: CURRENT_WINDOW_TAB_ID });
        channel.onmessage = (event: MessageEvent<{ type?: string; tabId?: string }>) => {
          if (event.data?.tabId && event.data.tabId !== CURRENT_WINDOW_TAB_ID) {
            if (event.data.type === 'STUDENT_TAB_OPENED') {
              channel?.postMessage({ type: 'DUPLICATE_DETECTED', tabId: CURRENT_WINDOW_TAB_ID });
              onDuplicateRef.current();
            } else if (
              event.data.type === 'DUPLICATE_DETECTED' ||
              event.data.type === 'EXAM_ACTIVE'
            ) {
              onDuplicateRef.current();
            }
          }
        };
      }
    } catch {
      channel = null;
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === PROCTOR_STORAGE_PING_KEY && e.newValue) {
        if (!e.newValue.startsWith(CURRENT_WINDOW_TAB_ID)) {
          onDuplicateRef.current();
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      channel?.close();
    };
  }, [enabled]);
}
