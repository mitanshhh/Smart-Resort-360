'use client';

import * as React from 'react';

export function getClientRoomParam(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('room') || params.get('roomCode') || sessionStorage.getItem('active_room');
}

export function useRoomParam(): string | null {
  const [room, setRoom] = React.useState<string | null>(null);

  React.useEffect(() => {
    setRoom(getClientRoomParam());
    const onPopState = () => {
      setRoom(getClientRoomParam());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return room;
}
