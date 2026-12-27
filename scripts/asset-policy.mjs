/**
 * When the image downloader may ask the source again. Kept apart from sync-assets.mjs so it can be
 * tested without the network.
 */

/** Requests one run may send unless --limit says otherwise. */
export const DEFAULT_LIMIT = 200;

/** Accepts --key=value, --key value and --flag. */
export function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue;
    const [key, ...rest] = argv[i].slice(2).split('=');
    if (rest.length) out[key] = rest.join('=');
    else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
    else out[key] = true;
  }
  return out;
}

export function parseLimit(value) {
  if (value === undefined) return DEFAULT_LIMIT;
  const n = Number(value);
  if (value === true || !Number.isInteger(n) || n < 1) throw new Error('--limit needs a whole number of 1 or more');
  return n;
}

/**
 * An icon the source did not have (404) can only appear with new game data, so it is asked for
 * again once per catalog version, never because time passed. Older entries carry no version of their
 * own; they were checked under the version the manifest last recorded.
 */
export function missingNeedsRecheck(entry, currentVersion, manifestVersion) {
  const checkedFor = entry.catalogGameVersion ?? manifestVersion;
  if (!checkedFor) return true;
  return Boolean(currentVersion) && checkedFor !== currentVersion;
}
