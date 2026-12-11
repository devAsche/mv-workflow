# 実写の歌ってみた short に文字PVを重ねる（tools/short）

縦 1080×1920 の実写（歌っている人を撮った映像）に、声と1文字・1語単位でそろった歌詞のモーションを重ねて short を作る道具一式。
組み立ては After Effects＋JIZURA（MVJZ、`pc/autopilot/mv/ae/jz/`）。歌詞・曲・映像はこの公開リポジトリに入れない。

## 流れ

| 段 | どこで | 道具 | できるもの |
|---|---|---|---|
| 1. 素材を置く | PC | — | `C:\Users\user\Videos\MV制作\shorts\<曲>\` に映像（mp4/mov）、あればボーカル単体（wav）と完成ミックス（wav） |
| 2. 歌詞シート | どこでも | 下の書式 | `lyrics.txt`（歌う通りに。和訳は `>` 行） |
| 3. 下ごしらえ | PC ランナー | `short_prep` ジョブ（`pc/autopilot/mv_short.py`） | audio.wav、proxy.mp4（540×960）、timing.json（拍・区間）、vocals.wav、emissions_ja/en.npz、matte.mp4・matte_small.mp4・person.json（人の形） |
| 4. 時刻合わせ | クラウド | `align.py` | timing_chars.json（1字ごとの時刻、怪しい行の一覧） |
| 5. 人と顔の位置 | クラウド | `scene.py --mask matte_small.mp4` | scene.json（4コマ/秒の人・頭の範囲、1秒ごとの集計） |
| 6. カット表 | クラウド | `plan.py short.json` | spec.json（MVJZ の入力）、`--zones-sheet` で置き場所の一覧画像 |
| 7. 時刻の確認 | クラウド | `preview.py` | preview.mp4（proxy の上に、AE と同じ規則で字が出る軽い動画） |
| 8. 組み立て・書き出し | PC ランナー | `ae_script`（build_jz.jsx、spec_file）＋`ae_render` | AE の project と mp4（外側のコンプ `SHORT <曲名>`） |

ボーカル単体があれば必ず渡す（分離の誤差がなくなり、時刻合わせが一番正確になる）。

## 1. 歌詞シート（lyrics.py）

```
# コメント
[Verse]
英語の行
> その行の和訳（小さい字で下に出る）
[Chorus]                 サビ・chorus・hook・refrain の区間は強調（大きい置き場所・強調レイアウト・体の後ろ）
!強調したい1行            行頭 ! でその行だけ強調
{表示|読み} のように書くと、表示はそのまま、時刻合わせは読みで行う（伏せ字・数字・当て字・英語の日本語読み）
（空行）                  まとまりの区切り
```

- 日本語は fugashi＋unidic-lite で読み（カタカナ）を作り、1字ずつ合わせる。英語は単語の文字で合わせる。
- 数字は前後の文字の言語で読む（`24` は英語の行なら TWENTY FOUR、日本語の行ならニジュウヨン）。助数詞（3人、365日など）は読みが外れるので `{3人|サンニン}` と書く。
- シートには歌っている言葉だけを書く（掛け声やコーラスを入れると前後がずれる）。
- 母音だけのフェイク（Oh, ooh-woah など）やハミングは音声認識のモデルが位置を取れない（STAYの試験で1語ずれた）。
  語の前に `@22.5` や `@1:02.5` と歌い出しの時刻を書くと、その字は ±0.12 秒の中に置かれる（例 `@22.5 Oh, @23.6 ooh-@24.4 woah`）。
  align.py の最後の一覧で conf が低い行（WEAK）がこの候補。

## 3. 下ごしらえジョブ

```json
{"type": "short_prep", "footage": "C:\\Users\\user\\Videos\\MV制作\\shorts\\<曲>\\footage.mp4",
 "vocal": "C:\\...\\vocal.wav", "mix": "C:\\...\\mix.wav", "lyrics": "C:\\...\\lyrics.txt",
 "language": "ja", "langs": ["ja", "en"], "skip": []}
```

- 使うモデル（初回だけ `work\mv\models\hf` に入る、すべて Apache-2.0）: 日本語 reazon-research/japanese-wav2vec2-large-rs35kh、英語 facebook/wav2vec2-large-960h-lv60-self、人の検出 PekingU/rtdetr_v2_r50vd、人の形 facebook/sam2.1-hiera-large。
- `skip` に `"person"`、`"en"`、`"analyze"`、`"proxy"` を入れるとその段を飛ばす（日本語だけの曲は `"en"` を飛ばしてよい）。
- 人の形は 4 秒ごとに RT-DETR で人を探し、SAM 2.1 でその区間を追う（`pc/autopilot/mv/short_person.py`）。

## 4〜7. クラウド側

```
python tools/short/align.py --sheet lyrics.txt --vocals vocals.wav --timing timing.json \
    --emissions-ja emissions_ja.npz --emissions-en emissions_en.npz --out timing_chars.json --plots plots/
python tools/short/scene.py proxy.mp4 --mask matte_small.mp4 -o scene.json --sheet scene.jpg
python tools/short/plan.py short.json -o spec.json --report --zones-sheet zones.jpg
python tools/short/preview.py spec.json proxy.mp4 -o preview.mp4 --zones --clock --marks
```

- align.py の最後に出る一覧の conf が低い行（report.weak）から聞く。`--plots` の画像は行ごとの声の濃淡と字の位置。
- short.json の項目は plan.py の先頭の説明にある。曲ごとに変えるのは主に `preset`（ジャンルの型）、`behind`（体の後ろに回す行）、`outro`、`override`（カット番号ごとの手直し）。
- preview.py は字の見た目を確かめるものではない（字体・動きは AE 側）。白い字が声に合って出るか、置き場所が顔と Shorts のボタンを避けているかを見る。`--marks` で黄色の字は、切り替えに近すぎて「読める時間を残す」決まりで声より前に出した字。

## ジャンルの型（presets.json）

ballad（バラード）、jpop、rock、edm、hiphop、rnb（英語＋和訳）、acoustic、dark（暗い曲）、vocaloid（ボカロ）。
それぞれに書体・白系の配色・使う部品（JIZURA の layout/enter/exit/cam/decor/fx）・字の出し方（日本語は1字ずつ、英語は1語ずつなど）・
1画面の字数・強調行のレイアウトがある。画面全体を覆う効果（白・黒フラッシュ、ストロボ、扉、ワイプ）は実写を隠すので入れていない。
静かな型（ballad・rnb・acoustic・dark）は効果を色ずれ・光の筋・小さなズーム・揺れに絞っている。

## 決まりごと（mv-rules-general から）

- 字は声の 0.06 秒前に読める。画面の切り替えは前の行の歌い終わりの 0.1 秒後、遅くとも次の歌い出しの 0.34 秒前。
- 歌詞の後ろは文字の形にだけ薄く暗くする（cloud）。実写全体を暗くしたり色を変えたりしない。
- 置き場所は Shorts の安全域（上 220・下 420・左 100・右下 200 px、目安）の中で、顔（頭）を避け、体もなるべく避ける。
- 数字の飾り、意味のない線・枠は使わない。
