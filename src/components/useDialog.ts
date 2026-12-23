import { useEffectEvent, useLayoutEffect, useRef } from 'react';

export function useDialog(onClose: () => void, busy: boolean) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeFromKeyboard = useEffectEvent(() => {
    if (!busy) onClose();
  });

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const trigger = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.focus();

    function handleKeyDown(event: KeyboardEvent) {
      // 日本語入力の変換中の Esc は、変換の取り消しに使われる
      if (event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeFromKeyboard();
      }
      if (event.key !== 'Tab' || !dialog) return;

      const controls = Array.from(dialog.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)',
      ));
      const position = controls.indexOf(document.activeElement as HTMLElement);
      const last = controls.length - 1;
      if (position === -1 || (event.shiftKey ? position === 0 : position === last)) {
        event.preventDefault();
        (controls[event.shiftKey ? last : 0] ?? dialog).focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  return dialogRef;
}
