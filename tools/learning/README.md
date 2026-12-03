# Learning from reference MVs and tutorials

Tools for taking in a batch of study material (finished MVs, tutorials, articles) that a collector puts in
`C:\Users\user\Videos\MV制作\学習素材\<date_n>\` — one folder per item with `meta.md`, and where allowed
`video.mp4`, subtitles (`*.vtt`) and `video.info.json`. The batch has an `index.md`.
The prompt given to the collector is `muse_collect_prompt.md`.

Study material stays on the PC and in the private project folder. Do not commit videos, frames, subtitles or
notes copied from third-party pages here.

## Steps

1. Read `index.md` and each `meta.md`.
2. Finished MVs: `bash run_mv.sh <video.mp4> <outdir>` (needs `opencv-python-headless numpy pillow librosa`, ffmpeg).
   - `deep.py` — per frame: luma, saturation, hue, frame difference, camera motion (similarity transform from optical flow). Cuts and flashes.
   - `summarize.py` — beats (librosa), shot lengths in beats, share of cuts on the beat / half beat, cuts per 15 s,
     camera speed percentiles, luma/saturation per 10 s, and `shots_NN.jpg` (one thumbnail per shot).
   - Caveats: limited animation (drawings held for 4–6 frames) is counted as cuts; the tempo can be off by a factor of two.
   - MVs that only use slow cross-dissolves get almost no cuts detected; use a fixed-interval sheet (step 5, e.g. one frame every 5 s) to count the pictures instead.
3. Tutorials with subtitles: `python3 -I vtt2txt.py in.vtt out.txt` (deduplicates YouTube auto-captions into timed paragraphs);
   chapters and description: `python3 -I info2txt.py video.info.json`.
4. Tutorials without subtitles: runner job `{"type": "transcribe", "file": "<video.mp4>", "language": "en", "model": "large-v3"}`,
   then `python3 -I tr2txt.py transcript.json out.txt`. A 12-minute video takes about 2 minutes on the PC GPU.
   - Queue several jobs at once with names that sort shortest-first (`...-01-<id>`, `...-02-<id>`) so results arrive early.
   - A tutorial with no narration (music plus on-screen captions) transcribes as repeated filler phrases; read its on-screen captions from frame sheets instead.
   - Check the first lines of each transcript against the title in `meta.md`: a saved video can be a different video from the one described.
5. Frame sheets for any range: `python3 -I sheet.py <video> <outprefix> <every_n_frames> [cols] [thumb_w] [per_sheet] [start] [end]`.
6. Write what was learned as technique names, settings, where they work and how to rebuild them — then turn the
   reusable ones into AE parts and check them with a test render.
