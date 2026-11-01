# 🪷 Sai Arcade: Play with Values

A retro-spiritual mini-game hub inspired by Sathya Sai teachings (Sathya, Dharma, Shanti, Prema, Ahimsa) and the Bhagavad Gita.

| Game | Difficulty | Idea |
| --- | --- | --- |
| 🎣 Values Fishing | Easy | Catch value fish, avoid Ego/Greed/Anger (60s or Zen mode) |
| 🪷 The Maya Maze | Easy | Reach the Divine Lotus; coins are Maya and add nothing |
| ⚡ Dharma Reflex | Medium | 45s clicker — virtues build combos, vices cost points |
| 🛡️ Cyber Dharma | Advanced | Triage threats with Patch/Firewall/Verify/Quarantine (keys 1–4) |

### 🌱 The Seed Keeper (3D)

A gentle three-minute 3D garden story with one message: **Bhagavad Gita 2.47**, "You have a right to your actions alone, but never to their fruits." It lives on its own page of the same site (`/seed-keeper/`, or use the switch at the top). Built with Three.js + TypeScript; every model, sound and colour is generated in code.

**Three levels**, chosen on the first screen:

| Level | For | What changes |
| --- | --- | --- |
| 🌱 Little Sprouts | Little kids (5–9) | Simple taps, short sentences, unlimited water, no way to fail; the storm is just wind |
| 🧑‍🌾 Gardener | Older kids and teens | Limited watering can, a real storm, a real choice, a reflection question at the end |
| 🕉️ Seeker | Adults | Everything in Gardener plus inner thoughts, the verse in Sanskrit, a note on Arjuna, and a journal question |

**The day:** a short opening message (focus on your effort, not the outcome) → plant as many seeds as you can on a 5 × 5 field (one tap plants and waters; some sprout, some don't; seeds and water are unlimited) → a storm: keep working through it while gusts knock plants down → when it ends, half the garden is clearly dead (flattened, dark, marked 🥀, with a banner) → replant → the Fruit Counter dissolves and the hidden **Steady Heart** score of your effort is revealed → the verse. Press **H** for how to play and **M** for the map.

**Useful addresses** (append to `/seed-keeper/`): `?mode=sprouts|gardener|seeker` skips the level menu; `?debug` shows the hidden Steady Heart.

**Tuning:** every number worth balancing (scoring, ending thresholds, fruit goal, phase timings, garden speed) lives in `seed-keeper/src/game/config.ts`. All dialogue is in `seed-keeper/src/dialogue/lines.ts`, with a version of each line per level. The story script is `seed-keeper/src/levels/day.ts`.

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
