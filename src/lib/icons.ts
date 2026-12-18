/**
 * Icon helpers for subscription icons.
 *
 * Icons are resolved through the Iconify API. Users can enter:
 *  - a short Material Design icon name (e.g. "netflix", "credit-card")
 *  - a full Iconify name (e.g. "arcticons:jiohotstar", "simple-icons:canva")
 *  - a popular service name (e.g. "hotstar", "prime video")
 *
 * If an icon cannot be found, callers should render a letter avatar fallback so
 * no subscription ever shows a blank icon.
 */

export const ICON_SEARCH_PREFIXES =
  'simple-icons,logos,selfhst,thesvg-color,arcticons,cbi,streamline-logos';

const SERVICE_ICON_ALIASES: Record<string, string> = {
  hotstar: 'arcticons:jiohotstar',
  jiohotstar: 'arcticons:jiohotstar',
  'jio-hotstar': 'arcticons:jiohotstar',
  'jio hotstar': 'arcticons:jiohotstar',
  'disney hotstar': 'arcticons:jiohotstar',
  'disney+ hotstar': 'arcticons:jiohotstar',
  'disneyplus hotstar': 'arcticons:jiohotstar',
  'prime video': 'simple-icons:primevideo',
  primevideo: 'simple-icons:primevideo',
  'prime-video': 'simple-icons:primevideo',
  'amazon prime': 'simple-icons:primevideo',
  'amazon prime video': 'simple-icons:primevideo',
  disneyplus: 'selfhst:disney-plus',
  'disney plus': 'selfhst:disney-plus',
  'disney+': 'selfhst:disney-plus',
};

export function normalizeIconInput(input?: string | null): string {
  return (input || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function slugifyIconName(input: string): string {
  return normalizeIconInput(input)
    .replace(/[^a-z0-9:-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Synchronously turns user input into an Iconify name (best guess, no network). */
export function toIconifyName(input?: string | null): string {
  const normalized = normalizeIconInput(input);
  if (!normalized) {
    return '';
  }

  if (normalized.includes(':')) {
    return normalized.replace(/\s+/g, '');
  }

  const slug = slugifyIconName(normalized);
  const alias = SERVICE_ICON_ALIASES[normalized] || SERVICE_ICON_ALIASES[slug];
  if (alias) {
    return alias;
  }

  return slug ? `mdi:${slug}` : '';
}

function splitIconName(name: string): { prefix: string; icon: string } | null {
  const withoutProvider = name.startsWith('@')
    ? name.slice(name.indexOf(':') + 1)
    : name;
  const separator = withoutProvider.indexOf(':');
  if (separator <= 0 || separator === withoutProvider.length - 1) {
    return null;
  }
  return {
    prefix: withoutProvider.slice(0, separator),
    icon: withoutProvider.slice(separator + 1),
  };
}

async function iconExistsOnServer(name: string): Promise<boolean> {
  const parsed = splitIconName(name);
  if (!parsed) {
    return false;
  }

  try {
    const response = await fetch(
      `https://api.iconify.design/${encodeURIComponent(parsed.prefix)}.json?icons=${encodeURIComponent(parsed.icon)}`,
      { cache: 'force-cache' }
    );
    if (!response.ok) {
      return false;
    }

    const data = await response.json();
    if (Array.isArray(data?.not_found) && data.not_found.includes(parsed.icon)) {
      return false;
    }

    const icons = data?.icons || {};
    const aliases = data?.aliases || {};
    return Boolean(icons[parsed.icon] || aliases[parsed.icon]);
  } catch {
    return false;
  }
}

async function searchIconOnServer(query: string): Promise<string | null> {
  try {
    const response = await fetch(
      `https://api.iconify.design/search?query=${encodeURIComponent(query)}&limit=1&prefixes=${ICON_SEARCH_PREFIXES}`,
      { cache: 'force-cache' }
    );
    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    if (Array.isArray(data?.icons) && data.icons.length > 0) {
      return String(data.icons[0]);
    }
    return null;
  } catch {
    return null;
  }
}

const resolvedCache = new Map<string, string | null>();
const pendingResolutions = new Map<string, Promise<string | null>>();

/**
 * Resolves any icon input to a real Iconify name. Tries the direct/alias
 * candidate first, then searches the Iconify logo collections for the name.
 * Returns null when nothing matches.
 */
export async function resolveIconName(input?: string | null): Promise<string | null> {
  const key = normalizeIconInput(input);
  if (!key) {
    return null;
  }

  if (resolvedCache.has(key)) {
    return resolvedCache.get(key) ?? null;
  }

  const inFlight = pendingResolutions.get(key);
  if (inFlight) {
    return inFlight;
  }

  const task = (async () => {
    const candidate = toIconifyName(input);
    if (candidate && (await iconExistsOnServer(candidate))) {
      return candidate;
    }

    if (!key.includes(':') && !SERVICE_ICON_ALIASES[key]) {
      const found = await searchIconOnServer(key);
      if (found && (await iconExistsOnServer(found))) {
        return found;
      }
    }

    return null;
  })();

  pendingResolutions.set(key, task);
  try {
    const result = await task;
    resolvedCache.set(key, result);
    return result;
  } finally {
    pendingResolutions.delete(key);
  }
}
