require("dotenv").config();

const path = require("path");
const express = require("express");
const { createClient } = require("redis");

const PORT = process.env.PORT || 3000;
const REDIS_URL = process.env.REDIS_URL;

if (!REDIS_URL) {
    console.error("Missing REDIS_URL. Copy .env.example to .env and fill it in.");
    process.exit(1);
}

// Only these values are accepted, so nobody can create random keys in Redis.
// Add a new game or level here AND in the dropdowns in index.html.
const GAMES = ["cricket", "football"];
const LEVELS = ["national", "state", "international"];
const MAX_USERNAME_LENGTH = 30;

const app = express();
const client = createClient({ url: REDIS_URL });

client.on("error", (err) => console.error("Redis error:", err.message));

app.use(express.json());

// Serve only the frontend page (not the whole project folder)
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// One Redis sorted set per game + level
const leaderboardKey = (game, level) => `leaderboard:${game}:${level}`;

const isValidBoard = (game, level) =>
    GAMES.includes(game) && LEVELS.includes(level);

const cleanUsername = (value) =>
    typeof value === "string" ? value.trim() : "";

// Catches errors from async routes so the server doesn't crash
const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// Add or update a player's score
app.post("/add", asyncHandler(async (req, res) => {
    const { score, game, level } = req.body;
    const username = cleanUsername(req.body.username);

    if (!username || score === undefined || score === null || !game || !level) {
        return res.status(400).json({ error: "Provide username, score, game, level" });
    }
    if (username.length > MAX_USERNAME_LENGTH) {
        return res.status(400).json({ error: `Username must be at most ${MAX_USERNAME_LENGTH} characters` });
    }
    if (!isValidBoard(game, level)) {
        return res.status(400).json({ error: "Unknown game or level" });
    }

    const numericScore = Number(score);
    if (String(score).trim() === "" || !Number.isFinite(numericScore)) {
        return res.status(400).json({ error: "Score must be a number" });
    }

    await client.zAdd(leaderboardKey(game, level), [
        { score: numericScore, value: username }
    ]);

    res.json({ message: "Score added" });
}));

// Get top players (default top 5, max 50)
app.get("/top", asyncHandler(async (req, res) => {
    const { game, level } = req.query;

    if (!isValidBoard(game, level)) {
        return res.json([]);
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 50);

    const data = await client.zRangeWithScores(
        leaderboardKey(game, level),
        0,
        limit - 1,
        { REV: true }
    );

    res.json(data);
}));

// Remove a player
app.delete("/delete", asyncHandler(async (req, res) => {
    const { game, level } = req.query;
    const username = cleanUsername(req.query.username);

    if (!username || !game || !level) {
        return res.status(400).json({ error: "Provide username, game, level" });
    }
    if (!isValidBoard(game, level)) {
        return res.status(400).json({ error: "Unknown game or level" });
    }

    await client.zRem(leaderboardKey(game, level), username);

    res.json({ message: "User removed" });
}));

// Fallback error handler
app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
});

async function start() {
    await client.connect();
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

start().catch((err) => {
    console.error("Failed to start:", err.message);
    process.exit(1);
});
