/**
 * Test page for the pet (`/playground/` on the dev server, or the `npm run playground` build): like the demo, plus controls for
 * animal, stage, coins, mood, time and weather. Saved apart from the demo, and never part of the real site.
 */
export const PLAYGROUND = !!import.meta.env.VITE_PLAYGROUND || (import.meta.env.DEV && /\/playground\/?(index\.html)?$/.test(location.pathname));

/**
 * Public demo (`/demo/`): no sign-in, no Supabase — progress is kept in this browser's
 * localStorage (`sfm27.demo.v1`) and developer notes are hidden. Everything else is the real app.
 */
export const DEMO = PLAYGROUND || /\/demo\/?(index\.html)?$/.test(location.pathname);
