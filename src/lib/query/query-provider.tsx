'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { getBrowserQueryClient } from './query-client';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const client = getBrowserQueryClient();
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
