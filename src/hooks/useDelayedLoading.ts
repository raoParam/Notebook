'use client';

import { useEffect, useState } from 'react';

/**
 * Delays showing a loading skeleton/indicator by `delayMs` (default 120ms)
 * so instantaneous local IndexedDB reads do not cause a visual flash.
 */
export function useDelayedLoading(isLoading: boolean, delayMs = 120): boolean {
  const [showLoading, setShowLoading] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setShowLoading(false);
      return;
    }
    const timer = setTimeout(() => {
      setShowLoading(true);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [isLoading, delayMs]);

  return isLoading && showLoading;
}
