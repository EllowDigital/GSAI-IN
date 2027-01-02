# Media sources

Everything the public site plays is stored in `public/assets/` and served by
the app itself, so it works in local development and on any static host.

| File in `public/assets/`                                                   | Made from                                      |
| -------------------------------------------------------------------------- | ---------------------------------------------- |
| `videos/academy-explainer.mp4` (+ `-poster.webp`)                          | `media-source/academy-explainer/render.py`     |
| `videos/your-first-class.mp4`                                              | `media-source/your-first-class/render.py`      |
| `videos/training-story-narrated.mp4`, `training-*.mp4`                     | AI-generated clips, stored as finished files   |
| `videos/boxing-loop.mp4`, `hero/*-kick-*.webp`, `hero/boxing-guard-*.webp` | AI-generated artwork, stored as finished files |

## Re-rendering the explainer

`academy-explainer/` holds the canvas animation (`index.html`, `main.js`),
its fonts, the crest and the timed narration.

```bash
pip install playwright && playwright install chromium   # once; ffmpeg also required
python3 media-source/academy-explainer/render.py
```

The script writes frames to a temporary folder and saves the finished video
straight to `public/assets/videos/academy-explainer.mp4`.

## Re-cutting "Your first class"

`your-first-class/` holds the four filmed clips, the filming prompts, the
caption font and the edit script. Captions, cuts and the closing card can be
changed in `render.py`; filming new clips needs an AI video tool.

```bash
pip install pillow   # once; ffmpeg also required
python3 media-source/your-first-class/render.py
```
