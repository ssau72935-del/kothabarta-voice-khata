import { useCallback, useEffect, useRef, useState } from 'react';

export function useSpeechSynthesis() {
  const [speaking, setSpeaking] = useState(false);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const supportedRef = useRef(supported);
  supportedRef.current = supported;

  const speak = useCallback((text: string, lang: string) => {
    if (!supportedRef.current || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.95;
    u.pitch = 1;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  }, []);

  const cancel = useCallback(() => {
    if (!supportedRef.current) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (supportedRef.current) window.speechSynthesis.cancel();
    };
  }, []);

  return { speak, cancel, speaking, supported };
}
