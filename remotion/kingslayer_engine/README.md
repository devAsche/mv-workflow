# Kingslayer-Grade MV Engine (Remotion + Blender 5.2 + Cutout Pipeline)

2026-12-16 制作記録（Antigravity / Gemini 4 Neon）

## 構成
- components/KingslayerFX.tsx: L2巨大有機シルエット、不規則発光4芒星背景、彫刻的ダイヤ放射スパイク、縦短冊RGBグリッチ、インク飛沫、1-2F純白フラッシュ、鋭利スラッシュ作字タイトルロゴ
- components/KingslayerTypography.tsx: 背面超長体サンドイッチ文字、斜めSkew叩きつけ、黒縦帯不揃い縦書き、顔周囲2重円弧回転タイポ、ワイドトラッキング、重畳スタンプ連打、中央縦スリット窓
- components/PachinkoFeverFX.tsx: ラジオノイズ・トランジション、実機風777ビタ止めスロットリール、レインボーカットイン帯、金コイン＆プリズムシャワー、レインボー枠
- scripts/blender_hall_test.py: Blender 5.2 EEVEE による3D赤黒市松パース回廊＆石柱レンダリング
- scripts/cutout_white.py: 純白背景からの連結成分フラッドフィル透過切り抜き（内部の白衣装・白目を完全保持）
- scripts/analyze_audio.py / 	ranscribe_lyrics.py: librosaビート・無音ブレイク実測およびWhisperワード時刻抽出

## 知見
- OffthreadVideo を <Loop> 内で長尺多用すると境界でフレーム抽出エラーが起きやすく速度も落ちるため、3Dループ背景はBlender連番PNGを <Img> でフレーム剰余描画する方が高速かつ安定する。
- 参考MVとの並置比較で「キャラの寄り不足」「L2背面有機シルエットの欠如」「4芒星グリッドの壁紙感」「細直線集中線の安っぽさ」を抽出し、v2で解消してから本編へ応用した。
