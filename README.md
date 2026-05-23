# Compass Learning Platform

Three-course learning platform foundation for My Compass. This turn ships the shared account shell and the full Care Index Wellness course.

## Included

- Public landing page with Care Index, Behavior Decoder, and Training Studio cards
- Email/Google-style auth screens with protected `/account` and course routes
- My Compass account hub with progress tracking
- Full `/wellness` landing page
- Full `/wellness/course` six-module Care Index course
- Autosaved diagnostic answers, reflections, calculator values, favorites, protocol choices, and staff voice signals
- Care Index radar chart and downloadable PDF report
- Lovable Cloud / Supabase schema and RLS in `lovable/schema.sql`
- Lovable-ready data helpers in `src/lib/lovable.ts`

## Run Locally

```bash
npm install
npm run dev
```

Then open the Vite URL. Routes use hash navigation so they also work well in preview/static hosting:

- `#/`
- `#/login`
- `#/account`
- `#/wellness`
- `#/wellness/course`

## Lovable Cloud Setup

1. Run `lovable/schema.sql` in the Lovable/Supabase SQL editor.
2. Enable email/password and Google auth in Lovable auth settings.
3. Set the frontend env vars from `.env.example`.
4. Replace the local storage calls in `useCompassState` with the helper functions in `src/lib/lovable.ts`, or keep local storage as an optimistic cache and sync through those helpers.
5. Route AI calls through Lovable AI Gateway using `google/gemini-3-flash-preview`. The helper includes the required “starting point, not clinical advice” disclaimer.

## Notes

The generated report uses `@react-pdf/renderer`. In this sandbox, Node was not executable, so dependency installation and a production build could not be run here.
