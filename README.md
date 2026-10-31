# 🪷 Sai Arcade: Play with Values

A retro-spiritual mini-game hub inspired by Sathya Sai teachings (Sathya, Dharma, Shanti, Prema, Ahimsa) and the Bhagavad Gita.

| Game | Difficulty | Idea |
| --- | --- | --- |
| 🎣 Values Fishing | Easy | Catch value fish, avoid Ego/Greed/Anger (60s or Zen mode) |
| 🪷 The Maya Maze | Easy | Reach the Divine Lotus; coins are Maya and add nothing |
| ⚡ Dharma Reflex | Medium | 45s clicker — virtues build combos, vices cost points |
| 🛡️ Cyber Dharma | Advanced | Triage threats with Patch/Firewall/Verify/Quarantine (keys 1–4) |

### 🌱 The Seed Keeper (3D, in progress)

A gentle 3D story game about Bhagavad Gita 2.47, on its own page of the same site (`/seed-keeper/`, or use the switch at the top). You chase a visible Fruit Counter while the game quietly measures a hidden **Steady Heart** score of sincere, steady effort. Built with Three.js + TypeScript; every model, sound and colour is generated in code, so it runs straight after `npm install`.

**Story:** Prologue (*The Empty Jar*), Level 1 (*Planting*), Level 2 (*The Storm*), Level 3 (*The Golden Merchant*) and Level 4 (*The Harvest*) with three endings and "Replay a level". Each level opens with a verse from the Bhagavad Gita. Press **H** for how to play and **M** for the map. Still to come: title and mode-select screens, the pause/settings menu, reflection screens and final polish.

**Useful addresses** (append to `/seed-keeper/`):

| Add | Does |
| --- | --- |
| `?mode=sprouts` / `gardener` / `seeker` | Pick the age mode (until the mode-select screen exists) |
| `?debug` | Shows FPS and the hidden Steady Heart; `[` / `]` change the colour grade; Alt+1–5 preview each time of day |
| `?level=N` | Start at level N (0–4) |
| `?debug&spawn=x,z,yaw` | Start Mitra somewhere specific |

**Tuning:** every number worth balancing lives in `seed-keeper/src/game/config.ts`: Steady Heart points per action (and the cap on tending bare plots), ending thresholds, the fruit hard cap, garden timings and yields, Level 1 pacing, camera and performance settings. All dialogue is in `seed-keeper/src/dialogue/lines.ts`, with a version of each line per age mode.

**Code map:** `engine/` (renderer, camera, input, audio, particles), `world/` (terrain, village, plots, lighting, grass), `characters/` (procedural figures, Kapi, the merchant's cart, Kapi's behaviour), `dialogue/`, `levels/`, `ui/`, `game/` (Game loop, GameState, config, player, interaction), `save.ts`.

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
