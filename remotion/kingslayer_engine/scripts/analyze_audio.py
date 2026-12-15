import json
import pathlib
import numpy as np
import librosa

wav_path = r"c:\Users\user\Videos\MV制作\脳内777\脳内777.wav"
out_path = pathlib.Path(r"c:\Users\user\Videos\MV制作\脳内777_ag\analysis_beats.json")

y, sr = librosa.load(wav_path, sr=44100, mono=True)
duration = float(len(y) / sr)

tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr, units="frames")
beat_times = librosa.frames_to_time(beat_frames, sr=sr).tolist()

hop = int(sr / 24)
rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0]
rms_times = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)

low_mask = rms < 0.025
breaks = []
in_b = False
start_t = 0.0
for t, is_low in zip(rms_times, low_mask):
    if is_low and not in_b:
        in_b = True
        start_t = float(t)
    elif not is_low and in_b:
        in_b = False
        if float(t) - start_t >= 0.08:
            breaks.append({
                "start": round(start_t, 3),
                "end": round(float(t), 3),
                "dur": round(float(t) - start_t, 3),
            })

onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
onset_norm = (onset_env / (np.max(onset_env) + 1e-8)).tolist()
rms_norm = (rms / (np.max(rms) + 1e-8)).tolist()

data = {
    "duration": round(duration, 4),
    "bpm": float(np.atleast_1d(tempo)[0]),
    "beat_count": len(beat_times),
    "beats": [round(t, 4) for t in beat_times],
    "breaks": breaks,
    "fps": 24,
    "rms_24fps": [round(float(v), 4) for v in rms_norm],
    "onset_24fps": [round(float(v), 4) for v in onset_norm],
}
out_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Duration: {duration:.2f}s, BPM: {data['bpm']:.2f}, Beats: {len(beat_times)}, Breaks: {len(breaks)}")
for b in breaks[:20]:
    print("  Break:", b)
