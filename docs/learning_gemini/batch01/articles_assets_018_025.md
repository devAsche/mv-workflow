# 第1回学習素材 詳細リファレンス：記事・コード・素材 8件（018〜025）

- 作成日: 2026-12-03
- 対象: `C:\Users\user\Videos\MV制作\学習素材\20261203_01\` の 018〜025（記事・コード5件、フォント2件、テクスチャ1件）
- 参照した既存知識・制作ルール:
  - `引き継ぎ_20261203\01_決まりごとと好み.md`（凌さんの制作ルール）
  - `引き継ぎ_20261203\knowledge\learn_20261203_01_techniques.md`
  - `引き継ぎ_20261203\knowledge\learn_20261203_01_parts.md`
- 目的: 「読んで終わり」ではなく、After Effects / Blender / ExtendScript（`.jsx`）でそのまま再現・部品化できる水準まで数式・レイヤー構成・実コード設計・エッジケースを整理する。

---

## 0. 対象8件の総覧マトリクス

| ID | 素材名 | 種別 | ライセンス / 取扱 | 手元実ファイル | 実制作・部品化での中核価値 | 既存メモからの主要深掘り点 |
|---|---|---|---|---|---|---|
| **018** | MIMI/ロココ 歌詞動画 制作過程 (note) | Web記事 | 要確認（閲覧学習のみ・AEP未取得） | `meta.md` のみ | 日本語歌詞MVの「1文字分解→プリコン→重ねがけ→ヌル全体運動」工程と「ゆっくりイージング1秒5f」の数値感覚 | 速度グラフの標準機能代替、Flow非依存のExtendScript化、凌さんルールとの適合境界 |
| **019** | AE文字追従背景 `sourceRectAtTime` (cg-method) | Web記事 | 要確認（学習・自作応用可／転載不可） | `meta.md` のみ | 歌詞の入れ物（箱・帯・短冊）を文字差し替えだけで量産する毎フレーム追従式 | 段落揃え・日本語縦書き・高さガタつき・スケール/回転・空文字のエッジケース完全対策 |
| **020** | Realistic Bounce and Overshoot (Dan Ebberts) | Web記事 | 要確認（学習・自作応用可／転載不可） | `meta.md` のみ | 速度連動オーバーシュート・放物線バウンス・文字別 Expression Selector の原典数式 | イージーイーズ速度0の罠、1D/2Dでの重力スケール差、角周波数割算による速度連続化、曲調別推奨値 |
| **021** | IVG Toolkit (`ivg-design/AE`) | GitHub / ExtendScript 35本 | **MIT（確認済・商用/改変/再配布可）** | `ivg-AE-main.zip`（展開して実コード精読済） | 擬似エフェクト制御・字幕箱・語ハイライト・弾性・音声同期・放射線・個別角丸の実コード設計見本 | 主要6本＋補助4本の実コード解剖、`SubtitleForge` の左揃えバグ発見、ExtendScript罠回避10ヶ条、`ae-test-harness` 構成 |
| **022** | `aeft.jsx` (`chvndler/aeft.jsx`) | GitHub / 式スニペット集 | 要確認（GitHub MIT / README ISC 矛盾のため未取得） | `meta.md` のみ | 1ファイル1スニペット・機能別ディレクトリ設計（`src/expressions/` 7分類＋`velocity-driven/`） | `mv-workflow` 部品ライブラリのフォルダ・命名・責務分離の具体設計案 |
| **023** | Dela Gothic One | フォント (1 TTF) | **SIL OFL 1.1（確認済）** | `DelaGothicOne-Regular.ttf` (2.51MB) | 極太ディスプレイゴシック。サビ強調語・タイトル作字の下地 | 既存 `フォント\2_和文_ゴシック・ディスプレイ\` と同一ファイル確認済。潰れ防止のサイズ下限と運用境界 |
| **024** | Shippori Mincho B1 | フォント (5 TTF) | **SIL OFL 1.1（確認済）** | 5ウェイト TTF 一式 (各約15MB) | 縦書き対応・築地体ベース明朝。1書体内で5ウェイト強弱をつけられる主力明朝 | 既存 `フォント\6_追加20261119\Shippori Mincho B1\` と全5ファイル同一確認済。1曲1書体ルールとの好相性 |
| **025** | Paper 001 (ambientCG) | PBRテクスチャ (2K JPG) | **CC0 1.0（確認済・制限なし）** | `Paper001_2K-JPG.zip` (16.2MB・全10ファイル) | 全カット共通の紙質感オーバーレイ／凹凸マップ標準素材 | **実測値**: 2048×1201（16:9等倍カバー可）、`Color` は平均輝度243.6/std 3.3の超微細白紙 → そのままOverlay/Screenは白飛びする罠と正しい合成レシピ |

---

## 1. 018: MIMI/ロココ 歌詞動画 制作過程【AfterEffects】（note記事）

- **出典**: いい (`clear_stoat1671`) / `https://note.com/clear_stoat1671/n/n5c450f5246e7`
- **利用条件**: ライセンス明示なし（要確認）。閲覧・手法の学習参照のみ。無料AEPは未取得、流用・再配布は行わない。
- **注意**: 本文全文は手元未保存のため、以下のうち `meta.md` に記録された要素以外は「（一般的AE再現手順に基づく設計・推測）」として明示する。

### 1.1 記録されている中核フローと数値

1. **歌詞モーションの4段構造**:
   - **1文字分解** → **プリコンポーズ** → **モーション重ねがけ** → **ヌルによる全体運動**
   - なぜ分けるのか：1文字単位の出現（位置・回転・スケール・不透明度）と、フレーズ全体の漂い・カメラ寄りの運動をレイヤー階層で分離することで、各段階のイージングが互いにケンカせず、タイミング調整も容易になる。
2. **「ゆっくりイージング」の基準時間**:
   - **主軸 1秒5フレーム**（30fps なら 35f ≒ 1.167秒、24fps なら 29f ≒ 1.208秒）が目安。
   - 従来の「10〜15f でパッと止まる」動きではなく、**初速をつけて素早く入ったあと、1秒以上かけてじわっと減速し続ける（止まり切らない余韻）**ことで、ピアノバラードや叙情ボカロ曲に合う柔らかい空気感を作る。
3. **花の揺れ（背景・小物アニメーション）**:
   - エフェクト: **CC Bend It**（日本語: `CC Bend It`）＋エクスプレッションによるループ揺れ。
   - 標準再現レシピ（推測補完）:
     - `Start` を茎の根元、`End` を花の先端に配置。
     - `Bend` に `Math.sin(time * 2 * Math.PI / period) * amp`（例: `period = 3.0` 秒、`amp = 6〜12`）または `loopOut("pingpong")` でキー2点を往復させる。
     - `Render` は `Static` ではなく必要に応じてレイヤー境界を広げるため事前にプリコンプ＋余白確保（`CC Bend It` はレイヤー境界で切れる罠があるため、`Grow Bounds` を直前に挿むかコンプサイズでプリコンプするのが鉄則）。
4. **ライトリーク（光のにじみ）**:
   - エフェクト: **フラクタルノイズ（Fractal Noise）** を使い、描画モード **スクリーン（Screen）** で合成。
   - 標準再現レシピ（推測補完）:
     - 平面レイヤーに `Fractal Noise`（コントラスト高め、明るさ低め、スケール大 300〜600%、展開 `time * 30`〜`60`）→ `トライトーン（Tritone）` または `色かぶり補正（Tint）` で暖色（オレンジ／アンバー）に着色 → `ガウスブラー（Gaussian Blur）` 強め（100〜250px）→ 描画モード `Screen`、不透明度 15〜35%。
5. **イージング補助プラグイン `Flow` ($35)**:
   - 有料プラグインだが、実体は **CSS `cubic-bezier(x1, y1, x2, y2)` 相当のキーフレーム速度グラフ（`KeyframeEase`）を一括適用するツール** であり、AE標準のグラフエディタまたは ExtendScript の `setTemporalEaseAtKey()` で **100% 標準機能のみで完全再現可能**（例: 強いイーズアウトなら `inInfluence = 85〜95%, inSpeed = 0`、`outInfluence = 15〜33%, outSpeed = 0`）。

### 1.2 凌さんの制作ルール（`01_決まりごとと好み.md`）との照合

- **盗むべき点**:
  - 「1秒5フレーム」の**じわっと減速する余韻設計**は、凌さんの「各サビに1小節以上のゆっくりした所を入れる」「重い語は重く遅く動かす」「暗い曲では伸び縮みさせず流れる・揺らぐ動きで組む」ルールと非常に相性が良い。
  - 「文字のローカル運動」と「ヌルの全体運動」を分離する階層設計は、カット後半のカメラ引きや漂いで文字がガクつかない部品設計の基本型になる。
- **そのままマネしてはいけない注意点**:
  - **普通の歌詞画面で「1文字分解の順次出し」をしてはいけない**（凌さんルール §2: 通常歌詞は声の0.06秒前に画面単位で一括出し。1文字出しはサビの文字PV見せ場・手書きに限定）。
  - ライトリークやパーティクルは「細い光の筋・白い粉・安っぽい流れ星」に傾くと即NG（§5）。使うなら画面隅のごく大きな柔らかい色温度変化（ボケ大・低不透明度）に留め、歌詞領域のコントラスト（周囲輝度90パーセンタイル≦110目安）を壊さないこと。

---

## 2. 019: AEで文字に合わせて伸びる背景を作る方法（`sourceRectAtTime`）

- **出典**: MOTOKI合同会社 (`cg-method.com`) / `https://cg-method.com/after-effects/after-effects-text-box-sourcerectattime/`（2026-09-29公開 / 2026-11-26更新、検証環境 AE 26.5）
- **利用条件**: ライセンス明示なし（要確認）。`sourceRectAtTime()` は Adobe 公式 API 仕様であり、概念と数式の学習・自作スクリプトへの応用は想定範囲。元記事コードの逐語転載はしない。

### 2.1 `sourceRectAtTime(t, includeExtents)` の仕様と検証数値

テキストレイヤーやシェイプレイヤーに対して呼ぶと、指定時刻 `t` におけるレイヤーローカル座標系のバウンディングボックス `{ top, left, width, height }` を返す。

- 第1引数 `t`: 計測時刻。毎フレーム追従させるなら `time`、固定長で計測するなら定数時刻（例: `inPoint + 0.1`）。
- 第2引数 `includeExtents`:
  - `false`（推奨デフォルト）: テキスト文字の純粋な描画領域（グリフ境界）を返す。
  - `true`: 段落テキスト枠やシェイプの線幅（Stroke）・テキストアニメーターによる変位を含む領域を返す。
- 元記事での実測例（AE 26.5）:
  - `SHORT` → `282.1 × 94.0` px
  - `LONGER TITLE TEXT` → `683.9 × 94.0` px

### 2.2 標準再現レシピ（レイヤー構成 & エクスプレッション完全版）

#### レイヤー構成（上から順）
1. **テキストレイヤー**（例: `Lyric_Text`）— 任意のポイントテキスト。
2. **シェイプレイヤー**（例: `Lyric_Box`）— テキストのすぐ下に配置。
   - コンテンツ: `長方形 1（Rectangle 1）`
     - `長方形パス 1（Rectangle Path 1）`: サイズ・位置・角丸に式を設定
     - `塗り 1（Fill 1）`
   - エフェクト（制御集約）:
     - `ADBE Slider Control` × 4: `Pad_X`（既定 40）、`Pad_Y`（既定 20）、`Roundness`（既定 0〜20）、`Fixed_Height`（既定 0＝自動追従、>0 で高さ固定帯）
     - `ADBE Checkbox Control` × 1: `Hide_When_Empty`（既定 1＝ON）

#### 適用するエクスプレッション（自作部品向けの汎用改善版）

1. **長方形パス 1 ＞ サイズ（`ADBE Vector Rect Size`）**:
```javascript
var t = thisComp.layer("Lyric_Text");
var r = t.sourceRectAtTime(time, false);
var padX = effect("Pad_X")("Slider").value;
var padY = effect("Pad_Y")("Slider").value;
var fixedH = effect("Fixed_Height")("Slider").value;
var w = (r.width > 0) ? (r.width + padX * 2) : 0;
var h = (fixedH > 0) ? fixedH : ((r.height > 0) ? (r.height + padY * 2) : 0);
[w, h];
```

2. **長方形パス 1 ＞ 位置（`ADBE Vector Rect Position`）**:
```javascript
var t = thisComp.layer("Lyric_Text");
var r = t.sourceRectAtTime(time, false);
[r.left + r.width / 2, r.top + r.height / 2] - t.transform.anchorPoint;
```
> **なぜ `r.left + r.width / 2` と `- t.transform.anchorPoint` が重要か**:
> 左揃えテキストは `r.left ≒ 0`、中央揃えは `r.left ≒ -r.width/2`、右揃えは `r.left ≒ -r.width` になる。`r.left + r.width / 2` で常に矩形の中心を求め、そこからテキストの `anchorPoint` を引くことで、**左揃え・中央揃え・右揃え・縦書き・アンカー移動のどれでもピタリと中心が一致する**。

3. **シェイプレイヤー ＞ トランスフォーム ＞ 位置（`ADBE Position`）**:
```javascript
thisComp.layer("Lyric_Text").transform.position;
```
（または `Lyric_Box` を `Lyric_Text` に親子付けし、`Position = [0, 0]`、`Anchor Point = [0, 0]` にする。親子付けすればテキスト側のスケール・回転にも自動で追従する！）

4. **シェイプレイヤー ＞ トランスフォーム ＞ 不透明度（`ADBE Opacity`）— 空文字非表示**:
```javascript
var t = thisComp.layer("Lyric_Text");
var r = t.sourceRectAtTime(time, false);
var hideEmpty = effect("Hide_When_Empty")("Checkbox").value;
if (hideEmpty == 1 && (r.width <= 0 || r.height <= 0)) {
  0;
} else {
  value;
}
```
> `r.width <= 0 || r.height <= 0` を使う利点：空文字 `""` だけでなく、**半角/全角スペースや改行だけの文字列**でも描画幅が0になるため確実に箱を消せる。また `else { value; }` にしておけば、箱側の不透明度キーフレーム（フェードイン/アウト）もそのまま併用できる。

### 2.3 実制作で必ず踏むエッジケースと対策一覧

| # | エッジケース / 罠 | 発生する現象 | 対策 |
|---|---|---|---|
| 1 | **テキストの Scale / Rotation を変更** | `sourceRectAtTime()` はレイヤーローカルの未変形寸法を返すため、シェイプの大きさと角度がズレる | **解決A（最良）**: 箱をテキストに**親子付け**し、箱の `Position = [0,0]`・`Scale = [100,100]`・`Rotation = 0` にする。**解決B**: 非親子ならサイズに `t.scale[0]/100, t.scale[1]/100` を掛け、回転も `t.rotation` を参照する |
| 2 | **文字切替時の「高さガタつき」** | 日本語でも「一」「ー」「っ」だけの行と「鬱」「g」「y」を含む行で `r.height` と `r.top` が変化し、箱の上下端がピクピク動く | 帯・字幕用途では **`Fixed_Height` を正値（例: fontSize × 1.5）にして高さ固定** にする。Y位置も `r.top + r.height/2` ではなく固定オフセット（例: `-fontSize * 0.35`）にするか、非表示の基準文字（例: `「鬱」`）から高さを計測する |
| 3 | **段落テキスト（Box Text）** | ドラッグで作った段落テキストに `includeExtents = false` を使うと、文字量ではなくテキストボックス幅とズレたり挙動が変わる | 基本は**ポイントテキスト**を使う。段落テキストが必須なら改行幅固定前提で `r.height` のみ追従させる |
| 4 | **テキストアニメーターで文字が移動中** | `includeExtents = false` だと移動前の位置で箱が固定され、`true` だと1文字ずつ動くたびに箱が暴れる | 入れ物（箱・札）は静止させたい場合がほとんどなので `false`＋静止時刻（例: 全文字出現後の時刻）で計測するか、アニメーターを別プリコンプ内で処理する |
| 5 | **既存 JIZURA との違い** | 既存 `mvjz_core.jsx` は `0秒時点` で1回だけ `sourceRectAtTime(0, false)` を測る仕様 | `time` を渡すことで、1レイヤー上でマーカー切替（SubtitleForge方式）や動的テキスト変化に追従可能になる |

### 2.4 凌さんルールとの照合

- **重要警告（§3 コントラスト）**: 読みやすさ対策として「半透明の黒帯を文字の下に敷くだけ」は「不気味」とNGが出ている。`sourceRectAtTime` の箱部品は、**テロップ座布団の乱用ではなく、デザインされた「札・短冊・原稿用紙枠・タイトル箱・グラフィックプレート」を文字差し替えだけで量産する部品**として使うこと。

---

## 3. 020: Realistic Bounce and Overshoot（Dan Ebberts / MotionScript）

- **出典**: Dan Ebberts / `https://m.motionscript.com/articles/bounce-and-overshoot.html`（©2012）
- **利用条件**: ライセンス明示なし（要確認）。学習・参照および物理式の自社実装への応用に留め、記事コードのそのままの再配布はしない。

### 3.1 4つの物理モデルと数式構造

#### A. Overshoot 基本形（キーフレームなし・時間駆動）
- 物理モデル: **減衰正弦波（Damped Harmonic Oscillator）**
  $$x(t) = A \cdot \frac{\sin(2\pi f t)}{e^{d \cdot t}}$$
- 基準パラメータ（元記事）: `amp = 80`、`freq = 1`（1秒に1往復）、`decay = 1`（減衰率）。
- 使い所: 外部トリガーや `inPoint` 起点で決まった振動を起こすとき（揺れ・ぶら下がり）。

#### B. Keyframe Overshoot（Inertial Bounce — 到着速度連動）
直前のキーフレーム `key(n)` の直前速度 `v = velocityAtTime(key(n).time - dt)` を測り、**速く突っ込んだキーほど大きく行き過ぎて振動する**物理モデル。

- 原典の基準パラメータ: `freq = 3`、`decay = 5`、`dt = thisComp.frameDuration / 10`（または `0.001`）。
- 原典の式構造:
```javascript
var freq = 3;
var decay = 5;
var n = 0;
if (numKeys > 0) {
  n = nearestKey(time).index;
  if (key(n).time > time) n--;
}
var t = (n === 0) ? 0 : (time - key(n).time);
if (n > 0 && t < 1) {
  var v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);
  var amp = 0.05; // 強さ係数（原典では 0.05 等、または 1 / (freq * 2 * Math.PI) で速度連続化）
  value + v * amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t);
} else {
  value;
}
```

> **【超重要な数学的アップデート — 021 Elast-o-matic v1.1.2 との接続】**
> 上記で定数 `amp = 0.05` を使うと、`freq` を変えたときにキー到着瞬間の初速が変わってグラフに折れ目（kink）ができる。
> $f(t) = v \cdot \frac{\sin(\omega t)}{\omega \cdot e^{d t}}$（ただし $\omega = 2\pi \cdot \text{freq}$）を $t=0$ で微分すると、
> $$\left.\frac{d}{dt}\left(\frac{\sin(\omega t)}{\omega e^{d t}}\right)\right|_{t=0} = \frac{\omega \cdot \cos(0)}{\omega \cdot 1} = 1$$
> となり、**`freq` をいくつに変えても、キー着地瞬間の速度が厳密に元の到着速度 `v` と完全一致する（速度連続＝C¹連続）**！
> 自作部品では必ず **`w = freq * Math.PI * 2; value + v * gain * Math.sin(w * t) / (Math.exp(decay * t) * w);`**（中立 `gain = 1.0`）を採用すべきである。

#### C. Keyframe Bounce Back（放物線重力バウンス）
床に落ちたボールのように、キー値を超えずに**手前側へ何度も跳ね返る**物理モデル（等加速度運動 $y = v_0 \Delta t - \frac{1}{2} g \Delta t^2$ の反復）。

- 原典の基準パラメータ:
  - `e = 0.7`（反発係数 Elasticity: 0〜1。1に近いほど長く跳ねる）
  - `g = 5000`（重力加速度 Gravity: プロパティ単位/秒²）
  - `nMax = 9`（計算打ち切り最大バウンド回数）
- 仕組み:
  1. 衝突直前速度を反転して反発係数を掛ける: `v = -velocityAtTime(key(n).time - 0.001) * e`
  2. 速さ `vl = length(v)` と単位方向 `vu`（配列なら `normalize(v)`、スカラーなら `v < 0 ? -1 : 1`）を求める。
  3. 1回の跳ねの滞空時間は `segDur = 2 * vl / g`。
  4. `while (tNext < t && nb <= nMax)` で現在の経過時間 `t` が何回目のバウンドに属するか進める（毎回 `vl *= e; segDur *= e;`）。
  5. バウンド内経過時間 `delta = t - tCur` から `value + vu * delta * (vl - g * delta / 2)` を返す。

#### D. Text Expression Selector 版（文字ごとの遅延オーバーシュート）
テキストレイヤーにアニメーター（例: `Position = [0, 200]` や `Scale = [0, 0]`）を追加し、Range Selector を削除して **エクスプレッションセレクター（Expression Selector）** を追加、`量（Amount）` に式を書く。

- **Expression Selector の基本仕様**:
  - `Amount = 100`（または `[100, 100]`）のときアニメーターの変位が100%効き、`0` のとき元の文字位置・サイズへ着地する。
  - したがって **`startVal = [100, 100]` → `endVal = [0, 0]`** へ `dur` 秒（例: `0.1` 秒）で落とし、その後減衰正弦波でオーバーシュートさせる。
- ランダム遅延版（`textIndex` シード固定）:
  - `seedRandom(textIndex, true); myDelay = random(maxDelay);`（例: `maxDelay = 1.0` 秒）
- 順送り版（等間隔）:
  - `myDelay = (textIndex - 1) * 0.15;`（1文字あたり0.15秒＝30fpsで4.5f遅れ）
- 速度連続化を含んだ到達式:
  - `t < dur` の間は `linear(t, 0, dur, startVal, endVal)`
  - `t >= dur` は `amp = (endVal - startVal) / dur; w = freq * Math.PI * 2; endVal + amp * (Math.sin((t - dur) * w) / Math.exp(decay * (t - dur)) / w);`

### 3.2 実制作で踏むエッジケースと推奨パラメータ設計

| # | エッジケース / 罠 | 原因 | 対策 |
|---|---|---|---|
| 1 | **Easy Ease（F9）を掛けたら全く跳ねなくなった** | Easy Ease はキー到着時の速度を 0 にするため `velocityAtTime(keyTime - dt) == 0` になり振幅がゼロになる | 跳ねさせたい**着地キーのイン側（左側）はリニア**にするか、速度グラフで着地直前に正の速度を残す（急減速させない） |
| 2 | **Scale や Rotation に `g = 5000` を入れると一瞬で終わる／不自然** | `g` の単位は「そのプロパティの単位 / 秒²」。Position は移動量が 500〜1000px なので `g=5000` がちょうどよいが、Scale（0→100）や Rotation（0→90°）は数値が 1/5〜1/10 | **プロパティ種別ごとの `g` 推奨目安**: Position `3000〜6000`、Scale `800〜2000`、Rotation `600〜1500`、Opacity（原則使わない） |
| 3 | **中間キー（通過点）でも勝手に跳ねてしまう** | `nearestKey` は直前の全キーに反応するため、2つ目のキーで跳ねたくない場合も発火する | **021 Elast-o-matic 方式**（対象キー時刻配列 `_sel` に一致するキーだけ有効化）か、開始/終了キー番号をスライダー指定する |
| 4 | **`t < 1` の打ち切りで突然ガクッと止まる** | `decay` が小さい（例: 1〜2）と1秒経過時点でまだ振動が残っており、`t == 1` で急に `value` へスナップする | 打ち切り時間 `maxDur` をスライダー化（既定 `1.5〜2.5` 秒）するか、振動振幅が閾値未満になるまで減衰させる（`decay >= 5` なら1秒で $e^{-5} \approx 0.67\%$ なので実用上見えない） |
| 5 | **Scale が 0 以下になって文字が上下左右反転する** | 強い Overshoot を Scale `100 → 0` の退場に掛けると負値へ突き抜ける | 退場キーはバウンス対象外にするか、`[Math.max(0, res[0]), Math.max(0, res[1])]` で下限クランプする |

#### 凌さんルール適合：曲調・語の重さ別パラメータ目安（自作部品プリセット案）

| プリセット名 | 方式 | `freq` | `decay` | `gain` / `e, g` | 使い所（凌さんルール基準） |
|---|---|---|---|---|---|
| **Snap（キレ着地）** | Overshoot | `2.5` | `8.0` | `gain = 0.8` | ほぼ1回だけ微かにオーバーシュートしてピタッと止まる。汎用・歌詞文字PV向け |
| **Pop（弾み着地）** | Overshoot | `3.0` | `5.0` | `gain = 1.0` | 明るい曲のサビ強調語・記号の出現（重い語・暗い曲には使わない） |
| **Heavy（重い着地）** | Overshoot | `1.2` | `6.0` | `gain = 0.6` | 「残酷」など重い語。低周波＋高減衰でズシンと沈んで戻る（ポップ禁止） |
| **Drop（床バウンド）** | Bounce Back | — | — | `e = 0.55, g = 4500, nMax = 4` | 物が落ちて着地するカット・タイトルプレートの落下（Position専用） |
| **Dark（暗い曲）** | **使用しない** | — | — | — | 凌さんルール §5: 暗い曲では伸縮・弾み系NG。横流れ・揺らぎ・018のゆっくり減速（1秒5f）へ切替 |

---

## 4. 021: IVG Toolkit（`ivg-design/AE` / MIT License）実コード徹底解析

- **出典**: IVG Design / `https://github.com/ivg-design/AE`
- **ライセンス**: **MIT License（確認済み）** — 商用利用・改変・自社パイプラインへの組み込み・再配布すべて可（著作権表示・MITライセンス文保持）。
- **解析対象**: `ivg-AE-main.zip` を `scratch\unzipped\ivg_ae\AE-main\` に展開し、主要 `.jsx` 実コードおよび `docs/scripts/*.md`、`tools/ae-test-harness/` を直接精読。

### 4.1 リポジトリ構造と特筆すべき開発基盤

- **35 配布スクリプト**（7カテゴリ: `animation`, `composition`, `effects`, `keyframes`, `layers`, `paths`, `utilities`）＋未配布3本（`Onionizer`, `PathDuplitron`, `Split-o-matic_9x16`）。
- **全スクリプトが単独実行可能（Standalone）かつ ES3 厳格準拠**: `RefManager` や `ApplyFFX` 等の共通モジュール（原本は `tools/scripting-modules/`）を各 `.jsx` 内にインライン展開して配布。
- **Build-a-Bar**: ScriptUI パネル版（`packages/ae-scripts/toolbar/Build-a-Bar.jsx`）とネイティブ AEGP プラグイン版のドックツールバー。Shift / Cmd(Ctrl) 押下状態によるアイコン切替とサブモード起動に対応。
- **`tools/ae-test-harness/`（超参考資産）**: Vitest ベースで **After Effects 本体を起動せずに ExtendScript を4層自動検証** するテスト基盤。
  1. **Static**: `acorn` (`ecmaVersion: 3`) による ES3 構文チェック＆`@include` 検証
  2. **Expression**: 生成された AE エクスプレッション文字列の構文・評価チェック (`expr-eval`)
  3. **Functional**: サンドボックス上で AE API モック（Comp/Layer/Property）に対して実行しモデルJSONを比較
  4. **UI**: ScriptUI 構築キャプチャ検証
  - → 我々の `mv-workflow` 側の ExtendScript 群にも、最低限 **Acorn ES3 静的チェック＋エクスプレッション構文チェック** をCI/送信前チェックとして導入すると、AEに投げてからエラーで止まる事故を劇的に減らせる。

### 4.2 全35配布スクリプトのMV制作流用度カタログ

| カテゴリ | スクリプト名 | 概要 | MV制作・部品化での流用度 |
|---|---|---|---|
| **layers** | **SubtitleForge** | マーカー駆動字幕＋自動追従箱＋擬似エフェクト | **★★★ 最重要**（歌詞箱・マーカー駆動の設計原型） |
| **layers** | **TextMate** | テキスト内の指定語を全抽出し Range Selector 付与 | **★★★ 最重要**（強調語ハイライト・改行補正ロジック） |
| **keyframes** | **Elast-o-matic** | 速度連続オーバーシュート／重力バウンス一括適用 | **★★★ 最重要**（着地モーション＋選択キー限定適用） |
| **effects** | **Sync-o-tron** | 音声リアクティブ（Linear/Ease 変換・1D〜4D対応） | **★★★ 最重要**（拍・音量同期＋ビルド時フリーズ回避） |
| **effects** | **BurstMate** | 2組ストローク＋Repeater＋Trim Paths の放射線リグ | **★★☆ 重要**（擬似エフェクト集中制御＆強拍アクセント） |
| **layers** | **Rectangulator** | パラメトリック矩形→個別角丸＋9点アンカーのベジェ化 | **★★☆ 重要**（`createPath`・`RefManager`・参照失効対策） |
| **layers** | **Controllerizer** | 複数レイヤーの選択プロパティを1つの Controller Null に集約 | **★★☆ 重要**（シーン制御集約パターンの標準実装） |
| **effects** | **ChromaBlenderizer** | HSB最短経路で複数カラープロパティに色グラデ適用 | **★★☆ 重要**（008 SonduckFilm の Color Stepping 自動化） |
| **animation** | **Linearizer** | 既存キー（Shape Path含む）を1本のスライダーで駆動 | **★★☆ 重要**（タイムライン駆動→スライダー制御化） |
| **animation** | **PathMaster** | レイヤーマーカーのコメントでイージング/区間/ループ制御しパス移動 | **★★☆ 重要**（マーカーコメントをUI化する設計＋Cubic-Bezierソルバ） |
| **keyframes** | **KeyCloneMatic** | 選択キー（イージング・空間接線含む）を等間隔/減衰複製 | **★★☆ 重要**（キーフレーム完全クローン関数 `Keyframe.clone`） |
| **layers** | **Opac-o-bot** | 親の Opacity に子レイヤーの Opacity を1行式で追従 | **★☆☆ 補助**（親子付け時の不透明度連動スニペット） |
| **utilities** | **Triminator** | シェイプ/選択グループに 0→100% Trim Paths を自動付与 | **★☆☆ 補助**（線出しアニメ自動化＋Shift切替見本） |
| **utilities** | **Iteratron** | 開始〜終了レイヤー間のプロパティ値を等間隔補間 | **★☆☆ 補助**（複数文字/図形の段階的配置・明暗階段） |
| **layers** | **OrderMaster / NullBot / Parent-o-bot / Reseterator / TimeWarp-a-tron** | レイヤー順反転・シャッフル／平均位置ヌル親付け／2親ブレンド／原点リセット／0-100タイムリマップ | **★☆☆ 補助**（汎用リギング補助） |
| **keyframes** | **KeyBot / Valuatron** | 選択キーの一括四則演算／プレイヘッド位置へ一括打鍵 | **★☆☆ 補助**（手動調整の高速化） |
| **paths** | **Centralizer / Distributron / Originator / Trace-o-matic / VertexMaster** | ガイド作成／パス上均等配置＋自動回転／ベジェ原点中心化／マスク→シェイプ化／頂点ヌル化 | **★☆☆ 補助**（`Distributron` は間奏MGの円弧配置等に有用） |
| **composition** | **Guiderator / Slidotron_16x9 / Slidotron_9x16 / Verticalizer** | 数式ガイド配置／スライド切替リグ／縦動画分割リグ | **★☆☆ 補助**（ショート動画展開時の縦変換参考） |
| **effects / util** | **sfxMaster / RandoMatic** | VO/SFX/Music 3系統ミキサー／選択キーランダム化 | **△ 低**（MVは完成音源2mix前提） |
| **animation** | **2-3_IK_Rigger / Limb-a-tron / CamBot** | 2-3関節IK／手足リグ／カメラリグ | **△ 低**（キャラ全身を動かさない文字PV方針のため優先度低） |

---

### 4.3 主要6スクリプトの実コード完全解剖

#### ① `SubtitleForge.jsx` (v2.0.2) — マーカー駆動字幕＋自動サイズ箱

- **レイヤー構成**:
  1. `SUBTITLE`（TextLayer）: プレースホルダーマーカー（0.1s、duration 0.133s）、`Animator 1`（`ADBE Text Opacity = 0`、Range Selector Smoothness = `0`、Percent Start = `100`）、擬似エフェクト `Subtitle Setup`（matchName: `Pseudo/IVGD SubtitleForge`）、標準 `ADBE Checkbox Control`（`Enable Type On`）を保持。
  2. `TXTBox`（ShapeLayer、直下に配置・`SUBTITLE` に親子付け）: `Rectangle 1`（`Rectangle Path 1` + `Stroke 1` + `Fill 1`）＋ Layer Style `Drop Shadow`（`app.executeCommand(3739)` で Layer Styles 初期化 → `app.executeCommand(9000)` で Drop Shadow 付与という CC2017+ の定番ハックを使用）。
- **擬似エフェクト `Subtitle Setup` の全18パラメータ（FFX末尾のJSON定義から完全抽出）**:
  - `Font` グループ: `Font Color` ([255,255,255]), `Font Size` (50, 0〜1000), `Font Opacity` (100%, 0〜100)
  - `Box` グループ: `Offset X` (50), `Offset Y` (50), `Box Roundness` (20), `Box Color` ([0,0,0]), `Opacity` (50%)
  - `Stroke` セクション: `Stroke` (Checkbox, false), `Stroke Width` (0), `Stroke Color` ([255,255,255])
  - `Shadow` セクション: `Shadow` (Checkbox, false), `Shadow Color` ([0,0,0]), `Shadow Opacity` (25%), `Distance` (10), `Spread` (10%), `Size` (20), `Angle` (135°)
- **中核エクスプレッション（実コード抽出）**:
  1. **マーカーコメント → Source Text ＋ スタイル一括適用**（`ADBE Text Document`）:
     ```javascript
     m = thisLayer; n = 0;
     if (m.marker.numKeys > 0) {
       n = m.marker.nearestKey(time).index;
       if (m.marker.key(n).time > time) n--;
     }
     if (n > 0 && m.marker.key(n).duration + m.marker.key(n).time > time) {
       var myComment = m.marker.key(n).comment;
       var myStyle = text.sourceText.style;
       var myColor = effect("Subtitle Setup")("Font Color");
       var newColor = [myColor[0], myColor[1], myColor[2]];
       var newStyle = myStyle.setFontSize(effect("Subtitle Setup")("Font Size"))
                             .setFillColor(newColor)
                             .setText(myComment);
       text.sourceText = newStyle;
     } else { "" }
     ```
     - **学び**: `text.sourceText.style.setFontSize(...).setFillColor(...).setText(...)` を使えば、エクスプレッションから書体スタイルと文字列を同時制御できる（AE 17.0+）。
  2. **マーカー連動タイプオン**（`Range Selector 1 > Start`）:
     - `Enable Type On == 1` のとき、マーカー開始から `duration / 5`（表示時間の最初の20%）で `linear(time, start, start + dur/5, 0, 100)`。
  3. **箱サイズ**（`Rectangle Path 1 > Size`）:
     ```javascript
     var t = thisComp.layer("SUBTITLE").sourceRectAtTime();
     x = t.width + thisComp.layer("SUBTITLE").effect("Subtitle Setup")("Offset X");
     y = t.height + thisComp.layer("SUBTITLE").effect("Subtitle Setup")("Offset Y");
     [x, y]
     ```
  4. **箱の不透明度**（`TXTBox > Opacity`）: マーカーの有効窓内なら `100`、窓外なら `0`。
- **【実コード精読で発見したバグ・改修ポイント】**:
  1. `TXTBox` の Position 式が `[x + t.width/2, t.top + t.height/2]`（`x = 0`）となっており、**`t.left` を加算していない**。そのため初期設定の「左揃え（`LEFT_JUSTIFY`）」以外（中央揃え・右揃え）に変更すると箱が右へズレる！ 自作部品では必ず **`[t.left + t.width/2, t.top + t.height/2]`**（さらに親アンカーがあるなら `- parent.transform.anchorPoint`）に修正すること。
  2. `TXTBox` の多数の式が `thisComp.layer("SUBTITLE")` と**レイヤー名ハードコード**になっているため、同一コンプに2つ目の字幕を作ると1つ目の設定を参照してしまう。自作部品では親参照 `parent` を徹底すれば、複製しても衝突しない。
  3. `applyFxFromBinary()` で `binaryData.name` を参照しているが `binaryData` は文字列リテラルなので `undefined` になり一時ファイル名が `undefined_v1.0.ffx` になる軽微な欠陥がある（実用上は1回書き出せてしまうため動いている）。自作時は必ず明示的なファイル名を渡すこと。

---

#### ② `TextMate.jsx` (v2.0.0) — 語句検索＆テキストアニメーター自動生成

- **構造**: 非常にクリーンな約240行の純粋 ExtendScript（擬似エフェクト不要、標準テキストアニメーターのみ）。
- **最重要コード知見 — 改行文字（CR）によるインデックスズレ補正**:
  - AE の `Source Text` 内の改行は `\r`（`charCodeAt(i) === 13`）で格納されるが、**テキストアニメーターの Range Selector（単位＝インデックス）は改行文字を1文字としてカウントしない**。
  - `TextMate.jsx` (L178-191) は検索ヒット位置 `position` までの `\r` の個数 `crCount` を数え、`adjustedPosition = position - crCount` で補正している。
  ```javascript
  var textBefore = fullText.substring(0, position);
  var crCount = 0;
  for (var i = 0; i < textBefore.length; i++) {
    if (textBefore.charCodeAt(i) === 13) crCount++;
  }
  var adjustedPosition = position - crCount;
  // start: adjustedPosition, end: adjustedPosition + searchTerm.length
  ```
  - **注意（自作時のさらなる改良点）**: もし `searchTerm` 自体の中に改行が含まれる場合は `searchTerm` 内の `\r` も引く必要がある。また、`ADBE Text Range Units` に `2`（Index）を設定し、`sel.property(4)`（Start）と `sel.property(5)`（End）へ設定する API 操作は、**`ADBE Text Index Start` / `ADBE Text Index End` の matchName で書くとより堅牢**。
- **MV制作への直接流用案**:
  - 歌詞の1ブロック内で特定の強調語（例:「黒薔薇」「約束」）だけを**色変え・拡大・トラッキング広げ・遅延出現**させたいとき、1つのテキストレイヤーを崩さずに強調語の文字範囲へ自動でアニメーター＆Range Selectorを張れる。
  - `mv_align` の文字時刻と組み合わせれば、1テキストレイヤーのまま「歌われた語ごとに色が波打つ／浮き上がる」自動化部品に発展できる。

---

#### ③ `Elast-o-matic.jsx` (v1.1.3) — 速度連続オーバーシュート＆重力バウンス

- **2モード起動設計**:
  - 起動直後に `ScriptUI.environment.keyboardState` を読み、`metaKey || ctrlKey` が押されていれば `BOUNCE`、無修飾なら `INERTIAL` を選択。ダイアログなしの1クリック高速運用。
- **擬似エフェクトのセッション登録パターン（`ensurePseudoRegistered`）**:
  - 毎回 `applyPreset()` すると既存参照が壊れる上、1レイヤーに複数回適用する無駄がある。
  - `effectsProp.canAddProperty(variant.matchName)` でプロジェクト／セッションに未登録か判定し、未登録の初回だけ一時 `.ffx` を書き出して **100×100 のダミーコンプ (`tempComp`) のシェイプに `applyPreset()` → 即 `tempComp.remove()`** で登録だけ済ませ、本番レイヤーには通常の `effectsProp.addProperty(variant.matchName)` で綺麗に適用する！（Rendertom 氏の定番手法）。
- **実コードの速度連続 Inertial Bounce 式**:
  ```javascript
  var v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);
  value + v * (amp / 20) * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t) / (freq * 2 * Math.PI);
  ```
  - デフォルト: `Amplitude = 20`（`amp/20 = 1.0` が中立の速度連続点）、`Frequency = 2`、`Decay = 2`、`Duration = 1.5`、`Delay (in frames) = 0`。
  - **External Driver 機能**: チェックONで別レイヤーの `position / rotation / scale / opacity / xPosition / yPosition` のキーフレーム着地をトリガーに自レイヤーを遅延バウンスさせられる（例: 親プレートが着地した2f後に中の文字や飾りが連動して揺れる、という追いかけモーションが1クリックで作れる！）。
- **選択キーフレーム部分適用パターン（`selectedKeyTimes` + `wrapSelected`）**:
  - **重要タイミング**: `addProperty()` を呼ぶとタイムライン選択が崩れるため、**必ずエフェクト追加前に全対象プロパティの `prop.selectedKeys` からキー時刻配列を採取**しておく。
  - 一部のキー（2個以上かつ全数未満）だけ選ばれていた場合、式の外側に以下をラップする：
  ```javascript
  var _sel = [1.2, 2.4]; // 採取したキー時刻
  var _dk = (numKeys > 0) ? nearestKey(time).index : 0;
  if (_dk > 0 && key(_dk).time > time) _dk--;
  var _on = false;
  if (_dk > 0) {
    var _kt = key(_dk).time;
    for (var _i = 0; _i < _sel.length; _i++) {
      if (Math.abs(_kt - _sel[_i]) < 0.0005) { _on = true; break; }
    }
  }
  if (!_on) { value; } else { /* 本体式 */ }
  ```
  - これにより「サビの強い着地キーだけ跳ねさせ、直後の移動キーは跳ねさせない」が1プロパティ内で両立する！

---

#### ④ `Sync-o-tron.jsx` (v2.1.4) — 音声リアクティブ＆フリーズ回避の金字塔

- **アーキテクチャ**:
  - 音源解析側を別コンプ（名前に `AUDIO REACTOR` を含むコンプ、同梱テンプレート `Sync-o-tron.aep`）に分離し、固定契約 `comp("<reactor>").layer("Select Frequency").effect("Audio Reactor")("Output Power")`（0〜100の正規化音量）を参照する疎結合設計。
  - MV制作で我々が自作する場合は、この参照先を **AE標準の「オーディオをキーフレームに変換」で生成した `Audio Amplitude` レイヤー（両チャンネル）** または **Python librosa で抽出した拍・キック・ボーカル音量カーブを書き込んだ Null スライダー** に差し替えれば、外部 `.aep` 不要で完全自動化できる！
- **生成される標準エフェクト制御（擬似エフェクト不使用・完全標準機能）**:
  - `<prefix>_Easing Type`（`ADBE Dropdown Control`: `["Linear", "EaseIn", "EaseOut", "EaseInOut"]`）
  - 1D / 2D-Unify / 3D-Unify: `_Min Output`, `_Max Output`（`ADBE Slider Control`）
  - 2D / 3D 個別軸: `_Min Output X/Y/Z`, `_Max Output X/Y/Z`
  - Color (4D): `_Start`, `_End`（`ADBE Color Control`）
- **生成される式（1D/Color共通パターン）**:
  ```javascript
  if (easeType == 1) linear(d, iMin, iMax, outMin, outMax);
  else if (easeType == 2) easeIn(d, iMin, iMax, outMin, outMax);
  else if (easeType == 3) easeOut(d, iMin, iMax, outMin, outMax);
  else ease(d, iMin, iMax, outMin, outMax);
  ```
  - **AEの罠**: AE エクスプレッションに `easeInOut()` は存在せず、`ease()` が In-Out 補間である（v2.1.2 で修正された実例）。
- **実コードの changelog (v2.1.0〜2.1.4) から学べる超重要な最適化知見**:
  1. **`.value` 読み取りによるフリーズ回避**: ライブ音声式が乗ったコンプで `prop.value` を読むと AE が全式グラフを再計算して数秒フリーズする。型判定は **`prop.propertyValueType` と `layer.threeDLayer` のみ** で行う（値に一切触らない）。
  2. **2Dレイヤーの Scale / Anchor Point の罠**: 2Dレイヤーの Scale でも AE は `PropertyValueType.ThreeD`（未使用のZ付き3要素）を返すため、`lyr.threeDLayer === false` なら `"2D"` に降格させる。
  3. **`suspendLayerExpressions(layer)` / `restoreLayerExpressions(suspended)`**: エフェクトを1個追加するたびに AE が同レイヤー上の既存エクスプレッションを再評価して固まるのを防ぐため、構築開始前に再帰的に全 `expressionEnabled = false` にして退避し、`finally` で復元する。
- **凌さんルールとの照合（§5）**:
  - 「拍ごとに揺れ続ける画面は不可、揺れは1曲5〜10回の一瞬だけ」。よって Sync-o-tron のように常時音に連動させ続けるのはNG。使うなら**強拍・サビ頭・ブレイク明けの特定区間だけ閾値ゲート（例: キック強度 > 80 かつ 指定小節内のみ発火）**を掛けてアクセント制御にする。

---

#### ⑤ `BurstMate.jsx` (v2.0.2) — 放射線バースト＆ガイド制御パターン

- **レイヤー構成（3レイヤー）**:
  1. `BURST CTRL`（ShapeLayer、`guideLayer = true`、レンダー非出力）: 擬似エフェクト `StrokeBurst`（matchName: `Pseudo/stroke_burst`）＋ガイド矩形用の `Void`（`Pseudo/IVGD BurstMateVoid`）を搭載。
  2. `Stroke 1`（ShapeLayer、`shy = true`、`BURST CTRL` に親子付け、`startTime = 0.067s` ≒ 2f遅れ）
  3. `Stroke 2`（ShapeLayer、`shy = true`、`BURST CTRL` に親子付け、`startTime = 0s`）
- **シェイプ内部構造と実測パラメータ**:
  - `Shape 1 > Path 1`: 2頂点オープンパスを式で動的生成：
    ```javascript
    var ctrl = thisComp.layer("BURST CTRL");
    var strokeLength = ctrl.effect("StrokeBurst")("Stroke 1 Length");
    var pt = fromComp(ctrl.transform.position);
    var pt1 = [pt[0], pt[1]];
    var pt2 = [pt[0] + strokeLength, pt[1]];
    createPath([pt2, pt1], [], [], false);
    ```
  - `Stroke 1` 初期値: 線幅 `5`、長さ `231.9`、本数（Density）`14`、破線 `Dash 1 = 10, Gap 1 = 30`、先端丸 (`Line Cap = 2`, `Line Join = 2`)。
  - `Stroke 2` 初期値: 線幅 `5`、長さ `151.7`、本数 `7`、破線 `Dash 1 = 20, Gap 1 = 10`、回転オフセット `25°`（式: `Stroke 1 の rotation + Strokes Rotation Ofset`）。
  - `Trim Paths 1`: `Start` と `End` の両方を `100% → 0%`（約0.734秒＝30fpsで約22f）へ動かし、**`Start` のイージング（inInfl 85/100, outInfl 71.7/16.7）と `End` のイージング（inInfl 85/85, outInfl 85/16.7）のわずかな速度差**で「中心から外へ線が伸びながら尻尾が追いかけて消える」バースト運動を作っている！（始点と終点が同じ時刻でも、イージングの非対称性だけで線が伸び縮みする超スマートな技！）
  - `Repeater 1`: `Copies` = Density、`Transform: Repeater > Rotation` = `360 / content("Repeater 1").copies`（Position は `[0,0]` 前提）。
- **おまけの宝石スニペット（スケール不変の線幅式）**:
  - `BURST CTRL` のガイド枠線幅に入っている式（L292）：
    ```javascript
    value / Math.max(length(toComp([0,0]), toComp([0.7071,0.7071])), 0.001);
    ```
  - レイヤーや親ヌルをどれだけ拡大・縮小しても、**画面上の見た目の線幅が常に一定のピクセル数に保たれる**（斜め単位ベクトル `[0.7071, 0.7071]`（長さ1）のコンプ空間長で割るため）。MVの枠線・UIライン部品にそのまま使える！
- **凌さんルールとの照合（§4）**:
  - 「意味のない線・点線・集中線は不可」。`BurstMate` をそのまま万能飾りとして乱発してはならない。使う場合は「閃き・爆発・破裂・星の弾け」など歌詞の意味と直結する強拍1〜2箇所に絞り、色・本数・線幅を曲調に合わせる。

---

#### ⑥ `Rectangulator.jsx` (v2.1.7) — 個別角丸＋9点アンカー＆参照失効対策

- **幾何アルゴリズム（8頂点ベジェ角丸矩形）**:
  - 4隅それぞれに2頂点（計8頂点）を配置し、円弧近似のベジェ接線係数 **`cp = 0.552`**（厳密値 $\frac{4}{3}(\sqrt{2}-1) \approx 0.55228475$）で `createPath(vertices, inTangents, outTangents, true)` を生成。
  - **2段階クランプ安全装置**:
    1. 隣接する角の割合（%）合計が100%を超えないよう抑制（左辺 `tl+bl`, 右辺 `tr+br`, 幅≦高さのとき上辺 `tl+tr`, 下辺 `bl+br`）。
    2. さらにピクセル値で `tl + tr > width` 等のとき `scale = width / (tl + tr)` で比例縮小し、**絶対にパスが自己交差・破綻しない**。
  - 角丸0のときは2頂点を同座標に重ね、接線を `[0,0]` にして鋭角を維持。
- **9点アンカーグリッド＆見た目を動かさない Position 相殺式**:
  - `anchorPoint` 式が `Anchor Point` ドロップダウン（1:左上 〜 5:中央 〜 9:右下）に応じて `[-w,-h]〜[w,h]` を返す。
  - 同時に `position` 式が `[value[0] + off[0], value[1] + off[1]]` を返すことで、**アンカーを切り替えても矩形が画面上で飛ばず、かつ `Position` に普通にキーフレームが打てる**！
  - これにより「左端固定で右へ伸びる帯」「下端固定で上へ開く札」が、サイズスライダー1本のキーフレームだけで完結する。
- **ExtendScript 堅牢設計の核心 — `RefManager` と生成順序**:
  - `layer.applyPreset()` や `vectorsGroup.addProperty()` を呼ぶと、**それ以前に変数へ保持していた AE の Property / PropertyGroup オブジェクト参照がすべて無効化（`Object is invalid`）される**。
  - 対策1: `applyPreset()` を**最優先で先に行い**、その後にシェイプグループを構築する。
  - 対策2: `RefManager.store(obj)` で「コンプ名/Index → レイヤー名/Index → プロパティ階層（name/matchName/index）」の**パス記述子（プレーンJSON）**として保存し、使う直前に `RefManager.resolve()` でフレッシュな参照を取り直す。
  - 対策3: `addProperty` の連続追加後は親グループをルートから再取得し、`childByMatch()` でインデックス走査して子プロパティを取る。

---

#### ⑦ その他 MV 制作・部品基盤にすぐ役立つ 4スクリプトの設計要点

1. **`Controllerizer.jsx` (v1.0.0)**:
   - 複数レイヤーの選択プロパティを1枚の `Controller Null` に集約し、型に応じて `Slider / Angle / Point / 3D Point / Color` を自動生成して初期値をコピー（値が飛ばない）、`<Layer> || <Prop>` 命名で式リンク。
   - **流用**: カット単位の「演出パラメータ一括調整ヌル」を自動生成するヘルパーの原型。
2. **`Linearizer.jsx` (v1.5.8)**:
   - 複数キーフレーム（**シェイプ/マスクの Path キーフレーム含む！**）を持つプロパティを、別スライダー（0〜100等）1本でリマップ駆動する式を自動生成。
   - 注目点: Shape Path は頂点座標を焼き込まず `thisProperty.points(t)` / `inTangents(t)` / `outTangents(t)` を元のキー時刻でサンプリングするため、元キーを編集しても追従する。Hold キー区間も保持。ES3 用の `serializeForExpression()` 実装もそのまま流用可。
3. **`ChromaBlenderizer.jsx` (v2.3.1)**:
   - 選択した複数の Color プロパティに対し、Start〜End カラーを **HSB 色相環の最短経路** で線形補間／ランダム配布。
   - **流用**: 008 SonduckFilm の **Color Stepping（行ごと・塊ごとの明暗グラデーション階段）** を自動構築するアルゴリズムにそのまま使える。
4. **`PathMaster.jsx` (v2.0.2) & `KeyCloneMatic.jsx` (v2.0.1)**:
   - `PathMaster`: レイヤーマーカーのコメントに `Animation Easing: 0.42,0,0.58,1 || Segment 20 - 75% || Ping-Pong` と記述し、式内部のニュートン法 Cubic-Bezier ソルバでパス上移動させる設計（**マーカーをタイムライン直結のパラメータUIにする思想**）。
   - `KeyCloneMatic`: `Keyframe(prop, idx)` で値・前後補間・Temporal Ease・Spatial Tangents・Roving・Label を丸ごと退避して任意時刻へ完全複製するヘルパー実装。

---

### 4.4 IVG Toolkit から抽出した「AE ExtendScript 実践設計パターン & 罠回避 10ヶ条」

我々の `mv-workflow`（JIZURA / 新AE自動組み立てスクリプト）を構築する際、そのまま開発規約として採用すべき実戦知見。

1. **擬似エフェクトの MatchName は必ず独自名前空間で一意にする**:
   - Pseudo Effect Maker の既定 `"Pseudo/PEM Matchname"` を複数部品で使い回すと、AE は1セッションに1定義しか保持しないため後発スクリプトが先発リグを破壊する（`"effect control conversion required"` エラー）。必ず `"Pseudo/MVJZ_<ComponentName>"` にする（IVG v2.0.2 / v1.1.3 / v2.1.7 の一斉修正の教訓）。
   - そもそも自動生成パイプラインでは、擬似エフェクトに頼らず**標準エフェクト（Slider / Point / Color / Checkbox / Dropdown Control）をレイヤー先頭に整理命名して積む**方が、環境依存（`Allow Scripts to Write Files` 権限や一時 `.ffx` 書き出し）がなく圧倒的に堅牢。
2. **`applyPreset()` / `addProperty()` のたびに既存プロパティ参照は無効化される**:
   - 構造変更（追加・削除・プリセット適用）のあとに古い変数へアクセスしない。パスで再取得するか `RefManager` パターンを使う。
3. **大量のエクスプレッション生成前に既存式を一時停止する**:
   - `suspendLayerExpressions(layer)` → エフェクト・式構築 → `finally { restoreLayerExpressions(suspended); }`。複雑な音声連動や `sourceRectAtTime` 連鎖による構築フリーズを根絶できる。
4. **型判定で `.value` やテスト式プローブを使わず `propertyValueType` を見る**:
   - 特に 2D レイヤーの `Scale` / `Anchor Point` は `PropertyValueType.ThreeD` を返すため `layer.threeDLayer === false` で 2D 補正する。
5. **ES3 厳格準拠を徹底する**:
   - ExtendScript には `Array.prototype.indexOf`, `Array.isArray`, `JSON.stringify`, `String.prototype.trim`, `let/const`, アロー関数、オブジェクト末尾カンマが**一切存在しない**。小さなポリフィル関数（`indexOf`, `isArray`, `serializeForExpression`）をコアに常備する。
6. **UndoGroup の開始前に全ガードを終わらせ、`try...finally` で確実に閉じる**:
   - `beginUndoGroup()` の中で `alert(); return;` すると Undo スタックが壊れる。必ず入力チェック完了後に `beginUndoGroup()` し、`finally { app.endUndoGroup(); }` で閉じる。
7. **タイムラインの選択状態（`selectedKeys` 等）は `addProperty()` 前に退避する**:
   - エフェクト追加は選択状態を上書きするため、先にキー時刻や選択プロパティ情報を配列へ抜いておく。
8. **Dropdown Control の項目設定は戻り値から親エフェクト名を変更する**:
   - `var fx = layer.Effects.addProperty("ADBE Dropdown Control"); var p = fx.property(1).setPropertyParameters(["A","B"]); p.propertyGroup(1).name = "MyMenu";`（`setPropertyParameters` が元の `fx` 参照を無効化するため、戻り値経由でリネームするのが AE 公式の安全な作法）。
9. **擬似エフェクト／パラメータ名の長さ上限（約31文字）と空白に注意**:
   - 長すぎる名前は AE が切り詰めるため、簡潔な ASCII 名に統一する。
10. **AE 起動前の静的チェック導入**:
    - IVG の `tools/ae-test-harness` に倣い、Node.js（`acorn` `ecmaVersion: 3`）で `.jsx` の ES3 構文チェックを送信前ゲートに入れる。

---

## 5. 022: `aeft.jsx`（`chvndler/aeft.jsx`）— 部品ライブラリ設計の参考

- **出典**: chvndler / `https://github.com/chvndler/aeft.jsx`（2021-12-16作成）
- **利用条件**: **要確認**（GitHub リポジトリ表示は MIT だが README 末尾は ISC と表記が矛盾しているため、本バッチではダウンロード保留。構造思想の参照のみ）。

### 5.1 ディレクトリ設計と「1ファイル1スニペット」思想

```text
aeft.jsx/
└── src/
    ├── expressions/             # AEの式欄にそのまま貼れる小粒スニペット（1ファイル1機能）
    │   ├── color/               # 色変換・補間・コントラスト
    │   ├── controllers/         # コントローラ連携
    │   │   └── velocity-driven/ # 速度連動（バウンス・慣性・追従など）
    │   ├── counters/            # カウンター・数値フォーマット
    │   ├── datetime/            # 日時表示
    │   ├── keyframes/           # キーフレーム操作・ループ・補間
    │   ├── layout/              # sourceRectAtTime・自動整列・余白計算
    │   └── text/                # タイプオン・文字切替・スタイル制御
    ├── scripts/                 # ScriptUI / 自動化ユーティリティ
    └── lib/                     # 共通ヘルパー・テンプレート
```

### 5.2 我々の `mv-workflow` 部品ライブラリ設計への応用

現状の `mvjz_core.jsx` のような単一巨大ファイルに全式を直書きすると、テスト・再利用・部分改善が困難になる。`aeft.jsx`（分類・粒度）＋ `IVG Toolkit`（ES3準拠・擬似/標準コントローラ集約・テストハーネス）を掛け合わせた推奨構成：

- **式テンプレートを機能別フォルダに分離**（例: `pc/autopilot/mv/ae/expr/{layout,motion,text,transition,texture,audio}/`）し、1ファイル1関数（パラメータ名を先頭コメントで宣言）。
- **ExtendScript 側では「コントローラ構築」と「式適用」を分離**:
  - どの部品も **1レイヤー1制御グループ（名前プレフィックス統一）** にパラメータを集め、式側はレイヤー内の相対参照（`thisLayer` / `parent`）を原則とする（`SubtitleForge` のような固定レイヤー名ハードコードを避け、同コンプ内で何個でも複製可能にする）。

---

## 6. 023 & 024: フォント素材 2種（Dela Gothic One / Shippori Mincho B1）

### 6.1 実ファイル検証結果とワークスペース既存配置

両フォントとも **SIL Open Font License 1.1（OFL 1.1）確認済み**（商用利用・映像埋め込み・アウトライン化・作字加工すべて可。フォントファイル単体の販売のみ不可）。
さらにワークスペースの `フォント\` フォルダとバイト単位で照合した結果、**全6ファイルともすでに配置済み（完全同一サイズ）**であることを確認した。

| ID | フォント名 | 学習素材フォルダ内ファイル | サイズ (Bytes) | 既存 `フォント\` フォルダ内の一致ファイル |
|---|---|---|---|---|
| **023** | **Dela Gothic One** (artakana) | `DelaGothicOne-Regular.ttf` | 2,508,848 | `フォント\2_和文_ゴシック・ディスプレイ\DelaGothicOne-Regular.ttf`（同一） |
| **024** | **Shippori Mincho B1** (FONTDASU) | `ShipporiMinchoB1-Regular.ttf` | 15,230,032 | `フォント\6_追加20261119\Shippori Mincho B1\ShipporiMinchoB1-Regular.ttf`（同一） |
| **024** | 〃 | `ShipporiMinchoB1-Medium.ttf` | 15,185,140 | `…\ShipporiMinchoB1-Medium.ttf`（同一） |
| **024** | 〃 | `ShipporiMinchoB1-SemiBold.ttf` | 15,160,536 | `…\ShipporiMinchoB1-SemiBold.ttf`（同一） |
| **024** | 〃 | `ShipporiMinchoB1-Bold.ttf` | 15,088,960 | `…\ShipporiMinchoB1-Bold.ttf`（同一） |
| **024** | 〃 | `ShipporiMinchoB1-ExtraBold.ttf` | 15,088,060 | `…\ShipporiMinchoB1-ExtraBold.ttf`（同一） |

（※参考: 既存フォルダ `1_和文_明朝・筆・アンチック\` には姉妹書体 `ShipporiAntiqueB1-Regular.ttf` も存在する）

### 6.2 書体特性と MV 制作での具体的運用ガイド（凌さんルール準拠）

凌さんの鉄則（`01_決まりごとと好み.md` §4）：
- **「書体は曲全体で統一し、変化は大きさ・変形・入り方でつける（サビで急に別書体へ替えない）」**
- **「大きさは2段（本文は画面高の3〜5% ≒ 32〜54px、雨粒では本文72px・縦書き66px、強調語は40〜100% ≒ 430〜1080px）で中間を作らない。漢字は大、かなは小」**

#### 023: Dela Gothic One（極太・平体寄りディスプレイゴシック）
- **造形の性格**: 圧倒的なストローク幅と横長気味の安定感、極端に狭いふところ（白い抜き）。
- **適した曲・用途**:
  - ロック・アップテンポ・攻撃的／ポップ寄りの文字PV全体書体、またはタイトル・作字の下地。
  - アウトライン化（シェイプ化）して `Stroke` 抜き文字・電撃テキスト・カットイン巨大文字（画面高40〜100%）にしたとき最も映える。
- **注意点（罠）**:
  - 画数の多い漢字（「鬱」「薔薇」など）を小サイズ（34〜60px）で組むと黒く潰れやすい。本文に使う場合は **72px 以上**＋やや広めのトラッキング（`+20〜+60`）を確保するか、曲全体のメイン書体として使うなら画数が潰れないか必ず実フレーム確認する。
  - 1ウェイト（Regular＝極太のみ）なので、強弱は**サイズ2段差・長体/斜体・文字間・不透明度/色段替え**でつける。

#### 024: Shippori Mincho B1（しっぽり明朝 B1・5ウェイト・縦書き対応）
- **造形の性格**: 東京築地活版製造所の五号明朝体をベースにした、品格とわずかな温かみ・滲み感を持つオールド系明朝。「B1」版は通常版より漢字の骨格にわずかな強さ（ボールド寄り設計）があり、映像上で細線が痩せにくい。
- **適した曲・用途**:
  - バラード、和風、ゴシック、叙情系（『雨粒パレード』『黒薔薇ノ契リ』『神様のコレクション』系統）の**曲全体統一書体として最有力**。
  - **5ウェイト揃っている最大の強み**: 凌さんの「1曲1書体統一」ルールを厳守したまま、**本文は `Medium / SemiBold`（66〜72px）、サビ強調語・漢字主役は `Bold / ExtraBold`（400px〜）**とウェイト差＋サイズ差を併用でき、統一感と迫力を両立できる。
  - OpenType 縦書き（`vert` / `vrt2`）対応のため、縦書き歌詞・短冊・原稿用紙風の入れ物でも句読点・長音「ー」・括弧が正しく組まれる。
- **注意点（AEでの縦書き時）**:
  - AE のテキストレイヤーは横書き／縦書きで `sourceRectAtTime()` の `top / left` 原点が変わるため、019 の箱式では必ず `r.left + r.width/2` と `r.top + r.height/2` の両方を使うこと。

---

## 7. 025: Paper 001（ambientCG / CC0 1.0）— 実測データと正しい AE/Blender 合成レシピ

- **出典**: ambientCG / `https://ambientcg.com/view?id=Paper001`（2018-01-20公開）
- **ライセンス**: **CC0 1.0（パブリックドメイン・確認済み）** — 商用・非商用制限なし、クレジット不要、改変・組み込み自由。

### 7.1 ZIP同梱全10ファイル一覧と画像実測データ

`Paper001_2K-JPG.zip` を展開し、全画像マップの解像度・平均RGB・輝度統計（16pxサンプリング）を実測した。

| ファイル名 | 種別 | 解像度 (px) | サイズ | 平均 RGB | 輝度 min / max / mean / std | 主な用途 |
|---|---|---|---|---|---|---|
| `Paper001_2K-JPG_Color.jpg` | アルベド（色） | **2048 × 1201** | 1,380.4 KB | `244, 243, 242` | `221.7 / 254.8 / 243.6 / 3.3` | 紙の色・微細な繊維模様（AE標準乗算／Blender Base Color） |
| `Paper001_2K-JPG_Displacement.jpg` | 変位（凹凸高さ） | **2048 × 1201** | 1,893.8 KB | `151, 151, 151` | `0.0 / 247.0 / 152.1 / 26.9` | AE `Displacement Map`・`Texturize`・50%グレー補正後の `Soft Light` / Blender Displacement |
| `Paper001_2K-JPG_Roughness.jpg` | 粗さ | **2048 × 1201** | 1,685.8 KB | `161, 161, 161` | `102.0 / 254.0 / 160.9 / 16.7` | Blender Roughness / AE 質感バリエーション |
| `Paper001_2K-JPG_NormalGL.jpg` | 法線（OpenGL） | **2048 × 1201** | 4,790.5 KB | `127, 129, 252` | — | **Blender 標準の Normal Map（Y+上）** |
| `Paper001_2K-JPG_NormalDX.jpg` | 法線（DirectX） | **2048 × 1201** | 4,786.5 KB | `127, 126, 252` | — | DirectX系ソフト用（Y反転。Blenderでは使わない） |
| `Paper001.png` | プレビュー | 512 × 512 | 204.5 KB | `132, 129, 125` | — | サムネイル確認用 |
| `Paper001_2K-JPG.blend` | Blender マテリアル | — | 1,072.8 KB | — | — | Blender へ Append して即使用可 |
| `Paper001_2K-JPG.usdc` / `.mtlx` / `.tres` | USD / MaterialX / Godot | — | 0.8〜2.8 KB | — | — | 他3Dツール連携用 |

### 7.2 実測から判明した2つの超重要事実

1. **解像度が `2048 × 1201`（アスペクト比 1.705:1 ≒ 16:9）である**:
   - 正方形（2048×2048）ではなく横長なので、**1920 × 1080（Full HD）コンプに対して等倍（Scale 100%）のまま上下左右に余裕を持って全面カバーできる**（余剰マージン: 横 128px＝片側64px、縦 121px＝片側60.5px）。
   - したがって **拡大によるボケゼロで、±60px 以内のオフセット移動や左右/上下反転による「コマ打ち紙目揺らぎ」が組める**！
2. **`Color.jpg` は「平均輝度 243.6、標準偏差 3.3」の極めて淡い白紙である**:
   - 輝度レンジが `222〜255` に密集している。
   - **【罠1】`Color.jpg` をそのまま `スクリーン（Screen）` にすると画面が真っ白に飛ぶ**（`meta.md` に「Multiply/Screenで敷く」とあるが、そのまま Screen は厳禁！ 暗い背景に Screen で乗せたいなら必ず `反転（Invert）` してから使うこと）。
   - **【罠2】`Color.jpg` をそのまま `オーバーレイ（Overlay）` / `ソフトライト（Soft Light）` にすると、平均輝度 243.6 ≫ 128 のため画面全体が白っぽく持ち上がり、暗部の締まりと白文字コントラストが死ぬ**。
   - **【罠3】`Color.jpg` をそのまま `乗算（Multiply）` で不透明度 20〜30% にすると、`std = 3.3` のため紙目が肉眼でほぼ消えてしまう**（乗算100%でも元の明るさの約95.5%にしかならない）。

### 7.3 After Effects での正しい重ね方 4レシピ（実測値ベース）

すべて **最上位（または歌詞より1つ下）のレイヤー** に `Paper001_2K-JPG_Color.jpg` または `Displacement.jpg` を Scale `100%` で配置する。

#### レシピ A：明るい画面・標準の紙質感（最も安全・上品）
- **使用マップ**: `Paper001_2K-JPG_Color.jpg`
- **描画モード**: `乗算（Multiply）`
- **エフェクト（任意・紙目を少し立たせたい場合）**: `レベル（Levels）` の `入力黒（Input Black）` を `0 → 180〜210`、`入力白（Input White）` を `255 → 252` に詰める（元の繊維の明暗差を広げる）。
- **不透明度**: Levels なしなら **`70〜100%`**、Levels で強調した場合は **`25〜45%`**。
- **効果**: 画面の明るさをほぼ落とさず（3〜6%低下程度）、上質な画用紙の繊維が均一に乗る。

#### レシピ B：暗い画面・『黒薔薇ノ契リ』系の紙質感（白飛び・黒潰れ回避）
- **方法 B-1（立体繊維・推奨）**:
  - **使用マップ**: `Paper001_2K-JPG_Displacement.jpg`（`mean = 152.1, std = 26.9`）
  - **エフェクト**: `レベル（Levels）` で `ガンマ（Gamma）` を **`0.78〜0.82`** 付近に下げて平均輝度を 128（50%グレー）へ合わせる。
  - **描画モード**: `ソフトライト（Soft Light）`（強めるなら `オーバーレイ（Overlay）`）
  - **不透明度**: **`12〜25%`**
  - **効果**: 画面全体の平均明るさを一切変えず、暗部にも明部にも自然な紙の凹凸感だけが乗る。
- **方法 B-2（白繊維を淡く浮かせる Screen 版）**:
  - **使用マップ**: `Paper001_2K-JPG_Color.jpg`
  - **エフェクト**: `反転（Invert）`（平均輝度が `255 - 243.6 = 11.4` のほぼ黒になる！）→ 必要に応じて `レベル（Levels）` で `入力黒 = 5〜8`、`入力白 = 35〜50` に調整。
  - **描画モード**: `スクリーン（Screen）`
  - **不透明度**: **`10〜20%`**（上げすぎると「白い粉」に見えて凌さんNGになるため控えめに！）。

#### レシピ C：印刷インクのにじみ・紙の凹凸歪み（文字・イラストに物理感）
- **使用マップ**: `Paper001_2K-JPG_Displacement.jpg`（非表示レイヤーとして配置）
- **適用先**: 文字レイヤーまたは調整レイヤーに `置き換えマップ（Displacement Map）`
  - `置き換えマップレイヤー`: `Paper001_2K-JPG_Displacement.jpg`（ソース）
  - `水平置き換え` / `垂直置き換え`: `輝度（Luminance）`
  - `最大水平変位` / `最大垂直変位`: **`1.0〜2.5` px**（文字が読みにくくなる 4px 以上は禁止）
- **効果**: ベクター文字のデジタルすぎる直線エッジに、紙の繊維に沿ったごく微細な手刷り感が出る。

#### レシピ D：コマ打ち紙目揺らぎ（ストップモーション／手描き風MV向け）
- `Paper001_2K-JPG_Color.jpg` または `Displacement.jpg` の **Position** と **Scale** に以下の式を設定（`2048×1201` の余剰マージン `±60px` の範囲内に収めるため、画面端に隙間が空く事故が起きない！）：
```javascript
// Position（8fpsコマ打ちで±55px以内をランダムシフト）
posterizeTime(8);
var c = [thisComp.width / 2, thisComp.height / 2];
[c[0] + random(-55, 55), c[1] + random(-55, 55)];
```
```javascript
// Scale（同じ8fpsで100%または左右/上下反転の4パターンを切替 → 繰り返し感を完全消去）
posterizeTime(8);
var sx = (random() > 0.5) ? 100 : -100;
var sy = (random() > 0.5) ? 100 : -100;
[sx, sy];
```
> **注意（凌さんルール §3・§5）**: 紙テクスチャレイヤーは「文字の視認性・コントラスト」を下げないよう、必ず最終書き出し前に `qa_contrast.py` / コマ送り確認を通すこと。文字を完全にクッキリ読ませたい場合は、紙レイヤーを**背景イラストと文字の間**に置くか、文字の上に乗せる場合は `Multiply` かつ不透明度を控えめにする。

### 7.4 Blender（EEVEE / Cycles）での接続方法

1. `Image Texture` × 3 を配置：
   - `Paper001_2K-JPG_Color.jpg`（Color Space: `sRGB`）→ `Principled BSDF > Base Color`
   - `Paper001_2K-JPG_Roughness.jpg`（Color Space: `Non-Color`）→ `Principled BSDF > Roughness`
   - `Paper001_2K-JPG_NormalGL.jpg`（Color Space: `Non-Color`、**※DXではなく必ずGLを使用**）→ `Normal Map`（Strength `0.15〜0.4`）→ `Principled BSDF > Normal`
2. 立体変位が必要な場合のみ `Paper001_2K-JPG_Displacement.jpg`（`Non-Color`）→ `Displacement` ノード → `Material Output > Displacement`（Cycles または高分割メッシュ時）。
3. あるいは同梱の `Paper001_2K-JPG.blend` からマテリアルをそのまま Append する。

---

## 8. 総括：MV制作・部品ライブラリ実装への設計アクション（`learn_20261203_01_parts.md` 補強版）

018〜025の精読と実コード解析の結果、既存 `learn_20261203_01_parts.md` の最優先部品について、**ExtendScript 自動化でそのまま実装できるパラメータ設計**と**自動化ハードル（手動必須箇所）**を以下に確定する。

| 部品名 | 根拠素材 | 差し替え可能パラメータ設計（1制御グループ集約） | ExtendScript 自動化可否とハードル |
|---|---|---|---|
| **1. 動的追従テキスト箱・帯 (`mv_textbox`)** | 019, 021 (`SubtitleForge`, `Rectangulator`) | `targetLayer`（親参照推奨）, `padX`, `padY`, `fixedHeight`(0=自動), `roundness`（または4角個別 `tl/tr/br/bl`）, `anchorMode`(1〜9), `fillColor`, `fillOpacity`, `hideWhenEmpty` | **完全自動化可**。`SubtitleForge` の `t.left` 抜けバグを修正し、親子付け＋`parent.sourceRectAtTime(time,false)` を使えば同コンプ内で無限複製可能。 |
| **2. 速度連続バウンス／オーバーシュート (`mv_elastic`)** | 020, 021 (`Elast-o-matic`) | `mode`(`overshoot`/`bounce`), `freq`, `decay`, `gain`(中立1.0), `maxDuration`, `elasticity`, `gravity`, `nMax`, `keyFilterTimes`（特定キーのみ発火）, `preset`(`Snap`/`Pop`/`Heavy`/`Drop`) | **完全自動化可**。ただし**着地キーのイン側補間を Linear（または初速が残るグラフ）に自動設定する処理**をセットにしないと Easy Ease で無反応になる。 |
| **3. 歌詞ブロック内 強調語ハイライト (`mv_word_highlight`)** | 021 (`TextMate`), 020 (Expression Selector) | `searchTerm`（または開始/終了文字index）, `fillColor`, `scaleOffset`, `trackingOffset`, `delayMode`(`none`/`seq`/`random`), `inTime` | **完全自動化可**。`TextMate` の `\r` カウント補正をそのまま流用し、Range Selector 単位=Index (`2`) で対象語のみ抽出。 |
| **4. 紙質感オーバーレイ部品 (`mv_paper_overlay`)** | 025 (`Paper001`) | `mode`(`light_multiply`/`dark_softlight`/`dark_screen`/`displace`), `opacity`, `contrastBoost`, `jitterFps`(0=静止 / 6〜8=コマ打ち), `jitterPx`(上限55px) | **完全自動化可**。`2048×1201` 前提で1920×1080を等倍カバー。`Color` の低コントラスト（std 3.3）と高平均輝度（243.6）を前提にモード別 Levels 補正を自動同梱する。 |
| **5. 音声・拍同期アクセント (`mv_beat_react`)** | 021 (`Sync-o-tron`) | `driverLayer`（Audio Amplitude or Python出力Null）, `iMin`, `iMax`, `outMin`, `outMax`, `easeType`(1〜4), `gateActiveWindows`（発火許可区間リスト） | **完全自動化可**。構築前に `suspendLayerExpressions()` を必ず噛ませてフリーズ防止。凌さんルール準拠で常時揺らし禁止・区間ゲート必須。 |
| **6. ゆっくりイージング階層テンプレート (`mv_slow_ease_rig`)** | 018 (`rococo`), 021 (`Linearizer`, `Controllerizer`) | `mainDuration`(既定 1s+5f = 35f@30fps), `inInfluence`(85〜95), `outInfluence`(15〜25), `driftNullAmp`, `blendLayerStyle` | **半自動（一部手動確認要）**。1文字分解→プリコンプ→ヌル親付け→`KeyframeEase` 適用はスクリプト化可能だが、曲の息遣いに合わせた最終的な速度グラフの微調整と視認性チェックは目視・コマ確認が必須。 |
| **7. 放射線バースト飾り (`mv_burst`)** | 021 (`BurstMate`) | `color1/2`, `width1/2`, `length1/2`, `density1/2`, `dash1/2`, `gap1/2`, `rotOffset`, `trimDuration` | **完全自動化可**（`BurstMate` MITコードから擬似エフェクトを標準 Slider/Color/Angle Control へ置換して流用）。ただし意味のない集中線として乱用しない演出判断は人間／演出設計側で管理。 |
| **8. 基盤共通モジュール (`mv_es3_utils`)** | 021 (`RefManager`, `PropQuery`, `ae-test-harness`), 022 (`aeft.jsx`) | `RefManager`, `suspend/restoreExpressions`, `getPropTypeSafe`, `es3Serialize`, `acorn ES3 lint` | **即導入推奨**。全スクリプトの安定性・保守性を底上げする土台。 |
