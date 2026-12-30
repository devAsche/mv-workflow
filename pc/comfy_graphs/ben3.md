# BEN3 で背景を抜く（ComfyUI）

2026-12-03 に凌さんの選択（「投稿版＋FP16の重み」）で入れました。絵から人物や物を透明PNGに切り抜くのに使います。

## 入っているもの

| もの | 場所 | 出どころとライセンス |
| --- | --- | --- |
| ノード ComfyUI-BEN3 | `C:\AI model\ComfyUI\custom_nodes\ComfyUI-BEN3\` | [yebisu0529-ship-it/ComfyUI-BEN3](https://github.com/yebisu0529-ship-it/ComfyUI-BEN3) のコミット `cfce04a`（2026-12-02）、MIT。`__init__.py`・`nodes.py`・`ben3_runtime.py` と、LICENSE・DINOV3_LICENSE.md・README などだけを置いた（テスト・スクリプト・見本画像は置いていない） |
| 重み `ben3_fp16.safetensors` | `C:\AI model\ComfyUI\models\background_removal\` | [StudioYebisu-ship-it/BEN3-safetensors-ComfyUI](https://huggingface.co/StudioYebisu-ship-it/BEN3-safetensors-ComfyUI)。232,253,756 バイト、SHA-256 `0779bb349b951906bdf301314982e2b08ff9015e55dac2978cdf176ec90b7939`。中身は PramaLLC/BEN3 の重みをFP16にしたもの。重みには Meta の DINOv3 License がかかる（商用利用は可。軍事・兵器・ITAR の対象などは禁止。重みを配るときはライセンスを付ける。出版物では DINOv3 を挙げる） |

pip は足していません。ノードが要る transformers 4.56 以上（DINOv3ViTModel）、safetensors、huggingface_hub、opencv-python、numpy、Pillow は、ランナーと ComfyUI が共用する `C:\AI model\venv` にすでに入っていました（2026-12-03 時点で transformers 5.17.0）。

公開されている BEN3 には、PramaLLC が有料で出している仕上げ用の融合ネットワークは入っていません。

## 入れ方（やり直すとき）

1. ノードのファイルを `custom_nodes\ComfyUI-BEN3\` に置く。
2. 重みをランナーで落とす（サイズと SHA-256 を照合し、上書きはしない）。
   ```json
   {"id": "…-ben3-dl", "type": "hf_download", "repo": "StudioYebisu-ship-it/BEN3-safetensors-ComfyUI", "filename": "ben3_fp16.safetensors", "subdir": "background_removal"}
   ```
3. ComfyUI を起動し直して、ノードが読み込まれたかを見る。ComfyUI が止まっていれば `comfy_info` が起動する。
   ```json
   {"id": "…-ben3-info", "type": "comfy_info", "patterns": ["BEN3"]}
   ```
   `BEN3ModelLoader` と `BEN3RemoveBackground` が出れば読み込めている。

## 使い方

グラフは `ben3_cutout_v1.json`。切り抜く絵を ComfyUI の `input` に置き、`comfy_graph` ジョブで名前と出力先だけを変えます。

```json
{"id": "…-ben3-cut", "type": "comfy_graph", "graph": "C:\\AI model\\autopilot\\work\\mv\\ben3\\ben3_cutout_v1.json",
 "set_inputs": {"2": {"image": "絵.png"}, "4": {"filename_prefix": "ben3/絵_rgba"}, "6": {"filename_prefix": "ben3/絵_mask"}}}
```

- 出力は元の絵と同じ大きさの RGBA（透明の所だけ色を0にし、半透明の所は元の色のまま）と、白黒のマスク。
- `image_size`（ノード1）は、絵を縦横この大きさの正方形に縮めてから推論する値。1024 と 1536 で雨粒の絵を比べたところ、違いはほとんど見えなかった。
- `precision` が `auto` のとき、GPU では FP16 で動く。そのため FP32 の重みを使っても、この設定では仕上がりは変わらない。
- `keep_model_loaded` を false にすると、終わったあとに重みを GPU から下ろす。H3 や AE と同時には動かさない。
- `LoadBackgroundRemovalModel`（ComfyUI に最初から入っている BiRefNet 用のローダー）も同じフォルダを見るので、一覧に `ben3_fp16.safetensors` が出る。BEN3 の重みは `BEN3ModelLoader` で選ぶ。

## 試した結果（2026-12-03）

雨粒パレードの絵 3 枚（1344×768）を抜いた（ジョブ `20261203-1043-ben3-test`）。

- 4 回分（1枚は 1024 と 1536 の両方）が、ComfyUI の起動を除いて合わせて約 30 秒で終わった（RTX 5060 Ti 16GB）。
- 夜空の紺の背景に紺のコートという、色の近い組み合わせでも、コートが透けずに抜けた。
- 髪の毛先、傘の細い骨と柄、手に持った傘の柄も残った。雨の線と水しぶきは背景として消えた。
