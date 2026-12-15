import { useCallback, useEffect, useState } from 'react';

import { deviceStorage } from '@/lib/device-storage';

// Coachmark "Aktivitas Tiket" di Tiket Saya: tampil sekali per akun (kunci per customer id di penyimpanan
// perangkat, tetap ada setelah app ditutup / logout-login). Ditandai selesai begitu ditutup dengan cara apa pun.
const keyFor = (customerId: number) => `wavy.onboarding.ticketActivities.${customerId}`;

export function useTicketActivitiesOnboarding(customerId: number | null) {
  // null = belum terbaca dari penyimpanan
  const [state, setState] = useState<{ id: number | null; pending: boolean | null }>({ id: null, pending: null });

  useEffect(() => {
    if (customerId === null) return;
    let alive = true;
    deviceStorage
      .get(keyFor(customerId))
      .then((v) => alive && setState({ id: customerId, pending: v !== '1' }))
      // penyimpanan tidak terbaca: jangan paksa tampil berulang
      .catch(() => alive && setState({ id: customerId, pending: false }));
    return () => {
      alive = false;
    };
  }, [customerId]);

  const complete = useCallback(() => {
    if (customerId === null) return;
    setState({ id: customerId, pending: false });
    deviceStorage.set(keyFor(customerId), '1').catch(() => {});
  }, [customerId]);

  return { pending: state.id === customerId && state.pending === true, complete };
}
