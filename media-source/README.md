# Media sources

Everything the public site plays is stored in `public/assets/` and served by
the app itself, so it works in local development and on any static host.

| File in `public/assets/`                                                   | Made from                                         |
| -------------------------------------------------------------------------- | ------------------------------------------------- |
| `videos/academy-explainer.mp4` (+ `-poster.webp`)                          | `media-source/academy-explainer/render.py`        |
| `videos/your-first-class.mp4`                                              | `media-source/your-first-class/render.py`         |
| `videos/best-start-for-beginners.mp4`                                      | `media-source/best-start-for-beginners/render.py` |
| `videos/when-children-can-start.mp4`                                       | `media-source/when-children-can-start/render.py`  |
| `videos/how-to-enrol.mp4`                                                  | `media-source/how-to-enrol/render.py`             |
| `videos/training-story-narrated.mp4`, `training-*.mp4`                     | AI-generated clips, stored as finished files      |
| `videos/boxing-loop.mp4`, `hero/*-kick-*.webp`, `hero/boxing-guard-*.webp` | AI-generated artwork, stored as finished files    |

## Re-rendering the explainer

`academy-explainer/` holds the canvas animation (`index.html`, `main.js`),
its fonts, the crest and the timed narration.

```bash
pip install playwright && playwright install chromium   # once; ffmpeg also required
python3 media-source/academy-explainer/render.py
```

The script writes frames to a temporary folder and saves the finished video
straight to `public/assets/videos/academy-explainer.mp4`.

## Re-cutting the presenter videos

Each presenter folder holds its four filmed clips, the filming prompts and a
`render.py` with the caption wording, cut points and closing-card title. The
shared editing code and caption font sit beside them in `presenter_video.py`
and `Outfit.ttf`. `presenter.png` is the reference picture of the presenter, and
`when-children-can-start/images/` holds its storyboard and scene stills. Filming new clips needs an AI video tool.

```bash
pip install pillow   # once; ffmpeg also required
python3 media-source/your-first-class/render.py
python3 media-source/best-start-for-beginners/render.py
python3 media-source/when-children-can-start/render.py
python3 media-source/how-to-enrol/render.py
```

In `how-to-enrol/`, scenes 2 and 3 are the real admission form with a
voice-over (`voice-2.flac`, `voice-3.flac`, AI-generated and matched to the
presenter). If the form changes, film them again while the app is running,
then run `render.py`. Nothing is submitted.

```bash
python3 media-source/how-to-enrol/form_scenes.py http://localhost:8080
```
