import { useEffect, useState } from 'react';
import type { MileageEntry } from '../types';
import { api } from '../lib/api';

export const useMileage = () => {
  const [entries, setEntries] = useState<MileageEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.get('/time/mileage'); // future endpoint
        setEntries((data || []).map((d: any) => ({ ...d, distanceKm: Number(d.distanceKm), ratePerKm: Number(d.ratePerKm), amount: Number(d.amount) })));
      } catch {
        setEntries([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const addEntry = async (payload: Omit<MileageEntry, 'id' | 'createdAt'>) => {
    const optimistic: MileageEntry = { ...payload, id: `tmp-${Date.now()}`, createdAt: new Date().toISOString(), amount: payload.distanceKm * payload.ratePerKm } as any;
    setEntries(prev => [optimistic, ...prev]);
    try {
      const created = await api.post('/time/mileage', payload);
      setEntries(prev => prev.map(e => e.id === optimistic.id ? created : e));
    } catch {
      setEntries(prev => prev.filter(e => e.id !== optimistic.id));
      throw new Error('Failed to add mileage entry');
    }
  };

  return { entries, isLoading, addEntry };
};
