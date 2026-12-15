// Whether a VaelJS `--version` banner supports passing `--` script args
// after the entrypoint (introduced in 0.0.0-alpha.16). Any release at or
// after that threshold qualifies: later alphas, beta/rc prereleases of
// 0.0.0, and stable releases.

interface ParsedVersion {
  core: [number, number, number];
  prerelease: string[] | null;
}

function parseVersion(text: string): ParsedVersion | null {
  const match = /(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/.exec(text);
  if (!match) return null;
  return {
    core: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease: match[4] === undefined ? null : match[4].split("."),
  };
}

function compareIdentifiers(a: string, b: string): number {
  const aNumeric = /^\d+$/.test(a);
  const bNumeric = /^\d+$/.test(b);
  if (aNumeric && bNumeric) return Number(a) - Number(b);
  // Numeric identifiers have lower precedence than alphanumeric (SemVer).
  if (aNumeric) return -1;
  if (bNumeric) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareVersions(a: ParsedVersion, b: ParsedVersion): number {
  for (let i = 0; i < 3; i++) {
    if (a.core[i] !== b.core[i]) return a.core[i]! - b.core[i]!;
  }
  if (a.prerelease === null && b.prerelease === null) return 0;
  // A stable release outranks every prerelease of the same core version.
  if (a.prerelease === null) return 1;
  if (b.prerelease === null) return -1;
  const length = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < length; i++) {
    const left = a.prerelease[i];
    const right = b.prerelease[i];
    if (left === undefined) return -1;
    if (right === undefined) return 1;
    const order = compareIdentifiers(left, right);
    if (order !== 0) return order;
  }
  return 0;
}

const SCRIPT_ARGS_THRESHOLD: ParsedVersion = { core: [0, 0, 0], prerelease: ["alpha", "16"] };

export function supportsVaelScriptArgs(versionOutput: string): boolean {
  const parsed = parseVersion(versionOutput);
  if (parsed === null) return false;
  return compareVersions(parsed, SCRIPT_ARGS_THRESHOLD) >= 0;
}
