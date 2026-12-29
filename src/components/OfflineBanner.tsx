import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/**
 * Calm, institutional offline indicator listening to browser navigator.onLine state.
 * Confirms that bundled IDSP Weeks 1–8 and standardized local datasets remain available.
 */
export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print border-b border-[#E5CA99] bg-[var(--an-amber-tint)] px-4 py-2 text-[13px] text-[var(--an-amber-ink)]"
    >
      <div className="mx-auto flex max-w-[1440px] items-center gap-2">
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          <strong>Offline cached mode.</strong> Bundled IDSP 2026 (Weeks 1–8), Maharashtra Week 26 pilot, and PDF report export remain available. Live optional queries (NASA POWER weather, PubMed search) require connectivity.
        </span>
      </div>
    </div>
  );
}
