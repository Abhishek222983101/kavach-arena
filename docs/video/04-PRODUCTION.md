# Production plan

## Pipeline
```
02-SCRIPT.md ──► voice (ElevenLabs, one take per line, best of 2) ──► Whisper word timings
                                                                     │
live site ──► Playwright clips at 2× (one per UI beat, fake cursor) ─┤
                                                                     ▼
                 Remotion (1920×1080, 30 fps): scenes driven by word timings, spine + counter + captions
                                                                     │
music bed + SFX (synthesised, no licences) ──► duck under voice ──► mix -14 LUFS, peaks ≤ -1.5 dB
                                                                     ▼
                      render ──► QA (length ≤ 3:00, loudness, black/freeze detect, frame check) ──► MP4
```

## Folder (`~/kavach-video/`, outside the repo; the final MP4 and these docs go in the repo)
```
script.json        lines: {id, scene, text (voice), caption (screen spelling)}
voice/             L01.mp3 … (takes), vo.wav (assembled), words.json (Whisper)
clips/             s01-arena.mp4, s04-take-k2.mp4, … (Playwright, 2880×1620)
src/               Remotion: theme.ts (site tokens), parts.tsx (Spine, Counter, Captions, Stamp, TxChip, Browser),
                   scenes/S01…S12.tsx, Main.tsx
public/            fonts (Allo, Instrument Serif, IBM Plex Mono), mix.wav, clips
tools/             tts.mjs, record.mjs, asr.py, mix.py
out/kavach.mp4
```
Reuses the tools in `~/niryatiq-video/` (Remotion 4 setup, Whisper timing, mix and QA scripts).

## Design tokens (from the site)
| Token | Value | Use |
|---|---|---|
| Background | `oklch(0.972 0.004 165)` vault-steel light | MG cards |
| Ink | `oklch(0.22 0.01 250)` | text |
| Brand | `oklch(0.47 0.1 160)` vault green | lit spine layers, ticks |
| Stamp | `oklch(0.5 0.15 25)` oxblood | REFUSED stamp, ✗ |
| Fonts | Instrument Serif (display), Allo (body), IBM Plex Mono (codes) | same as site |

## Voice
- **Provider:** ElevenLabs (free tier, 10,000 characters; script is ~2,400 characters, so up to about 3 full takes). Fish is the fallback (the API key returned "payment required" for the voices used before; one free voice worked).
- **Voice:** chosen from the 5 test files in `~/kavach-video/voice-tests/` (listen and pick).
- **Free-tier note:** ElevenLabs' free plan asks for attribution; the end card credits "Voice: ElevenLabs".
- Settings: stability about 0.45, similarity 0.8, style 0.2, speaker boost on. Generate each line with the previous line as context so the delivery flows.

## Sound
- Music: one synthesised ambient bed (pads + soft pulse at 96 BPM), no copyright risk; about 20 dB under the voice, rising in gaps.
- SFX: stamp thud, click, tick, swell, all synthesised. Max one effect per beat.
- Master: -14 LUFS integrated, -1.5 dB true peak.

## QA checklist
- [ ] Length ≤ 3:00 (target 2:52–2:58)
- [ ] Every number and hash matches the repo (02-SCRIPT fact check)
- [ ] Whisper transcript of the final mix matches the script (no skipped or garbled words)
- [ ] No black or frozen frames over 1 s (except the end-card hold)
- [ ] Captions never cover the thing being pointed at
- [ ] Watched once, start to finish, at full size and on a phone

## Timeline (IST, 3 Dec)
| By | Step |
|---|---|
| now | docs + storyboard approved, voice picked |
| +40 min | voice generated, clips recorded |
| +80 min | first full cut |
| +100 min | fixes, final render, upload (you), project page link |
| 05:29 | hard deadline (23:59 UTC) |
