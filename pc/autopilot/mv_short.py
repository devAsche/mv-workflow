# Live-action short (歌ってみた short with a lyric motion overlay) job types for the autopilot runner
# (loaded by mv_jobs.register). Added 2026-12-11.
#
#   short_prep  one footage file (+ optional dry vocal stem and the lyric sheet) -> everything the cloud needs to plan
#               the lyric overlay, in the job's output folder:
#                 audio.wav          the footage's sound, 48 kHz stereo (or the given mix)
#                 proxy.mp4          540x960 copy with sound (planning, previews)
#                 timing.json, vocals.wav, no_vocals.wav   mv\analyze.py: Demucs vocal, beats, sections
#                                    (with "vocal": the stem is used as the vocal, no separation)
#                 emissions_ja.npz / emissions_en.npz      mv\ctc_emissions.py with each CTC model on the vocal
#                 matte.mp4, matte_small.mp4, person.json  mv\short_person.py (RT-DETR v2 + SAM 2.1): who is where,
#                                    frame by frame, and a grey matte for putting the lyric behind the singer
#               Steps can be left out with "skip": ["person", "en", ...].
# Only the models in mv_jobs.ALIGN_MODELS and PERSON_MODELS below are downloaded (once, into work\mv\models\hf).
import json, os, shutil, subprocess

R = None
MJ = None

PERSON_MODELS = {
    "facebook/sam2.1-hiera-large",      # Apache-2.0, SAM 2.1 video segmentation (transformers Sam2VideoModel)
    "PekingU/rtdetr_v2_r50vd",          # Apache-2.0, RT-DETR v2 COCO detector (finds the people to follow)
}
LANG_MODELS = {"ja": "reazon-research/japanese-wav2vec2-large-rs35kh", "en": "facebook/wav2vec2-large-960h-lv60-self"}


def register(runner):
    global R, MJ
    R = runner
    import mv_jobs
    MJ = mv_jobs
    return {"short_prep": h_short_prep}


def _ffmpeg(name):
    exe = R.CFG.get(name) or shutil.which(name) or name
    return exe


def h_short_prep(ctx, j):
    """{"footage": path (mp4/mov), "vocal": optional dry vocal stem (wav), "mix": optional final mix (wav) to use instead
        of the footage's sound, "lyrics": optional lyric sheet (txt, for Whisper's hints), "language": "ja"|"en",
        "langs": ["ja", "en"] (CTC models to run), "skip": [...], "person": {...short_person.py options}}"""
    py = MJ._venv_python()
    if not os.path.exists(py):
        raise RuntimeError("venv-mv is missing: run an mv_setup job first")
    footage = R.safe_path(j["footage"], must_exist=True)
    skip = set(j.get("skip", []))
    ff, fp = _ffmpeg("ffmpeg"), _ffmpeg("ffprobe")
    mv = os.path.join(R.ROOT, "mv")
    cache = os.path.join(R.ROOT, "work", "mv", "models", "hf")
    os.makedirs(cache, exist_ok=True)
    res = {"steps": []}

    # 1. sound and proxy
    audio = ctx.out("audio.wav")
    src = R.safe_path(j["mix"], must_exist=True) if j.get("mix") else footage
    ctx.run([ff, "-v", "error", "-y", "-i", src, "-vn", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", audio], timeout=600)
    ctx.add(audio)
    if "proxy" not in skip:
        proxy = ctx.out("proxy.mp4")
        ctx.run([ff, "-v", "error", "-y", "-i", footage, "-i", audio, "-map", "0:v:0", "-map", "1:a:0", "-vf",
                 "scale=540:960:force_original_aspect_ratio=decrease,pad=540:960:(ow-iw)/2:(oh-ih)/2", "-c:v", "libx264",
                 "-crf", "24", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", proxy], timeout=1200)
        ctx.add(proxy)
    out = subprocess.check_output([fp, "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate:format=duration",
                                   "-of", "json", footage])
    res["footage"] = json.loads(out)
    res["steps"].append("audio")

    # 2. vocal, beats, sections (Demucs unless a dry vocal is given)
    MJ._free_comfy_vram(ctx)
    if "analyze" not in skip:
        cmd = [py, os.path.join(mv, "analyze.py"), "--audio", audio, "--outdir", ctx.dir,
               "--language", j.get("language", "ja"), "--model", j.get("whisper_model", "medium"), "--device", j.get("device", "auto")]
        if j.get("lyrics"):
            cmd += ["--lyrics", R.safe_path(j["lyrics"], must_exist=True)]
        if j.get("vocal"):
            cmd += ["--skip-separation"]
        ctx.run(cmd, cwd=mv, timeout=j.get("timeout", 3600))
        for name in ("timing.json", "vocals.wav", "no_vocals.wav", "analysis_preview.png"):
            if os.path.exists(ctx.out(name)):
                ctx.add(ctx.out(name))
        res["steps"].append("analyze")
    vocals = ctx.out("vocals.wav")
    if j.get("vocal"):
        stem = R.safe_path(j["vocal"], must_exist=True)
        ctx.run([ff, "-v", "error", "-y", "-i", stem, "-ac", "1", "-ar", "44100", "-c:a", "pcm_s16le", vocals], timeout=600)
        ctx.add(vocals)
    if not os.path.exists(vocals):
        raise RuntimeError("no vocal: give \"vocal\" or let the analyze step separate it")

    # 3. CTC emissions, one pass per language model
    for lang in j.get("langs", ["ja", "en"]):
        if lang in skip:
            continue
        model = LANG_MODELS[lang]
        if model not in MJ.ALIGN_MODELS:
            raise ValueError(f"model not allowed: {model}")
        sub = ctx.out("ctc_" + lang)
        ctx.run([py, os.path.join(mv, "ctc_emissions.py"), "--audio", vocals, "--outdir", sub, "--model", model,
                 "--cache", cache, "--device", j.get("device", "auto")], cwd=mv, timeout=3600)
        for a, b in (("emissions.npz", f"emissions_{lang}.npz"), ("emissions_info.json", f"emissions_{lang}_info.json")):
            shutil.copyfile(os.path.join(sub, a), ctx.out(b))
            ctx.add(ctx.out(b))
        res["steps"].append("ctc_" + lang)

    # 4. who is where (and the matte)
    if "person" not in skip:
        po = dict(j.get("person") or {})
        for k in ("sam", "detector"):
            if po.get(k) and po[k] not in PERSON_MODELS:
                raise ValueError(f"model not allowed: {po[k]}")
        cmd = [py, os.path.join(mv, "short_person.py"), "--video", footage, "--outdir", ctx.dir, "--cache", cache,
               "--ffmpeg", ff, "--ffprobe", fp, "--device", j.get("device", "auto")]
        for k, flag in (("sam", "--sam"), ("detector", "--detector"), ("work_width", "--work-width"), ("chunk", "--chunk"),
                        ("min_score", "--min-score"), ("max_people", "--max-people")):
            if po.get(k) is not None:
                cmd += [flag, str(po[k])]
        ctx.run(cmd, cwd=mv, timeout=j.get("person_timeout", 3600))
        for name in ("matte.mp4", "matte_small.mp4", "person.json"):
            if os.path.exists(ctx.out(name)):
                ctx.add(ctx.out(name))
        res["steps"].append("person")
    return res
