# Mushroom Revolution

A faithful browser recreation of the classic 2009 Flash tower defense game **Mushroom Revolution** — complete with generated Flash-style 2D sprite art, **Gomphus** towers (`$100`), all 5 elemental gems (`$200` each) following the authentic `Fire > Earth > Wind > Thunder > Water > Fire` cycle, all 20 two- and three-gem combinations, all 10 milestone accessories, **10 Worlds** (scaling up to 70 waves), SQLite persistence, and Docker + Nginx deployment.

## Quick Start (Docker Compose)

```bash
docker compose up --build
```

Then open **http://localhost:8080** in your browser.

- **Web (Nginx):** Serves the built React + HTML5 Canvas game and sprite assets on port `8080`, reverse-proxying `/api/*` to the Node.js API.
- **API (Node 24 + SQLite):** Persists player profile, unlocked worlds, high scores, medals, discovered gem recipes, and mid-run save states in a persistent Docker volume (`sqlite_data`).
