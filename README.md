# 🪷 Sai Arcade: Play with Values

A retro-spiritual mini-game hub inspired by Sathya Sai teachings (Sathya, Dharma, Shanti, Prema, Ahimsa) and the Bhagavad Gita.

| Game | Difficulty | Idea |
| --- | --- | --- |
| 🎣 Values Fishing | Easy | Catch value fish, avoid Ego/Greed/Anger (60s or Zen mode) |
| 🪷 The Maya Maze | Easy | Reach the Divine Lotus; coins are Maya and add nothing |
| ⚡ Dharma Reflex | Medium | 45s clicker — virtues build combos, vices cost points |
| 🛡️ Cyber Dharma | Advanced | Triage threats with Patch/Firewall/Verify/Quarantine (keys 1–4) |

### 🌱 The Seed Keeper (3D, in progress)

A gentle 3D story game about Bhagavad Gita 2.47, on its own page of the same site (`/seed-keeper/`, or use the switch at the top). Built with Three.js + TypeScript; every model, sound and colour is generated in code. Source lives in `seed-keeper/src/`, and all tunable numbers (scoring, ending thresholds, world layout, camera, performance) are in `seed-keeper/src/game/config.ts`. Add `?debug` to the address for an FPS / position overlay; in debug mode keys 1–5 preview each time of day and `[` / `]` change the colour grade.

React + Vite + Tailwind CSS v4, canvas games on `requestAnimationFrame`, Web Audio synth SFX, scores in `localStorage`.

## Develop

```bash
npm install
npm run dev
```

## Global leaderboard (Supabase)

Without configuration, scores are saved per browser. To share one leaderboard across all players:

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste `supabase/schema.sql`, and run it.
3. From **Project Settings → API**, copy the Project URL and the `anon` public key.
4. Local dev: copy `.env.example` to `.env.local` and fill both values.
5. Deploys: add them as repository **variables** (Settings → Secrets and variables → Actions → Variables) named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then push or re-run the workflow.

The anon key is public by design; row-level security only lets browsers read and add scores, never edit or delete them. To wipe the global board, run `truncate public.scores;` in the SQL editor.

## Deploy to GitHub Pages

`vite.config.js` uses `base: './'`, and navigation is state-based (no router), so the build works under any repo name.

**Option A — GitHub Actions:** push to `main`, then in the repo go to *Settings → Pages → Source: GitHub Actions*. `.github/workflows/deploy.yml` builds and deploys `dist/` on every push.

**Option B — CLI:** `npm run deploy` (builds, then publishes `dist/` to the `gh-pages` branch). Set *Settings → Pages → Source: Deploy from a branch → gh-pages / root*.

Pick one option per repo.
