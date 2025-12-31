import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export interface IntegrationItem {
  id: string;
  name: string;
  type: 'Banking' | 'Accounting' | 'Payment' | 'Payroll' | 'CRM' | string;
  status: 'Connected' | 'Disconnected' | 'Error' | string;
  lastSync?: string;
  settings?: Record<string, any>;
}

export const useIntegrations = () => {
  const [items, setItems] = useState<IntegrationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const list = await api.get('/integrations');
        setItems(list);
      } catch {
        setItems([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const connect = async (id: string) => {
    try {
      const updated = await api.post(`/integrations/${id}/connect`);
      setItems(prev => prev.map(i => i.id === id ? updated : i));
    } catch {}
  };

  const disconnect = async (id: string) => {
    try {
      const updated = await api.post(`/integrations/${id}/disconnect`);
      setItems(prev => prev.map(i => i.id === id ? updated : i));
    } catch {}
  };

  return { items, isLoading, connect, disconnect };
};


