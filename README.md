# 🪷 Sai Arcade: Play with Values

A retro-spiritual mini-game hub inspired by Sathya Sai teachings (Sathya, Dharma, Shanti, Prema, Ahimsa) and the Bhagavad Gita.

| Game | Difficulty | Idea |
| --- | --- | --- |
| 🎣 Values Fishing | Easy | Catch value fish, avoid Ego/Greed/Anger (60s or Zen mode) |
| 🪷 The Maya Maze | Easy | Reach the Divine Lotus; coins are Maya and add nothing |
| ⚡ Dharma Reflex | Medium | 45s clicker — virtues build combos, vices cost points |
| 🛡️ Cyber Dharma | Advanced | Triage threats with Patch/Firewall/Verify/Quarantine (keys 1–4) |

React + Vite + Tailwind CSS v4, canvas games on `requestAnimationFrame`, Web Audio synth SFX, scores in `localStorage`.

## Develop

```bash
npm install
npm run dev
```

## Deploy to GitHub Pages

`vite.config.js` uses `base: './'`, and navigation is state-based (no router), so the build works under any repo name.

**Option A — GitHub Actions:** push to `main`, then in the repo go to *Settings → Pages → Source: GitHub Actions*. `.github/workflows/deploy.yml` builds and deploys `dist/` on every push.

**Option B — CLI:** `npm run deploy` (builds, then publishes `dist/` to the `gh-pages` branch). Set *Settings → Pages → Source: Deploy from a branch → gh-pages / root*.

Pick one option per repo.
