import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Crux Doctor Tracker',
    short_name: 'Crux',
    description: 'Manage doctors, their patients and the care between them.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#F3F5F8',
    theme_color: '#121820',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
