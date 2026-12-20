/**
 * Lightweight browser / PWA notification helper with graceful fallback
 * when Notifications API is unavailable or denied.
 */
export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function showLocalNotification(title: string, body: string): void {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(title, { body, icon: '/icons/icon-192.png' }))
        .catch(() => {
          new Notification(title, { body, icon: '/icons/icon-192.png' });
        });
    } else {
      new Notification(title, { body, icon: '/icons/icon-192.png' });
    }
  } catch {
    // ignore notification display error
  }
}

export async function shareOrCopyLink(
  title: string,
  text: string,
  url: string,
): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, text, url });
      return 'shared';
    }
  } catch {
    // user cancelled or share unavailable — fall through to clipboard
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return 'copied';
    }
  } catch {
    // ignore
  }
  return 'failed';
}
