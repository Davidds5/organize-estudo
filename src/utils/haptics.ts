/**
 * Utilitário de feedback tátil (Haptic Feedback) para dispositivos móveis
 * Respeita navegadores sem suporte ou com políticas restritivas.
 */
export function triggerHaptic(duration = 10) {
  if (
    typeof window !== 'undefined' &&
    'navigator' in window &&
    typeof navigator.vibrate === 'function'
  ) {
    try {
      navigator.vibrate(duration);
    } catch {
      // Ignora silenciosamente se bloqueado por permissão do browser
    }
  }
}

