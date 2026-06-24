import { useEffect, useRef, useState } from 'react';

interface TimerProps {
  seconds: number;
  onExpire: () => void;
  running: boolean;
}

export default function Timer({ seconds, onExpire, running }: TimerProps) {
  const [remaining, setRemaining] = useState(seconds);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const expiredRef = useRef(false);

  useEffect(() => {
    setRemaining(seconds);
    expiredRef.current = false;
  }, [seconds]);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          if (!expiredRef.current) {
            expiredRef.current = true;
            setTimeout(onExpire, 500);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  }, [running, onExpire]);

  const pct = (remaining / seconds) * 100;
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDash = (pct / 100) * circumference;

  const color =
    pct > 50 ? '#22C55E' : pct > 10 ? '#EAB308' : '#EF4444';

  const isUrgent = pct <= 10 && pct > 0;

  return (
    <div className={`relative inline-flex items-center justify-center ${isUrgent ? 'animate-shake' : ''}`}>
      <svg width="88" height="88" viewBox="0 0 88 88">
        <circle cx="44" cy="44" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="8" />
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={`${strokeDash} ${circumference}`}
          strokeLinecap="round"
          transform="rotate(-90 44 44)"
          className={isUrgent ? 'animate-blink' : ''}
        />
      </svg>
      <span
        className="absolute text-xl font-bold"
        style={{ color }}
      >
        {remaining}
      </span>
    </div>
  );
}
