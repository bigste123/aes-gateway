# TFMS Sports TV relay

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/MCFCMARK/tfms-sports-tv)

## Set up the public repository

1. Deploy the separate owner gateway ZIP to a Cloudflare Pages Direct Upload project. Open its `/playlist.m3u` to verify the gateway is running.
2. Set `GATEWAY_ORIGIN` in `wrangler.jsonc` to the gateway's HTTPS origin, for example `https://my-gateway.pages.dev`. Use the origin alone.
3. Upload the four files in this relay ZIP to the root of your public GitHub repository. Use a fresh repository if the earlier version of the template was committed publicly, since its stream URLs would still be visible in that repository's history.
4. If you use a repo other than `MCFCMARK/tfms-sports-tv`, update the README button URL before sharing it.

Keep the owner gateway ZIP private. This repo contains only the relay code and the public gateway address. The gateway handles all requests to the original source and can update its channel list independently of the relays. The gateway endpoint is publicly callable.

## Install a relay

Click **Deploy to Cloudflare**, authorize your GitHub account if prompted, and confirm. The preset gateway address is the only input the relay needs. Open the Worker homepage to download the playlist or add `https://<your-worker-host>/playlist.m3u` to Stream Panel Playlist Sync.
