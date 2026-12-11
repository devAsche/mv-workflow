# 実写の歌ってみたshortに作字の文字PVを付ける仕組み — 引き継ぎ（2026-12-12、Claude → Gemini）

このファイルは公開リポジトリにあるので、歌詞・訳・曲ごとの演出は書いていない。曲ごとの資料（STAYの歌詞シート・時刻・演出スクリプト・下見動画）は凌さんのPCの
`C:\Users\user\Videos\MV制作\shorts\stay\引き継ぎ_gemini\` にある（README_引き継ぎ.md から読む）。

## 1. 何を作っているか

- 凌さんの実写の歌ってみたshort（縦 1080×1920・30fps、固定カメラの後ろ姿）に、文字PV（歌詞のモーショングラフィックス）を重ねる。
- 凌さんの要望（2026-12-11）: 撮ったらすぐ作れること、いろいろなジャンルに対応、**歌詞と文字のタイミングがぴったり**。
- 凌さんの指摘（2026-12-12 01:23）: 「素の文字を表示させただけ、カリグラフィでもモーショングラフィックスでもない、MVを作った時の知識をフルに」→ JIZURA（MVJZ）おまかせの字幕型は不可。語ごとの作字と動きを作る。
- 凌さんの指摘（2026-12-12 02:06、下見v1に対して）: 「背景が暗くなったり明るくなったりするのは変、どっちかでいい」→ v2で文字の下の暗さを全編一定にした。

## 2. 決まりごと（全曲共通、凌さんの過去の指摘から）

- 字は声の **0.06秒前**に読める状態にする（入りの動きはその前に終える）。遅れる字は0にする。
- 画面（行）の切り替えは、前の行の歌い終わり0.1秒後〜次の歌い出しの0.34秒前。字は切り替えの後にだけ入れる。切り替え直前に歌われる語は次の画面に少し残す（moji の tail）。
- 文字が縮んだり膨らんだりする動き（拡大で入る・呼吸・ズーム）はしない。動きは位置・回転・ぼかし・透明度・描き順・切れ目で作る。
- 背景（実写）の **色・彩度は変えない**。読ませるのは文字の下だけ暗くする（透明度の黒）。
- 飾りは語の意味に合うものだけ。数字・No. の飾りはしない。意味のない線・集中線・覆いは不可。
- 大きさは本文（小）と強調語（大）の2段。書体は役割ごとに2〜3まで。
- 本物の歌詞・訳・生成物は公開リポジトリにもチャットにも入れない。
- PC: やり方に選択肢があるときは凌さんに先に聞く。削除・移動は手順を書いて凌さんに渡す。`C:\AI model\autopilot\keys.env` は読まない。ランナーを変えるときは先に説明する。凌さんの配信中はPCに重い作業を流さない。

## 3. 流れと道具（このリポジトリ、ブランチ `claude/project-thread-aw5k3i`）

| 段階 | 道具 | どこで |
|---|---|---|
| 歌詞シート | `tools/short/lyrics.py`（`> 訳`、`@秒` の目印、`!` 強調、`{表示|読み}`） | どこでも |
| 文字ごとの時刻 | `tools/short/align.py`（日本語 reazon wav2vec2 と英語 wav2vec2-large-960h-lv60-self の2つのCTCを1回のViterbiで）→ `timing_chars.json` | PC（ジョブ `short_prep`） |
| 人物の形 | `pc/autopilot/mv/short_person.py`（RT-DETR v2 で人を見つけ SAM 2.1 large で追う）→ `matte.mp4`（灰色の人物マスク） | PC（ジョブ `short_prep`、50秒で約7分） |
| 作字と動き | `tools/short/moji.py`（フォントの輪郭→シェイプ、語ごとの加工 echo/outline/outfill/slices/shards/heavy/dashed/drain/spread は曲の演出スクリプト側、影、behind） | どこでも（Python、fontTools・shapely） |
| 下見 | `tools/short/kin_render.py`（build_kinetic の表を skia で描く。3D・text・write 以外） | どこでも（skia-python） |
| AE 組み立て | `pc/autopilot/mv/ae/build_kinetic.jsx`（params.layers の表をそのまま作る。2026-12-12 に image.start と hidden を追加） | PC（ジョブ `ae_script` → `ae_render`） |
| 時刻の点検 | `tools/short/check.py`、`tools/short/preview.py` は JIZURA 字幕型用（作字型では演出スクリプトの tail と LEAD で守る） | どこでも |

旧方式（JIZURA/MVJZ の字幕型、`tools/short/plan.py` → `build_jz.jsx`）も残っているが、凌さんの評価は「素の文字表示」なので作字型（moji）を主にする。

### moji.py の考え方
- 文字はすべてシェイプ（AEのテキストレイヤーは使わない）。クラウドで測った大きさがAEでも同じ、PCにフォントを入れなくてよい、輪郭を切る・割る・線だけにする作字ができる。
- レイヤーは3つの帯: under（影）→ behind（人の後ろに回る語）→ 人物（実写を matte で切り抜いたもの）→ front。
- behind は、その語の墨（字の面積）のうち人に隠れる割合が 5〜33% のときだけ。超えたら自動で front に出す（字が頭に隠れて読めない問題、AE試作1）。
- 字の入り: `rise`（下から＋ぼかし）、`slide`、`sink`（上からゆっくり＝重い語）。出: `add_exit`（少し上がって消える）。
- 書体（下見v1・v2、すべて OFL、google/fonts の ofl/ から sparse checkout）: Bodoni Moda Italic（opsz 96, wght 500）＝強調語、Inter（opsz 14, wght 560）大文字＝小さい語、Shippori Mincho SemiBold＝和訳。

### 下見の描き方（PCでもVMでも）
```
pip install fonttools shapely skia-python numpy pillow
git clone https://github.com/google/fonts --depth 1 --filter=blob:none --sparse && cd fonts && git sparse-checkout set ofl/bodonimoda ofl/inter ofl/shipporimincho
MVW_REPO=<このリポジトリ> GF_OFL=<fonts/ofl> STAY_DIR=<曲の作業フォルダ> python stay_moji.py      # -> moji/job_stay_moji.json
python tools/short/kin_render.py job.json out.mp4 --scale 0.5 --audio <short.mp4> \
   --map "C:\...\footage.mp4=<手元の実写>" --map "C:\...\matte.mp4=<手元のmatte>"   [--stills 3,35.6]
```
540×960 で 50秒が約4分（4コアCPU）。

## 4. PCのランナー（`C:\AI model\autopilot\`）
- 凌さんがデスクトップのアイコンで起動（自動起動なし）。`inbox\` にジョブJSONを置くと **ファイルの更新時刻順** に処理し、結果は `outbox\<id>.result.json` と `outbox\files\<id>\`。
- `mv_jobs.py` などを変えたら先に `restart` ジョブ（モジュールは起動時に読み込まれる）。
- AE は `ae_script`（build_*.jsx を params 付きで実行、stillMode "queue" で保存まで）と `ae_render`（aerender で .aep の書き出し）を一組で送る。
- jsx は BOM 付き UTF-8 で `C:\AI model\autopilot\mv\ae\` に置く。

## 5. 未検証・残り
- build_kinetic.jsx で作字の表を組むのは STAY v2 が初めて（AEでの書き出しは未実行）。Gaussian Blur の値は下見（sigma = 値×0.5）とAEで見え方が少し違うはず。人物の matte には MVJZ と同じく Simple Choker 1.5・Gaussian Blur 3 を足すとよい（v2の表には未設定）。
- AE 2025 の setTrackMatte で、matte 元のレイヤーを enabled=false にしても matte として効くか（MVJZ では動いた）。
- 凌さんの感想待ち: 下見 v2（暗さ一定）。
