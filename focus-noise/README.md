# focus-noise · 专注噪音 / Focus Noise

Ambient noise mixer (café / rain / white / brown) built from `templates/tool-site-base`
(Astro SSG → Cloudflare Pages). Locales: `zh` (default, `/`) and `en` (`/en/`).

## Audio source

No audio files are shipped. Every channel is **synthesized in the browser** with the
Web Audio API (`src/lib/audio/engine.ts`): noise buffers are shaped with filters,
envelopes and random events in an `OfflineAudioContext`, crossfaded into seamless
loops, then played through per-channel gain nodes. No licensed samples, no network
requests. The UI labels each channel as "Synthesized / 实时合成".

## Privacy

No analytics configured (`umamiWebsiteId` empty), no uploads. Mix settings live in
`localStorage` (`focus-noise-mix`).

```bash
pnpm install
pnpm build
```
