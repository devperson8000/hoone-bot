# Hoone bot (v3)

- `middleware.js` serves hoone.net from this domain (same-origin) and injects `bot/inject.js`.
- `bot/index.html` is the bot page: embedded player, PPO-trained convolutional network, what-the-bot-sees view.
- Open `/bot/` after deploying, load your map in the player, press Play once, then "Start learning".

v3 changes: 3 stacked RGB frames at 96x60 / 128x80 / 192x120 (was one 12x8 greyscale frame), bot decides up to 60 times a second
(was 20), ~2M+ weights (was ~1.9k), PPO reinforcement learning with an explicit good/bad reward, water avoidance, and
finish-first-then-faster training. Brains are stored in the browser's IndexedDB. TensorFlow.js is loaded from jsDelivr.

Everything outside `/bot/` is proxied to hoone.net, so there is deliberately no root index.html.
Keep this project private and do not submit bot runs to the real leaderboard.
