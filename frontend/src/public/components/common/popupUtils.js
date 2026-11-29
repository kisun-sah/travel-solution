/**
 * Validates and normalizes an admin-configured popup destination URL.
 * Returns null if empty or using an unsafe protocol.
 */
export function getSafePopupDestination(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return null;
  return trimmed;
}

/**
 * Checks whether an active popup should be shown under its configured frequency rule.
 */
export function shouldShowPopup(popup, storage = {}) {
  if (!popup || !popup._id || !popup.mediaUrl || !String(popup.mediaUrl).trim()) {
    return false;
  }

  const frequency = popup.frequency || 'once_per_session';
  const key = `popup_shown_${popup._id}`;

  if (frequency === 'always') return true;
  if (frequency === 'once_per_session') {
    return !storage.session?.getItem?.(key);
  }
  if (frequency === 'once_per_day') {
    const lastShown = storage.local?.getItem?.(key);
    if (!lastShown) return true;
    const elapsed = Date.now() - parseInt(lastShown, 10);
    return Number.isNaN(elapsed) || elapsed >= 24 * 60 * 60 * 1000;
  }
  return true;
}

/**
 * Records dismissal timestamp/flag matching the popup frequency rule.
 */
export function markPopupShown(popup, storage = {}) {
  if (!popup || !popup._id) return;
  const frequency = popup.frequency || 'once_per_session';
  const key = `popup_shown_${popup._id}`;

  if (frequency === 'once_per_session') {
    storage.session?.setItem?.(key, 'true');
  } else if (frequency === 'once_per_day') {
    storage.local?.setItem?.(key, Date.now().toString());
  }
}
