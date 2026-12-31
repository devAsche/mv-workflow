# MiniMax H3 動画: 1枚の絵から動かす（実測 2026-12-31、RTX 5060 Ti 16GB）

最初のコマの絵（H3 Image で描く）から 1344×768・24fps の動画を作る。ランナーの `comfy_graph` ジョブで流す。

| グラフ | 使いどころ | 時間（141コマ） |
| --- | --- | --- |
| `pc/comfy_graphs/h3_i2v_full_v1.json` | 速いカメラ・写実。turbo なし、`steps` 18〜22、`res_multistep`＋`simple` | 約17分（22ステップ、1ステップ約42秒） |
| `pc/comfy_graphs/h3_i2v_turbo_v1.json` | 絵柄のある絵の小さな動き、早回しの人の流れ。8ステップの LoRA | 約7分（124コマは約6分20秒） |
| `pc/comfy_graphs/h3_i2v_sing_v1.json` | 歌唱。実際のボーカルを `MiniMaxH3AddGuide` の audio に入れ、口を声に合わせる | 90コマ 約4分20秒、107コマ 約5分10秒 |

## 入れる値

- ノード6 `image`: 最初のコマ。**縦横比を保たずに引き伸ばされる**ので、先に 1344×768 に切っておく。
- ノード8 `prompt`・`length`（17n+5。124＝約5秒、141＝約6秒）。ノード9 `steps`、ノード11 `noise_seed`。
- ノード17 は連番 PNG（あとで速さを変えるので、mp4 より連番を使う）。

## 指示文の型（公式ガイドの I2VA）

```text
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] <画風> <最初のコマの確認> <カメラ: 種類＋with large/small amplitude＋at fast/slow speed> <起きることを順番に>

overall_soundscape: ...

non_diegetic_music: N/A
```

否定文は効かない（cfg 1）。見せたい物だけを書く。

## 一人称の高速飛行

- 最初のコマの絵に、端の動きのぶれと消失点の鮮明さを描き込ませておくと、動画もその速度感を引き継ぐ。
- 「The speed never drops.」のように、最後まで速いことを書く。止まる・漂うを防げた。
- 遅い所は、連番を光の流れ（optical flow）で補間しながら早回しにし、1コマの中で 3〜6 回混ぜて動きのぶれを足すと、曲の当たりに合わせられる。

## 昼と夜の対

同じ場所の夜と朝を作るときは、夜の最初のコマを参照画像にして「Exactly the same place, the same camera position and the same perspective as in <Picture 1>, but at daybreak」と H3 Image で描き直し、同じ動きの指示文で動画にする。街の形とカメラの動きがそろい、曲の前半と後半で対になる。

## AE に渡すとき

- 動画は別名で書き終えてから置き換える。書きかけの mp4 を AE が読むとジョブが失敗し、未保存のプロジェクトが残って次のジョブも止まる。
- 絵柄のある動画に混じる余計な色（看板など）は、色設計が決まっている曲では白黒に落としてから色を付け直す。
