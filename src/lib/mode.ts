/**
 * Public demo (`/demo/`): no sign-in, no Supabase — progress is kept in this browser's
 * localStorage (`sfm27.demo.v1`) and developer notes are hidden. Everything else is the real app.
 */
export const DEMO = /\/demo\/?(index\.html)?$/.test(location.pathname);
