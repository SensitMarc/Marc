# marc-ai

A small Cloudflare Worker that lets marcdupuis.ca use Cloudflare's small language model (Workers AI).
First feature: Maya's speech-bubble lines in Maya's Big Adventure (`GET|POST /barks`).

Visitors never send text, one model call makes a whole batch of lines, the batch is cached for a day, and every
line is validated. If the model is slow or fails, hand-written defaults are returned.

## Deploy

```
cd worker/marc-ai
npx wrangler login          # once
npx wrangler deploy
```

Workers AI has a free daily allowance of 10,000 neurons. A call costs roughly 5 neurons with the 1B model, and the Worker
makes only a handful of calls a day, so it stays far inside the free allowance.
After deploying, the Worker URL looks like `https://marc-ai.<your-subdomain>.workers.dev/barks`
(your other Workers live under `sensitlabs.workers.dev`).

Then set `BARKS_URL` at the top of the script in `maya/index.html` to that URL. Until it is set and deployed, the game
simply uses its built-in lines.

## Change the model

Set a `AI_MODEL` variable in the Worker settings (default `@cf/meta/llama-3.2-1b-instruct`, the cheapest Llama; `@cf/meta/llama-3.2-3b-instruct` is the next step up if lines read poorly).
