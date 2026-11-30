/** Read-aloud with the browser's built-in speech synthesis: free, on-device, no server. */

export function speechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

/** Narration is lightly formatted (**bold**, `code`, _italics_); speak it as plain sentences. */
export function plainText(s: string): string {
  return s
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]*)\*\*/g, '$1')
    .replace(/(^|\W)_([^_]+)_(?=\W|$)/g, '$1$2')
    .replace(/\s*\n+\s*/g, ' ')
    .trim();
}

/** Speaks the text, cancelling anything already being read. Resolves when it ends (or fails). */
export function speak(text: string): Promise<void> {
  if (!speechAvailable()) return Promise.resolve();
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(plainText(text));
    u.rate = 1;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    synth.speak(u);
  });
}

export function stopSpeaking(): void {
  if (speechAvailable()) window.speechSynthesis.cancel();
}

/** How long to hold on a narrated step when not reading aloud: roughly reading speed, bounded. */
export function readingTimeMs(text: string): number {
  const words = plainText(text).split(/\s+/).filter(Boolean).length;
  return Math.min(10_000, Math.max(2_500, words * 260));
}
