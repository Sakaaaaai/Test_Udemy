import { useEffect, useEffectEvent, useState } from 'react';

type Props = {
  message: string;
  variant?: 'success' | 'error';
  onDismiss: () => void;
};

export default function Toast({ message, variant = 'success', onDismiss }: Props) {
  const [fading, setFading] = useState(false);
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    setFading(false);
    const fadeTimer = window.setTimeout(() => setFading(true), 3000);
    const dismissTimer = window.setTimeout(() => dismiss(), 3300);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(dismissTimer);
    };
  }, [message, variant]);

  const colors = variant === 'success'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
    : 'border-red-200 bg-red-50 text-red-900';

  return (
    <div role={variant === 'success' ? 'status' : 'alert'}
      className={`pointer-events-none fixed right-4 bottom-4 left-4 z-30 rounded-xl border px-5 py-4 text-sm font-semibold shadow-lg
        transition-opacity duration-300 sm:right-auto ${colors} ${fading ? 'opacity-0' : 'opacity-100'}`}>
      {message}
    </div>
  );
}
