import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <span
      role="status"
      aria-label="Mod offline — se folosesc datele salvate local"
      title="Mod offline — se folosesc datele salvate local"
      className="h-[30px] w-[30px] md:h-auto md:w-auto md:min-h-[38px] md:min-w-[38px] md:p-1.5 rounded-lg md:rounded-xl border border-amber-400/60 bg-amber-50 text-amber-700 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-300 inline-flex items-center justify-center shrink-0"
    >
      <WifiOff className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
    </span>
  );
};
