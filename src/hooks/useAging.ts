import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export interface AgingBuckets {
  '0-30': number;
  '31-60': number;
  '61-90': number;
  '90+': number;
}

export const useAging = () => {
  const [ar, setAr] = useState<AgingBuckets>({ '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 });
  const [ap, setAp] = useState<AgingBuckets>({ '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [arData, apData] = await Promise.all([
          api.get('/aging/ar'),
          api.get('/aging/ap'),
        ]);
        setAr(arData);
        setAp(apData);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  return { ar, ap, isLoading };
};


