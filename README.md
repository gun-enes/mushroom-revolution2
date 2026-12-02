# Mushroom Revolution 2

A hand-drawn storybook tower defense sequel faithfully rebuilding the classic **Mushroom Revolution** mechanics (Gomphus towers, 5 elemental gems, all 20 2-gem & 3-gem combinations, Pure vs. Unpure leveling, all 10 milestone accessories, elemental weaknesses, and multi-stage campaigns) with SQLite persistence and Docker + Nginx deployment.

## Quick Start (Docker Compose)

```bash
docker compose up --build
```

Then open **http://localhost:8080** in your browser.

- **Web (Nginx):** Serves the built React + HTML5 Canvas game on port `8080` and reverse-proxies `/api/*` to the Node.js API.
- **API (Node 24 + SQLite):** Persists player profile, unlocked stages, high scores, medals, discovered gem recipes, and mid-run save states into a Docker volume (`sqlite_data`).

## Local Development

```bash
# Terminal 1: API
cd server && npm install && npm start

# Terminal 2: Client
cd client && npm install && npm run dev
```
