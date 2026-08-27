import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Smart Resort 360 - Digital Concierge',
    short_name: 'Resort Concierge',
    description: 'Your personal resort concierge - service requests, info, and more',
    start_url: '/guest',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#166534',
    orientation: 'portrait-primary',
    scope: '/guest',
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    categories: ['travel', 'lifestyle', 'productivity'],
    shortcuts: [
      {
        name: 'Chat Concierge',
        short_name: 'Chat',
        description: 'Chat with AI concierge',
        url: '/guest/chat',
      },
      {
        name: 'Services',
        short_name: 'Services',
        description: 'Order room service & housekeeping',
        url: '/guest/services',
      },
    ],
  };
}
