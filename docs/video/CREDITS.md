# CREDITS

Every sound and image in the demo video, its source and licence. Phase V6, 2026-12-03.

| Element | Source | Licence / terms |
|---|---|---|
| Footage | Our own screen captures of https://bathom-web.onrender.com, HashKey Chain Blockscout and Sepolia Blockscout (`video/capture/`) | Ours; explorer pages shown as captured, one third-party ad cell hidden (`docs/video/FOOTAGE.md`) |
| Designed scenes, logo reveal, cursor, captions | Claude Design on our Design System "Bathom Echogram" (`video/index.html`, `video/compositions/`) | Ours |
| Fonts | Martian Mono, Atkinson Hyperlegible Next (Google Fonts) | SIL Open Font License 1.1 |
| Voiceover | ElevenLabs TTS, premade voice "River" (`SAz9YHcvj6GT2YYXdXww`), model `eleven_multilingual_v2`, rendered 2026-12-03 by `video/audio/vo.mjs` | ElevenLabs terms: paid plans include a commercial licence; the Free plan is non-commercial and requires "elevenlabs.io" in the title of published content (https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform). See the plan note in ASSUMPTIONS "Video". |
| Music bed and SFX (pings, ticks, thud, descending tone, granular rise) | Synthesized from scratch by `video/audio/synth.py` (numpy/scipy, fixed seed; no samples, no models) | Ours |
| Mix | `video/audio/mix.py` (ffmpeg; VO ducking, two-pass loudnorm to -14 LUFS / -1.5 dBTP) | Ours |
| Render | HyperFrames CLI 0.10.10 (Apache-2.0), GSAP 3.15.0 | Renderer only |

No stock footage, stock music, AI-generated images or video, or catalog blocks are used.
