# 🏆 Leaderboard System

A simple live leaderboard. Pick a game and a level, add player scores, and watch the top players update automatically every few seconds.

Built with **Node.js**, **Express** and **Redis** (sorted sets), with a plain HTML/CSS/JavaScript frontend.

## Features

- Separate leaderboards for each game and level (for example Cricket / National)
- Add or update a player's score; a higher score moves the player up
- Top 5 players shown, with auto-refresh every 3 seconds
- Remove a player from the board
- Input validation on both the frontend and the backend

## How it works

Each game and level combination is one Redis sorted set, stored under the key `leaderboard:<game>:<level>`. Redis keeps the players ordered by score, so fetching the top players is a single fast query.

## Tech stack

| Part      | Technology                    |
| --------- | ----------------------------- |
| Backend   | Node.js, Express              |
| Database  | Redis (sorted sets)           |
| Frontend  | HTML, CSS, vanilla JavaScript |

## Getting started

### Prerequisites

- Node.js 18 or newer
- A Redis database (the free tier on [Redis Cloud](https://redis.io/cloud/) works fine, or run Redis locally)

### Setup

```bash
git clone https://github.com/viraj2106/leaderboard-system.git
cd leaderboard-system
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Open `.env` and set your Redis connection string:

```
REDIS_URL=redis://default:YOUR_PASSWORD@YOUR_HOST:YOUR_PORT
PORT=3000
```

> Never commit `.env`. It is already listed in `.gitignore`.

### Run

```bash
npm start
```

Open http://localhost:3000 in your browser.

## API

| Method | Endpoint  | Description                                                   |
| ------ | --------- | ------------------------------------------------------------- |
| POST   | `/add`    | Add or update a score. JSON body: `username`, `score`, `game`, `level` |
| GET    | `/top`    | Top players. Query: `game`, `level`, optional `limit` (1-50, default 5) |
| DELETE | `/delete` | Remove a player. Query: `username`, `game`, `level`           |

Example:

```bash
curl -X POST http://localhost:3000/add \
  -H "Content-Type: application/json" \
  -d '{"username":"Viraj","score":120,"game":"cricket","level":"national"}'

curl "http://localhost:3000/top?game=cricket&level=national"
```

## Project structure

```
leaderboard-system/
├── app.js            # Express server and Redis logic
├── index.html        # Frontend (HTML, CSS and JS in one file)
├── package.json
├── .env.example      # Template for environment variables
└── .gitignore
```

## Adding a new game or level

1. Add the value to the `GAMES` or `LEVELS` list at the top of `app.js`.
2. Add a matching `<option>` to the dropdown in `index.html`.

## Known limitations

- There is no login, so anyone who can open the app can add or remove scores. It is meant as a learning project, not for production use.
