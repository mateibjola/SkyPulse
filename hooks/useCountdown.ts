import { useState, useEffect, useRef } from 'react';
import { formatCountdown } from '@/utils';

export const useCountdown = (targetIso: string | null | undefined) => {
  const [countdown, setCountdown] = useState('');
  const [isPast, setIsPast] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!targetIso) {
      setCountdown('');
      return;
    }

    const update = () => {
      const target = new Date(targetIso).getTime();
      const now = Date.now();

      if (now >= target) {
        setIsPast(true);
        setCountdown('Now');
        if (intervalRef.current) clearInterval(intervalRef.current);
        return;
      }

      setIsPast(false);
      setCountdown(formatCountdown(targetIso));
    };

    update();
    intervalRef.current = setInterval(update, 30000); // Update every 30 seconds

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [targetIso]);

  return { countdown, isPast };
};
