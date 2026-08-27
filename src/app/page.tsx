import { redirect } from 'next/navigation';
import { memoryStore } from '@/lib/db/store';

export default function RootPage() {
  const room = memoryStore.rooms[0];
  const qrKey = room?.qrIdentifier || 'qr_sec_r101_e94a821f';
  redirect(`/r/${qrKey}`);
}
