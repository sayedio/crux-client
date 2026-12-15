'use client';

import { onlineManager } from '@tanstack/react-query';
import * as React from 'react';
import { toast } from 'sonner';

const OFFLINE_ID = 'connection-offline';

/**
 * Tells people when the network drops and when it comes back. TanStack Query pauses requests while
 * offline and refetches on reconnect, so the notice is the only thing needed on top.
 */
export function ConnectionNotice() {
  React.useEffect(() => {
    const show = () =>
      toast.warning('You are offline', {
        id: OFFLINE_ID,
        description: 'Changes will not save until the connection is back.',
        duration: Infinity,
      });

    const onOnline = () => {
      onlineManager.setOnline(true);
      toast.dismiss(OFFLINE_ID);
      toast.success('Back online');
    };
    const onOffline = () => {
      onlineManager.setOnline(false);
      show();
    };

    if (!navigator.onLine) show();
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      toast.dismiss(OFFLINE_ID);
    };
  }, []);

  return null;
}
