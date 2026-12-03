# Hoone bot

- `middleware.js` serves hoone.net from this domain (same-origin) and injects `bot/inject.js`.
- `bot/index.html` is the bot page: embedded player, probe, control test, what-the-bot-sees view.
- Open `/bot/` after deploying, load your map in the player, press "Run probe".

Everything outside `/bot/` is proxied to hoone.net, so there is deliberately no root index.html.
Keep this project private and do not submit bot runs to the real leaderboard.
