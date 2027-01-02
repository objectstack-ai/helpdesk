import { beta } from '@/.collected/version.json';

/** The speech bubble of `app/icon.svg` without its tile, so that it stands on a light and on a dark page. */
export function Logo() {
  return (
    <>
      <svg viewBox="52 60 152 160" className="size-6 shrink-0" aria-hidden="true">
        <path className="fill-brand" d="M80 64h96a24 24 0 0 1 24 24v60a24 24 0 0 1-24 24h-44l-38 30v-30H80a24 24 0 0 1-24-24V88a24 24 0 0 1 24-24z" />
        <path className="stroke-fd-background" d="M96 119l22 22 42-44" fill="none" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="wordmark">HotService</span>
      {/* Before version 1.0, in both languages. Asked for by the product owner, 2027-01-02, as HotPSA has it. */}
      {beta && <span className="rounded border border-brand px-1.5 py-px text-xs font-medium text-brand">Preview</span>}
    </>
  );
}
