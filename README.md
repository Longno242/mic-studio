# Mic Studio

Desktop mic processor for Windows. Pick your mic and headphones, run your voice through effects, hear yourself live, and route the processed audio to Discord, OBS, or games via a virtual cable.

Built with Electron, React, and the Web Audio API.

![Mic Studio](https://img.shields.io/badge/platform-Windows-0078D4?style=flat-square)
![Node](https://img.shields.io/badge/node-%3E%3D18-339933?style=flat-square&logo=node.js&logoColor=white)

---

## What it does

- **Device setup** — choose mic and headphones on launch
- **Live monitor** — hear your processed voice (Space to toggle)
- **Noise suppression** — real-time background noise reduction
- **Dynamics** — compressor, gate, de-esser, limiter
- **EQ & tone** — 3-band EQ, presence, warmth/saturation
- **Auto-tune** — pitch correction, auto or manual note
- **Presets** — Normal, Broadcast, Studio, Podcast, Gaming, Streamer, Funny, Deep, Robot, Whisper, Nightcore
- **Virtual mic** — output to VB-Audio Cable so other apps use your processed voice

---

## Requirements

- Windows 10/11
- [Node.js](https://nodejs.org/) 18+
- Microphone + headphones
- For virtual mic in other apps: [VB-Audio Virtual Cable](https://vb-audio.com/Cable/) (free)

---

## Install & run

```bash
git clone https://github.com/Longno242/mic-studio.git
cd mic-studio
npm install
npm run electron:dev
```

Production build:

```bash
npm run build
npm start
```

---

## Virtual mic setup

Mic Studio processes audio inside the app. To use that voice in Discord, OBS, Zoom, etc.:

1. Install **VB-Audio Virtual Cable**
2. Open Mic Studio → **Virtual Mic** tab
3. Enable it and select **CABLE Input**
4. In your other app, set the microphone to **CABLE Output**

Keep Mic Studio running while you use the virtual mic.

---

## Controls

| Action | Control |
|--------|---------|
| Toggle monitor | **Space** or sidebar button |
| Change devices | Gear icon in title bar |
| Switch preset | Voice Processing → preset grid |
| Manual tweaks | Sliders under each effect section |

---

## Project structure

```
mic-studio/
├── electron/          # Main process
├── public/            # Audio worklets (noise suppressor, auto-tune)
├── src/
│   ├── audio/         # AudioEngine
│   ├── components/    # UI
│   ├── presets.ts     # Voice presets
│   └── types.ts
└── scripts/           # Electron binary setup (postinstall)
```

---

## Stack

Electron · React · TypeScript · Vite · Tailwind CSS · Web Audio API · AudioWorklet

---

## License

MIT
