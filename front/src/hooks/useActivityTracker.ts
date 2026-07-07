'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// Simple debounce implementation to avoid lodash dependency issues
function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  delay: number
): T & { cancel: () => void } {
  let timeoutId: NodeJS.Timeout | null = null;

  const debounced = (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };

  debounced.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return debounced as T & { cancel: () => void };
}

// Simple throttle implementation to limit activity detection frequency
function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  delay: number
): T & { cancel: () => void } {
  let lastCall = 0;
  let timeoutId: NodeJS.Timeout | null = null;

  const throttled = (...args: Parameters<T>) => {
    const now = Date.now();

    if (now - lastCall >= delay) {
      lastCall = now;
      func(...args);
    } else {
      // If we're throttling, clear any pending timeout and set a new one
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        lastCall = Date.now();
        func(...args);
      }, delay - (now - lastCall));
    }
  };

  throttled.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return throttled as T & { cancel: () => void };
}

export interface ActivityState {
  isActive: boolean;
  isIdle: boolean;
  isAway: boolean;
  lastActivity: Date | null;
  lastActiveTime: number;
  inactivityDuration: number;
}

export interface ActivityConfig {
  idleTimeout: number;      // Time to wait before considering user idle (2 minutes)
  awayTimeout: number;      // Time to wait before considering user away (10 minutes)
  debounceOnline: number;   // Debounce when coming back online (15-30 seconds)
  debounceIdle: number;     // Debounce when going idle (1 minute)
  debounceAway: number;     // Debounce when going away (2 minutes)
}

export const DEFAULT_ACTIVITY_CONFIG: ActivityConfig = {
  idleTimeout: 2 * 60 * 1000,      // 2 minutes
  awayTimeout: 10 * 60 * 1000,     // 10 minutes
  // Make going online immediate (no debounce)
  debounceOnline: 0,
  debounceIdle: 1 * 60 * 1000,     // 1 minute
  debounceAway: 2 * 60 * 1000,     // 2 minutes
};

export interface ActivityActions {
  forceActivity: () => void;
  clearTimeouts: () => void;
}

/**
 * Enhanced Activity Tracker Hook
 *
 * Tracks user activity with smart debouncing:
 * - Immediate status changes for definitive actions (page close)
 * - Buffered status changes for tab visibility (30-second delay before away)
 * - Debounced status changes for inferential changes (inactivity-based)
 * - Prevents rapid status flickering

 */
export function useActivityTracker(
  config: Partial<ActivityConfig> = {},
  onStatusChange?: (status: 'online' | 'idle' | 'away' | 'offline') => void
): ActivityState & ActivityActions & {
  config: ActivityConfig;
  isTabVisible: boolean;
} {
  const finalConfig = useMemo(() => ({ ...DEFAULT_ACTIVITY_CONFIG, ...config }), [config]);

  const [lastActivity, setLastActivity] = useState<Date | null>(new Date());
  const [lastActiveTime, setLastActiveTime] = useState(Date.now());
  const [isActive, setIsActive] = useState(true);
  const [isIdle, setIsIdle] = useState(false);
  const [isAway, setIsAway] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [inactivityDuration, setInactivityDuration] = useState(0);

  // Timeout refs for cleanup
  const idleTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const awayTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const statusChangeTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const intervalRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const tabAwayTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  // Store current state values in refs to avoid stale closures
  const stateRef = useRef({
    isActive: true,
    isIdle: false,
    isAway: false,
    lastActiveTime: Date.now()
  });

  // Update refs when state changes
  useEffect(() => {
    stateRef.current = { isActive, isIdle, isAway, lastActiveTime };
  }, [isActive, isIdle, isAway, lastActiveTime]);

  // Store callback ref to avoid stale closures
  const onStatusChangeRef = useRef(onStatusChange);
  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  // Track activity events (stable reference)
  const activityEvents = useRef([
    'mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'
  ]).current;

  const clearTimeouts = useCallback(() => {
    if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
    if (awayTimeoutRef.current) clearTimeout(awayTimeoutRef.current);
    if (statusChangeTimeoutRef.current) clearTimeout(statusChangeTimeoutRef.current);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (tabAwayTimeoutRef.current) clearTimeout(tabAwayTimeoutRef.current);
  }, []);

  // Create stable debounced functions with state checking to prevent unnecessary emissions
  const debouncedGoIdle = useRef(
    debounce(() => {
      const currentState = stateRef.current;
      // Only emit if we're actually changing FROM active TO idle
      if (currentState.isActive && !currentState.isIdle) {
        setIsActive(false);
        setIsIdle(true);
        console.log('📤 Status change: active → idle');
        onStatusChangeRef.current?.('idle');
      }
    }, finalConfig.debounceIdle)
  ).current;

  const debouncedGoAway = useRef(
    debounce(() => {
      const currentState = stateRef.current;
      // Only emit if we're actually changing TO away
      if (!currentState.isAway) {
        setIsIdle(false);
        setIsAway(true);
        console.log('📤 Status change: idle → away');
        onStatusChangeRef.current?.('away');
      }
    }, finalConfig.debounceAway)
  ).current;

  const debouncedGoOnline = useRef(
    debounce(() => {
      const currentState = stateRef.current;
      // Only emit if we're actually changing TO active
      if (!currentState.isActive || currentState.isIdle || currentState.isAway) {
        setIsActive(true);
        setIsIdle(false);
        setIsAway(false);
        console.log('📤 Status change: → active');
        onStatusChangeRef.current?.('online');
      }
    }, finalConfig.debounceOnline)
  ).current;

  // OPTIMIZED: Pure activity tracking - no emissions, just state updates
  const updateActivityInternal = useCallback(() => {
    const now = new Date();
    const timestamp = Date.now();

    setLastActivity(now);
    setLastActiveTime(timestamp);

    // Cancel pending status changes
    debouncedGoIdle.cancel();
    debouncedGoAway.cancel();

    // Cancel tab away timeout if user becomes active (but only if tab is visible)
    if (tabAwayTimeoutRef.current && !document.hidden) {
      clearTimeout(tabAwayTimeoutRef.current);
      tabAwayTimeoutRef.current = undefined;
      // console.log('📴 User activity detected, canceling pending tab away status');
    }

    // If user was idle/away, bring them back online with debounce
    const currentState = stateRef.current;
    if (!currentState.isActive || currentState.isIdle || currentState.isAway) {
      debouncedGoOnline();
    }

    // Set new idle timeout
    clearTimeout(idleTimeoutRef.current);
    idleTimeoutRef.current = setTimeout(() => {
      debouncedGoIdle();

      // Set away timeout after idle timeout
      awayTimeoutRef.current = setTimeout(() => {
        debouncedGoAway();
      }, finalConfig.awayTimeout - finalConfig.idleTimeout);
    }, finalConfig.idleTimeout);

  }, [finalConfig, debouncedGoIdle, debouncedGoAway, debouncedGoOnline]);

  // THROTTLED activity detection - max once per 30 seconds to prevent spam
  const throttledUpdateActivity = useRef(
    throttle(updateActivityInternal, 30000) // 30 second throttle
  ).current;

  // STABILIZED: Create stable reference for event listeners to prevent cleanup failures
  const stableUpdateActivity = useCallback(() => {
    // Don't process activity if tab is hidden and we have a pending away timeout
    if (document.hidden && tabAwayTimeoutRef.current) {
      console.log('🚫 Ignoring activity while tab is hidden and away timeout is pending');
      return;
    }
    // If we're currently idle or away, go ONLINE immediately (no throttle)
    const { isActive, isIdle, isAway } = stateRef.current;
    if (!isActive || isIdle || isAway) {
      updateActivityInternal();
      return;
    }
    // Otherwise, throttle to reduce noise when already active
    throttledUpdateActivity();
  }, [throttledUpdateActivity, updateActivityInternal]); // Add missing dependencies

  // Public updateActivity function (throttled) - for external use
  const updateActivity = useCallback(() => {
    throttledUpdateActivity();
  }, [throttledUpdateActivity]);

  const forceActivity = useCallback(() => {
    // Force activity bypasses throttling for immediate response
    updateActivityInternal();
  }, [updateActivityInternal]);

  // Handle visibility change (tab switch)
  const handleVisibilityChange = useCallback(() => {
    const isVisible = !document.hidden;
    setIsTabVisible(isVisible);

    if (isVisible) {
      // Tab became active - cancel any pending away timeout and return to online
      if (tabAwayTimeoutRef.current) {
        clearTimeout(tabAwayTimeoutRef.current);
        tabAwayTimeoutRef.current = undefined;
        // console.log('🔄 Tab became visible, canceling pending away status');
      }
      debouncedGoOnline();
    } else {
      // Tab became hidden - set 30-second buffer before going away
      // console.log('📴 Tab became hidden, starting 30-second buffer before away status');
      debouncedGoOnline.cancel();
      debouncedGoIdle.cancel();

      // Set a 30-second timeout before changing to away
      tabAwayTimeoutRef.current = setTimeout(() => {
        // console.log('⏰ 30-second buffer expired, setting away status');
        setIsActive(false);
        setIsIdle(false);
        setIsAway(true);
        onStatusChangeRef.current?.('away');
        tabAwayTimeoutRef.current = undefined;
      }, 30000); // 30 seconds
    }
  }, [debouncedGoOnline, debouncedGoIdle]);

  // Handle page unload (browser close)
  const handleBeforeUnload = useCallback(() => {
    // Immediate offline status - no debouncing
    onStatusChangeRef.current?.('offline');
  }, []);

  // Initialize and setup event listeners
  useEffect(() => {
    // Initialize activity tracking (only once)
    updateActivity();

    // STABILIZED: Add activity event listeners with stable reference
    activityEvents.forEach(event => {
      document.addEventListener(event, stableUpdateActivity, { passive: true });
    });

    // Add visibility change listener
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Add page unload listener
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      clearTimeouts();

      // STABILIZED: Remove activity event listeners with matching stable reference
      activityEvents.forEach(event => {
        document.removeEventListener(event, stableUpdateActivity);
      });

      // Remove other listeners
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);

      // MEMORY LEAK FIX: Defensive cleanup for all throttled/debounced functions
      throttledUpdateActivity?.cancel?.();
      debouncedGoIdle?.cancel?.();
      debouncedGoAway?.cancel?.();
      debouncedGoOnline?.cancel?.();
    };
  }, [
    activityEvents,
    clearTimeouts,
    debouncedGoAway,
    debouncedGoIdle,
    debouncedGoOnline,
    handleBeforeUnload,
    handleVisibilityChange,
    stableUpdateActivity,
    throttledUpdateActivity,
    updateActivity
  ]); // Add all missing dependencies

  // Separate effect for inactivity duration tracking
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setInactivityDuration(Date.now() - stateRef.current.lastActiveTime);
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []); // Empty dependency array - this should only run once

  // MEMORY LEAK FIX: Comprehensive cleanup on unmount
  useEffect(() => {
    return () => {
      // Ensure ALL throttled/debounced functions are canceled on unmount
      console.log('🧹 Activity Tracker: Comprehensive cleanup on unmount');
      throttledUpdateActivity?.cancel?.();
      debouncedGoIdle?.cancel?.();
      debouncedGoAway?.cancel?.();
      debouncedGoOnline?.cancel?.();

      // Clear all timeouts as final safety measure
      clearTimeouts();
    };
  }, [clearTimeouts, debouncedGoAway, debouncedGoIdle, debouncedGoOnline, throttledUpdateActivity]); // Add missing dependencies

  return {
    isActive,
    isIdle,
    isAway,
    lastActivity,
    lastActiveTime,
    inactivityDuration,
    config: finalConfig,
    isTabVisible,
    forceActivity,
    clearTimeouts,
  };
}
