# 第2回学習素材 詳細リファレンス：記事・コード・素材 8件（018〜025）

- 作成日: 2026-12-03
- 対象: `C:\Users\user\Videos\MV制作\学習素材\20261203_02\` の 018〜025（記事・コード5件、素材3件）
- 参照した既存知識・制作ルール・実コード:
  - `引き継ぎ_20261203\01_決まりごとと好み.md`（凌さんの制作ルール）
  - `引き継ぎ_20261203\02_制作環境とパイプライン.md`（AE 25.6 日本語UI・常駐ランナー環境）
  - `引き継ぎ_20261203\knowledge\learn_20261203_02_techniques.md` / `learn_20261203_02_parts.md`
  - `mv-workflow\docs\learning_gemini\batch01\articles_assets_018_025.md`（第1回：IVG Toolkit 等の役割分担比較用）
  - `mv-workflow\pc\autopilot\mv\ae\mvae.jsx` / `build_shots.jsx` / `build_kinetic.jsx`
- 目的: After Effects（25.6 日本語UI）および `mvae.jsx` / `build_kinetic.jsx` 部品ライブラリへそのまま移植・再現・パラメータ部品化できる水準で、実コード・数式・`.ffx` 内部構造・実測データ・既存バグと回避策を整理する。

---

## 0. 対象8件の総覧マトリクス

| ID | 素材名 | 種別 | ライセンス / 取扱 | 手元実ファイル・検証内容 | 実制作・部品化での中核価値 |
|---|---|---|---|---|---|
| **018** | Text Breakup Advanced (`workbench.tv`) | Web記事・式 | 要確認（学習・設計応用のみ、再配布不可） | `meta.md` ＋ Web検索確認 | 1つのアニメーターを複製＆末尾1文字リネームするだけで別スライダー群に自動接続する設計（`propertyGroup(3)`） |
| **019** | ボカロ・歌ってみた系MV制作フロー（無印かげひと） | note記事 | 要確認（参照・学習のみ、転載不可） | `meta.md` ＋ Web検索確認 | 1枚絵MVの工程全体（STEP1〜5）、Vコンテ移行基準（10枚/50カット超）、書き出し1分〜12時間逆算 |
| **020** | GG分解（γしめぢ / 解説 NEXTist） | スクリプト紹介 | **再配布・改造禁止**（個人利用可・DLは配布元から） | `meta.md` ＋ Web検索確認 | テキストを1クリックでシェイプ分解（5モード＋アンカー中央＋プリコンプ）。手動文字PV制作の定番前処理 |
| **021** | `AE_ExpressionLoader` (`AlexOliveiraaDev`) | GitHub / `.jsx` | **MIT License（確認済）** | `AE_ExpressionLoader-main.zip` を展開し全283行を精読 | `{{var}}` テンプレート付き `.txt` 式ライブラリを手動UIから即時適用。4箇所のバグ修正と `mvae.jsx` 共有設計 |
| **022** | `After-Effects-Fun` (`MysteryPancake`) | GitHub / 式・`.ffx`・`.jsx` | **MIT License（確認済）** | `After-Effects-Fun.zip` を展開し全43式・8 `.ffx`（バイナリ解析）・6 `.jsx` を精読 | 30種イージング・物理Spring・滑らか乱数・偏りWiggle・時間リマップ・1レイヤー背景箱 `.ffx` の即戦力資産 |
| **023** | Header Ornament For Weddings (`SVG Repo`) | SVG素材 | **CC0（アイテム単位確認済）** | HTTP 402でDL不可のためリンクのみ | タイトルカード・歌詞ブロック区切り飾りの考え方と、無意味な飾り線NGルールとの境界 |
| **024** | Free Light Leaks 12本 (`Clipabay`) | MP4オーバーレイ×12 | **CC0 1.0（確認済）** | `clipabay-free-light-leaks.zip` 展開、`ffprobe` 全12本＋`signalstats`＋2本直接視聴＋一覧画像確認 | H.264 1920×1080/30fps/4秒/無音。両端フレームYAVG=16.0（純黒）の実測確認と `Screen` 合成レシピ |
| **025** | Zen Maru Gothic (`Yoshimichi Ohira`) | TTFフォント×5 | **SIL OFL 1.1（確認済）** | 5ウェイト実測＋Windows実環境MD5照合 | **Windows 11（`HKCU` ユーザーフォント）へ既に5書体ともインストール済み**を確認。ポップ系曲の統一書体第3軸 |

---

## 1. 018: Text Breakup Advanced（Joe Clay / workbench.tv）

- **出典**: Joe Clay (`workbench.tv`) / `https://workbench.tv/blog/2018-04-09_TextBreakupAdvanced`（2018-04-09）
- **利用条件**: ライセンス明示なし（要確認）。考え方の学習と自作式への応用に留め、記事コードのそのままの再配布はしない（プロジェクトファイルは有料配布のため未取得）。

### 1.1 原典の仕組み・レイヤー構成・エクスプレッション

1つのテキストレイヤーに複数の制御スライダー群（末尾 `A`, `B`, `C`...）と、同名の末尾を持つテキストアニメーター群を対応させ、**エクスプレッションセレクター（Expression Selector）の「量（Amount）」**だけで文字ごとの位置・回転・スケール等のバラけ方を制御する設計。

#### レイヤー構成（1レイヤー完結）
- **エフェクト（`ADBE Effect Parade`）** — グループごとに3つのスライダー（`ADBE Slider Control`）を並べる：
  - `Slide A`（進行度 `0 → 1` にキーフレーム）
  - `Frame Delay A`（1文字あたりの遅延フレーム数、例: `1`〜`3`）
  - `Random Seed A`（乱数シード基準値、例: `0`）
  - （2系統目を足す場合は `Slide B`, `Frame Delay B`, `Random Seed B` を追加）
- **テキスト ＞ アニメーター**:
  - アニメーター名を `Animator A`（あるいは `Slide A` など**末尾1文字がグループ識別子になる名前**）に変更。
  - アニメータープロパティ例: `位置（Position）` に `[200, 200]`（X・Yそれぞれ最大変位量）。
  - 既定の `範囲セレクター 1（Range Selector 1）` は削除し、代わりに **エクスプレッションセレクター（Expression Selector / `ADBE Text Expressible Selector`）** を追加。
  - セレクター ＞ 詳細（`ADBE Text Expressible Selector` 内 `Based On`）は `文字（Characters）`（デフォルト）。

#### エクスプレッション（Expression Selector ＞ `量 / Amount`）
```javascript
group = thisProperty.propertyGroup(3).name.slice(-1);
amt = effect("Slide " + group)("Slider");
d = effect("Frame Delay " + group)("Slider");
seed = effect("Random Seed " + group)("Slider") + textIndex;
d = textIndex * d * thisComp.frameDuration;
amt = amt.valueAtTime(time - d);
seedRandom(seed, true);
amp = random(0, 100) * amt;
if (random(0, 1) > 0.5) {
    [amp, 0, 0];
} else {
    [0, amp, 0];
}
```

### 1.2 技術的解説と実制作で踏む4つの罠（改修版スニペット付き）

1. **`thisProperty.propertyGroup(3).name` の階層構造と日本語AE対応**:
   - `Amount`（`ADBE Text Expressible Amount`）から見て：
     - `propertyGroup(1)` ＝ `Expression Selector 1`
     - `propertyGroup(2)` ＝ `セレクター / Selectors`（`ADBE Text Selectors`）
     - `propertyGroup(3)` ＝ `Animator A`（`ADBE Text Animator`）
   - `.name` はユーザーが変更したアニメーター名を参照するため、**日本語UIでも英語UIでも関係なく同じ式が動く**。
   - **罠**: アニメーターを `Ctrl+D` で複製して `Animator B` にリネームした直後は、AEが名前変更を自動トリガーせず古い名前キャッシュや未評価エラーが残ることがある。手順通り**リネーム後に式を一度オフ→オン**（またはスクリプト側でリネーム後に `expression` を再代入）する必要がある。
2. **`textIndex` は 1始まり（`1..textTotal`）の罠**:
   - 原典の `d = textIndex * d * thisComp.frameDuration;` だと、**1文字目（`textIndex = 1`）も `d` フレーム遅れて動き出す**。歌詞の頭を声にピタリと合わせるMV用途では **`(textIndex - 1)`** にしないと1文字目が遅れる。
3. **2Dテキスト vs 3Dテキストと Amount の次元**:
   - `Expression Selector` の `Amount` は常に3次元配列 `[x%, y%, z%]`（または単一数値 `%`）を受け付ける。
   - `random(0, 100) * amt` は `amt = 0..1` を前提としている。100分率（`0..100`）でキーを打ちたい場合は `* (amt / 100)` にする。また、ランダム方向を正負両側（上下左右散らし）にするなら `random(-100, 100)` を使う。
4. **`effect("Slide " + group)("Slider")` の日本語UI安全性**:
   - スライダーエフェクトのパラメータ `"Slider"` は、日本語AEでも `"スライダー"` ではなく英語名 `"Slider"` またはインデックス `(1)` で参照可能だが、より安全を期すなら `effect("Slide " + group)(1)` のようにインデックス指定にすると多言語完全互換になる。

#### 部品化向け：MV対応 改良版式（1文字目遅延ゼロ・負方向対応・安全版）
```javascript
var animName = thisProperty.propertyGroup(3).name;
var group = animName.slice(-1);
var amtProp = effect("Slide " + group)(1);
var delayFrames = effect("Frame Delay " + group)(1).value;
var seedBase = effect("Random Seed " + group)(1).value;

var delaySec = (textIndex - 1) * delayFrames * thisComp.frameDuration;
var amt = amtProp.valueAtTime(time - delaySec); // 0〜1 想定

seedRandom(seedBase + textIndex, true);
var sign = (random(0, 1) > 0.5) ? 1 : -1;
var amp = random(30, 100) * sign * amt;

if (random(0, 1) > 0.5) {
    [amp, 0, 0];
} else {
    [0, amp, 0];
}
```

### 1.3 凌さんの制作ルール（`01_決まりごとと好み.md`）との照合

- **盗むべき点**:
  - **「設定値のスライダー集約＋命名規約で無限複製可能にする」設計思想**。第1回 `021 SubtitleForge` の固定レイヤー名ハードコードを回避し、複数アニメーターを独立調整できる。
  - **1テキストレイヤーを分解せずに文字単位の散らし・着地が作れる**ため、後述 `020 GG分解` や `MV.splitText` ほどレイヤー数を爆発させずに済む（メモリ不足クラッシュ対策にも有利）。
- **マネしてはいけない注意点（§2・§5）**:
  - **通常の歌詞画面で1文字ずつ散らして出してはいけない**（「普通の歌詞画面は声の0.06秒前にまとめて一括出し」が鉄則）。使うのは**サビの文字PV見せ場**に限定する。
  - 暗い曲では `Scale` 伸縮やポップな飛び込みと組み合わせず、横流れ（X軸のみ）・不透明度フェード（`Opacity = 0` をアニメーターに足し、Amount で時間差フェード）など伸び縮みしない動きに限定する。

---

## 2. 019: ボカロ・歌ってみた系MV（1枚絵）の制作フロー（無印かげひと / note）

- **出典**: 無印かげひと / `https://note.com/kagehito_muji/n/nd9200501d645`（2026-05-02公開 / 2026-08-23更新）
- **利用条件**: ライセンス明示なし（要確認）。参照・学習のみ、記事本文の転載・再配布はしない。

### 2.1 全体フロー（STEP 1〜5）と実務数値・基準

第1回のロココ制作記事（AE内の1カットを作るミクロ手順）と対をなす、**案件開始から納品までのマクロ工程設計**。

| STEP | 内容 | 実務上の重要ポイント（記事・`meta.md` 確認事項） |
|---|---|---|
| **STEP 1** | **イメージ考案・全体設計** | 曲全体を通し聴きし、**パートごと（イントロ・Aメロ・Bメロ・サビ・間奏・ラスサビ）の見せ方の役割**を先に決める（例：Aメロは歌詞を大きく読ませる、サビは絵・空間演出を中心にする等）。 |
| **STEP 2** | **イラスト準備（動かす前提のレイヤー管理）** | ・キャラと背景を必ず別レイヤーに分け、動かす方向へ**余白（塗り足し）を広く**取る。<br>・**グラデーション・網点・ノイズ・グロー等はAE側で足せるため、イラスト側には描き込まない**（後で色味や質感を変えられなくなるため）。 |
| **STEP 3** | **コンテ作成（絵コンテ / Vコンテ）** | ・基本の絵コンテはメモ程度でよい。<br>・ただし**イラスト10枚以上・アニメーション多め・50カット超**になる規模では、静止画コンテではなく**Vコンテ（ビデオコンテ）**を組む。目的は絵の完成度ではなく「演出のタイミングと流れの確認」。 |
| **STEP 4** | **映像制作（AE実装）** | コンポ組み、カメラ・モーション付け、リリックモーション配置、エフェクト・仕上げ。 |
| **STEP 5** | **書き出し・納品（納期逆算）** | エンコード時間は環境・重さにより **1分〜12時間** と幅があるため、必ず納期から逆算して書き出し＋修正用のバッファを確保する。 |

### 2.2 凌さんのルール・`mv-workflow` パイプラインとの対比マッピング

我々の自動/半自動パイプラインは、まさにこの STEP 1〜5 をプログラム＋自動点検に落とし込んだ構造になっている：

1. **STEP 1（パート別見せ方）** ⇔ `look.json` ＋ 絵コンテ設計 ＋ `tools/plan_check.py --look`（サビ8〜15回/15秒、静かな区間0〜3回/15秒、顔割合50%以下の自動点検）。
2. **STEP 2（キャラ/背景分離・余白・後処理非描き込み）** ⇔ MiniMax H3 Image への指示型（`h3_style_ref.md`: 雨・グロー・紙質感を描き込ませない）＋ **BEN3（`ben3_cutout_v1.json`）による切り抜き**＋ `build_shots.jsx` の `extra: 1.12` 余白と `tools/cover_check.py`（角空き防止）。
3. **STEP 3（Vコンテ＝流れの事前確認）** ⇔ `build_shots.jsx` の `pass: "plate"`（歌詞なし版を先にレンダリングして `tools/motion_check.py` と目視で動きと色を点検する手順）および `build_kinetic.jsx` の Python 側事前プレビュー思想と完全一致。
4. **STEP 5（書き出し負荷と時間バッファ）** ⇔ `02_制作環境とパイプライン.md` の実績（42秒・約160レイヤー連続書き出し＋H3並列でメモリ不足クラッシュ事例）から、AE書き出しとH3生成は絶対同時実行せず、区間分割 `aerender` ＋ `ffmpeg` 連結で負荷分散する運用に繋がっている。

---

## 3. 020: GG分解（γしめぢ / 解説 NEXTist）

- **スクリプト作者**: γしめぢ (`@gummasimedi`) / Ver 1.4 (2020-01-04)
- **解説記事**: NEXTist / `https://nextist.net/adobe-after-effects-free-script-gg-bunkai/`（2021-05-02公開 / 2024-07-16更新）
- **利用条件**: **再配布・改造禁止（厳守）**。
  - Readme 原文: *「このスクリプトは改造、二次配布、改造物の二次配布を禁止します。」*
  - 無料DL・個人/制作利用は可能だが、`mv-workflow` リポジトリや共有配布物への同梱は不可。凌さんが作者の正規配布経路からダウンロードし、`C:\Program Files\Adobe\Adobe After Effects 2025\Support Files\Scripts\ScriptUI Panels\` へ配置して使用する。

### 3.1 仕様・5つの分解モード・機能

日本語圏のリリックモーション／文字PV制作で事実上の標準前処理ツールとなっている ScriptUI パネル。AE標準の「テキストからシェイプを作成（Create Shapes from Text）」は全文字が1レイヤーにまとまり、かつアンカーポイントがコンポ中央等に置かれるため、1文字ずつ回転・拡大する前の手作業が極めて煩雑になる。GG分解はこれをワンボタン化する。

| モード名（UIアイコン / 英語呼称） | 分解粒度 | アンカーポイント | 主な用途 |
|---|---|---|---|
| **1. 分解しない / 単純シェイプ化 (`Undivid`)** | 1テキスト＝1シェイプレイヤー | 全体の中心 | パス変形・`Trim Paths`・`Roughen Edges` を全体シェイプとして掛けたいとき |
| **2. 改行ごと (`Divid to newline`)** | 行単位で別レイヤー | 各行の中心 | 行ごとのスライドイン・行別段付け |
| **3. 空白＋改行ごと (`Divid to space`)** | スペース・改行区切りの単語/塊単位 | 各塊の中心 | 英語歌詞や、分かち書きした日本語フレーズの語単位出し |
| **4. 1文字ずつ (`Divid to character`)** | 1文字＝1シェイプレイヤー | 各文字の中心 | 第1回018（ロココ）のような1文字ずつの回転・拡大・散らし |
| **5. 結合部・構造ごと (`Divid to path parts`)** | 文字内の離れた閉パス（へん・つくり・`i` の点・濁点等）ごとに別レイヤー | 各パーツの中心 | サビ最強調語・タイトル文字をパーツ単位で解体して組み立てる特殊演出 |

- **共通付加機能**:
  - **アンカーポイント自動中央配置**: 全モードで分割後の各シェイプのバウンディングボックス中心へアンカーが移る。
  - **プリコンポーズオプション**: 分解結果を指定単位（または全体）でプリコンプにまとめるスイッチ付き。

### 3.2 我々の自動パイプライン（`mvae.jsx` / `JIZURA`）との棲み分け

- **自動量産時**: `GG分解` は GUI パネル操作であり改造・再配布不可のため、自動ジョブ側では **`MV.splitText` / `MV.splitV`（テキストレイヤーを文字ごとに自動配置・アンカー光学中心 `[0, -lift]` 設定）** または **`build_kinetic.jsx`（`shape.groups`）** / **`MVJZ`（JIZURA）** を使う。
- **手動仕上げ時（文字の部品解体）**: タイトル文字やサビ1語の「偏・旁（へん・つくり）や濁点をバラして飛ばす」ような高度な手動ブラッシュアップだけは、AE標準では不可能な領域を **GG分解（モード5：構造ごと）** が一発で片付けられるため、凌さんのAE環境へ入れておく価値が高い。
- **凌さんルールとの照合（§2）**: 通常歌詞で「1文字分解」を使わないこと。また `GG分解` でシェイプ化すると元テキストが失われる（非表示で残る場合も編集連動しない）ため、歌詞・時刻確定後の最終演出段階でのみ使う。

---

## 4. 021: `AE_ExpressionLoader`（AlexOliveiraaDev / MIT）実コード解剖と活用設計

- **出典**: AlexOliveiraaDev / `https://github.com/AlexOliveiraaDev/AE_ExpressionLoader`（2024-08-20）
- **ライセンス**: **MIT License（確認済）** — 商用・改変・自社ツール組み込み・再配布すべて可。
- **解析対象**: `AE_ExpressionLoader-main.zip` を `scratch\unzipped\ae_expr_loader\AE_ExpressionLoader-main\` に展開し、`AE_ExpressionLoader.jsx`（全283行）・`README.md`・`LICENSE.md` を精読。

### 4.1 実装構造と動作仕様（全283行の実コード解析）

1. **導入先**: `Scripts\ScriptUI Panels\AE_ExpressionLoader.jsx`（ドッキング可能な ScriptUI パネル、単体実行時はフローティング `palette`）。
2. **設定永続化**:
   - `app.settings.haveSetting("AE_ExpressionLoader", "expressionFolder")` / `saveSetting(...)` で、選択した式フォルダパスをAE環境設定へ保存。
3. **UI要素とイベント**:
   - `Folder:` テキスト＋`Browse` ボタン（`Folder.selectDialog`）
   - `Search:` ライブ検索ボックス（`onChanging` で `indexOf` による大文字小文字無視の部分一致フィルタリング）＋`Clear` ボタン
   - `listbox`: 選択フォルダ直下の `*.txt` 一覧（URLエンコードされた空白 `%20` を表示用に空白へ戻す）
   - `Property:` ラジオボタン4択:
     - `Position` → `layer.property("ADBE Transform Group").property("ADBE Position")`
     - `Scale` → `"ADBE Scale"`
     - `Rotation` → `"ADBE Rotate Z"`
     - `Selected` → `app.project.activeItem.selectedProperties`
   - **日本語AE対応状況**: `"ADBE Transform Group"`, `"ADBE Position"`, `"ADBE Scale"`, `"ADBE Rotate Z"` と **matchName で参照しているため、日本語版 AE 25.6 でもそのまま動作する！**
4. **`{{variable}}` テンプレート自動検出＆デフォルト値構文（L106-135）**:
   - 選択した `.txt` を読み込み、正規表現 `/{{(.*?)}}/g` でプレースホルダを全抽出し、さらに `/(.*?)\s*=\s*(.*)/` で **デフォルト値付きの書式 `{{freq = 10}}`** も解析して `edittext` の初期値にセットする！（READMEには `{{timeX}}` しか書かれていないが、実コードには `= default` 機能が既に実装されている！）
   - `Apply Expression` 押下時、UI欄の入力値を `replaceVariables()` で置換し、対象プロパティの `.expression` へ代入する。

### 4.2 実コード精読で発見した4つのバグ／改善点（そのまま流用時の必須修正）

`AE_ExpressionLoader.jsx` を我々の手元運用や改修版パネルへ持ち込む場合、以下の実コード上の不具合を必ず直してから使うこと：

| # | 該当箇所 | 実際の不具合内容 | 修正方針 |
|---|---|---|---|
| **1** | **`updateVariablesPanel` & `replaceVariables` (L115-127, L273-279)** | ① **同名変数が式内に2回出ると入力欄も2個作られてしまう**（例: `{{amp}}` を2行で使うとUIが重複）。<br>② `replaceVariables` が `new RegExp("{{" + key + "}}", "g")` を使うため、**デフォルト値に `[0, 0]` や `(1+2)` 等があると正規表現メタ文字として誤解釈・失敗する**！ また `{{var = 10}}` 形式だと `key` に `"var = 10"` が入るため、**式内に `{{var = 10}}` と `{{var}}` を混在させると後者が置換されない**。 | ・変数抽出時に `seen` マップで重複排除し、`varName`（`=` の左側をトリム）だけをキーにする。<br>・置換時は `expression.split("{{" + rawToken + "}}").join(val)` または正規表現エスケープ＋`{{varName(?:\s*=.*?)?}}` の一括置換にする。 |
| **2** | **`applyExpression` の `isSelected` 分岐 (L231-240)** | `Position`/`Scale`/`Rotation` 側は `app.beginUndoGroup()` と `CompItem` チェックがあるが、`isSelected` 側には **`beginUndoGroup`/`endUndoGroup` も `activeItem` の null/型チェックも無く**、またグループプロパティ（効果グループ自体など）が混ざると `prop.expression = ...` で例外が出る。 | `CompItem` チェック＋`try { app.beginUndoGroup(...); ... if (prop.canSetExpression) prop.expression = ...; } finally { app.endUndoGroup(); }` に統一する。 |
| **3** | **`updateFileList` & `onChange` (L86, L89, L168)** | `folder.getFiles("*.txt")` が**直下のみ（サブフォルダ非対応）**。さらに `replace(/%20/g, " ")` しかしていないため、**日本語ファイル名を含む `.txt` があると `File.name` が `%E3%81...` とパーセントエンコードされ、文字化け・ファイルオープン失敗**を起こす。 | `File.decode(files[i].name)` で表示し、実ファイルオブジェクト自体を配列（または `item.fileObj`）に保持して開く（文字列再組み立てをやめる）。サブフォルダ再帰走査も追加すると `022` 風のカテゴリ整理と両立できる。 |
| **4** | **`onClick` 内の `try/catch` とエラー通知** | 2Dレイヤーの `Selected` 等で式適用に失敗しても `try/catch` が `isSelected` に無い。 | 全適用パスを共通の `safeSetExpression(prop, code)` へ集約する。 |

### 4.3 役割分担：`AE_ExpressionLoader` × `After-Effects-Fun` × `IVG Toolkit` × `mvae.jsx`

第1回で解析した `021 IVG Toolkit` と今回の `021 AE_ExpressionLoader` / `022 After-Effects-Fun` は役割がまったく競合せず、**4層で綺麗に補完し合う**：

| レイヤー / ツール | 担当役割 | 得意領域 | 我々のパイプラインでの使いどころ |
|---|---|---|---|
| **`mvae.jsx` / `build_shots.jsx` / `build_kinetic.jsx`** | **無人自動ビルドエンジン**（ランナー経由） | 曲データ（`timing_chars.json`, `look.json`, ショット表）からAEPを一括生成し `aerender` へ渡す | 全体の9割を自動構築する主軸 |
| **`IVG Toolkit` (`ivg-design/AE`, MIT)** | **ExtendScript堅牢基盤・高機能リグ設計** | `RefManager`、`suspendLayerExpressions`、`Elast-o-matic`（選択キー限定バウンス）、`TextMate`（`\r` 補正）、`ae-test-harness`（ES3静的検査） | `mvae.jsx` の基盤強化（ES3安全化・参照失効対策・速度連続オーバーシュート）と、AE上のワンクリック調整ツール |
| **`After-Effects-Fun` (`MysteryPancake`, MIT)** | **式アルゴリズム＆`.ffx` の素材倉庫** | 30種イージング関数、Spring物理、滑らか乱数、偏りWiggle、時間リマップ、1レイヤー `Text_BackingBox` | 下記 §5 のバグ修正版を `.txt` 部品ライブラリ＋`mvae.jsx` の式生成ヘルパーへ移植 |
| **`AE_ExpressionLoader` (`AlexOliveiraaDev`, MIT)** | **手動微調整用の軽量ライブラリUI** | 蓄積した `.txt` 式テンプレートを検索し、`{{変数 = 既定値}}` を画面入力して選択プロパティに即貼り | 凌さんまたは作業者がAE上で手動調整するときに「式倉庫」を引くUI。**同じ `.txt` 倉庫を `mvae.jsx` の `MV.loadExpr()` からも読めるように共通フォーマット化すると二重管理が消える！** |

---

## 5. 022: `After-Effects-Fun`（MysteryPancake / MIT）実コード・`.ffx` 徹底解剖

- **出典**: MysteryPancake / `https://github.com/MysteryPancake/After-Effects-Fun`（2020-09-24〜）
- **ライセンス**: **MIT License（確認済）** — 商用・改変・`mvae.jsx` 組み込み・再配布すべて可。
- **解析対象**: `After-Effects-Fun.zip` を `scratch\unzipped\ae_fun\After-Effects-Fun-master\` に展開し、全ファイルを精査。

### 5.1 リポジトリ全体インベントリ

| ディレクトリ | 同梱点数 | 内容とMV制作での利用価値 |
|---|---|---|
| `expressions/` | **43ファイル** (`.js`) | AEエクスプレッション倉庫。**フォルダ分け見本は第1回の `aeft.jsx` のように機能別サブフォルダに分けるとさらに管理しやすい**（現状はフラット配置）。 |
| `presets/` | **8ファイル** (`.ffx`) | `Text_BackingBox.ffx` / `V2` / `V4` / `V7`、`InnerShadow.ffx`、`Infrared.ffx`、`CC Time Blend.ffx` / `FX.ffx`。 |
| `scripts/` | **6ファイル** (`.jsx`) | `AddEffect.jsx`（選択全層へ効果追加）、`RemoveXKeyframes.jsx`（位置次元分離してXキー全削除）、`ScriptUIExample.jsx`（ドッキング可能UI＋コントローラヌル連結見本）、`ImportFileDialog.jsx`、`Clearvid.jsx`（マスク座標インポート）、`WipeDebug.jsx`。 |
| `tools/` | **3ファイル** (`.html`) | `imagetoexpression.html` / `2.html`（画像を数式/テキスト表現化）、`spritetopaths.html`（ドット絵等をシェイプパス化）。 |
| `projects/` | **4件** (`.aep`+`.js`) | `DAVE`, `DRAW`, `MARIO`, `PONG`（`$` グローバルオブジェクト悪用のインタラクティブ実験。実MVでは再現性・MFR非互換のため使用禁止）。 |

### 5.2 指定7ファイル＋厳選スニペットのシグネチャ・実挙動・落とし穴と即戦力版

> **【超重要】`After-Effects-Fun` の式を現在の AE（25.6 日本語版）へ持ち込む際の3大共通罠**
> 1. **配列演算の罠（JavaScript エンジン vs Legacy ExtendScript）**: AE 16.0 以降のデフォルト「JavaScript 式エンジン」では、`0.5 * [100, 200]` は `NaN` に、`[10, 20] + [30, 40]` は文字列 `"10,2030,40"` になる（Legacy ExtendScript のみ演算子オーバーロードが効いた）。`easing2.js` や `easing4.js` の原典 `(1 - eased) * value1 + eased * value2` は **2D/3Dプロパティ（Position / Scale）へそのまま貼ると AE 25.6 では動かない（またはエラーになる）**！ 必ず **`add(mul(value1, 1 - eased), mul(value2, eased))`**（AE標準ベクトル演算関数）を使うこと。
> 2. **ES6構文と ExtendScript `.jsx` 互換性**: `easing4.js` のデフォルト引数 `mass = 1` や、`easing.js` / `spiralPath.js` / `findProperties.js` の `=>`, `let`, `const` は、AE式欄（JSエンジン）では動くが **ExtendScript（`.jsx` 側のES3）で直接評価したり、Legacy ExtendScript式設定のAEPへ貼ると構文エラーになる**。文字列として `.expression` へ流し込む場合も、互換性のため `var` と ES3関数構文に揃えるのが最も安全。
> 3. **計算量・無限発散の罠**: `accumulator.js` はフレーム数 $N$ に対して毎フレーム最初からループするため計算量が $O(N^2)$。`easing4.js` の `springEasing` は `t < tMin` で指数関数が発散するクランプ漏れがある。

---

#### ① `expressions/easing2.js`（30種カスタムイージング）

- **原典シグネチャ**:
  - `EasingFunctions`（30関数）: `linear`, `inQuad`, `outQuad`, `inOutQuad`, `inCubic`, `outCubic`, `inOutCubic`, `inQuart`, `outQuart`, `inOutQuart`, `inQuint`, `outQuint`, `inOutQuint`, `inSine`, `outSine`, `inOutSine`, `inExpo`, `outExpo`, `inOutExpo`, `inCirc`, `outCirc`, `inOutCirc`, `inElastic`, `outElastic`, `inOutElastic`, `inBack(t, s)`, `outBack(t, s)`, `inOutBack(t, s)`, `inBounce`, `outBounce`, `inOutBounce`（※`linear` 含め計31エントリ）。
  - `customEasing(name, t, tMin, tMax, value1, value2, s)`
- **原典にあるバグ・注意点**:
  1. `(1 - eased) * value1 + eased * value2` が AE 25.6 の JS エンジンで配列（Position/Scale）に対して失敗する。
  2. `tMax === tMin` のとき 0除算。
  3. `inElastic`/`outElastic`/`inOutElastic` で `var s` が重複宣言され、厳格Lintに引っかかる。
  4. `inBounce`/`inOutBounce` が `this.outBounce` を呼ぶため、関数単体を切り出すとエラーになる。
- **即戦力コピペ版（AE 25.6 JSエンジン配列完全対応＋`AE_ExpressionLoader` 変数対応）**:
```javascript
// {{easeName = outCubic}} / {{tMin = 0}} / {{tMax = 1}} / {{v1 = [960, 740]}} / {{v2 = [960, 540]}}
var EasingFunctions = {
    linear: function(t) { return t; },
    inQuad: function(t) { return t * t; },
    outQuad: function(t) { return t * (2 - t); },
    inOutQuad: function(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; },
    inCubic: function(t) { return t * t * t; },
    outCubic: function(t) { return (--t) * t * t + 1; },
    inOutCubic: function(t) { return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1; },
    inQuart: function(t) { return t * t * t * t; },
    outQuart: function(t) { return 1 - (--t) * t * t * t; },
    inOutQuart: function(t) { return t < 0.5 ? 8 * t * t * t * t : 1 - 8 * (--t) * t * t * t; },
    inQuint: function(t) { return t * t * t * t * t; },
    outQuint: function(t) { return 1 + (--t) * t * t * t * t; },
    inOutQuint: function(t) { return t < 0.5 ? 16 * t * t * t * t * t : 1 + 16 * (--t) * t * t * t * t; },
    inSine: function(t) { return -Math.cos(t * (Math.PI * 0.5)) + 1; },
    outSine: function(t) { return Math.sin(t * (Math.PI * 0.5)); },
    inOutSine: function(t) { return -0.5 * (Math.cos(Math.PI * t) - 1); },
    inExpo: function(t) { return (t === 0) ? 0 : Math.pow(2, 10 * (t - 1)); },
    outExpo: function(t) { return (t === 1) ? 1 : (-Math.pow(2, -10 * t) + 1); },
    inOutExpo: function(t) {
        if (t === 0) return 0;
        if (t === 1) return 1;
        if ((t *= 2) < 1) return 0.5 * Math.pow(2, 10 * (t - 1));
        return 0.5 * (-Math.pow(2, -10 * --t) + 2);
    },
    inCirc: function(t) { return -(Math.sqrt(1 - t * t) - 1); },
    outCirc: function(t) { return Math.sqrt(1 - (t = t - 1) * t); },
    inOutCirc: function(t) {
        if ((t *= 2) < 1) return -0.5 * (Math.sqrt(1 - t * t) - 1);
        return 0.5 * (Math.sqrt(1 - (t -= 2) * t) + 1);
    },
    inBack: function(t, s) {
        if (s === undefined) s = 1.70158;
        return t * t * ((s + 1) * t - s);
    },
    outBack: function(t, s) {
        if (s === undefined) s = 1.70158;
        return ((t = t - 1) * t * ((s + 1) * t + s) + 1);
    },
    inOutBack: function(t, s) {
        if (s === undefined) s = 1.70158;
        s *= 1.525;
        if ((t *= 2) < 1) return 0.5 * (t * t * ((s + 1) * t - s));
        return 0.5 * ((t -= 2) * t * ((s + 1) * t + s) + 2);
    },
    outBounce: function(t) {
        if (t < (1 / 2.75)) return 7.5625 * t * t;
        else if (t < (2 / 2.75)) return 7.5625 * (t -= (1.5 / 2.75)) * t + 0.75;
        else if (t < (2.5 / 2.75)) return 7.5625 * (t -= (2.25 / 2.75)) * t + 0.9375;
        else return 7.5625 * (t -= (2.625 / 2.75)) * t + 0.984375;
    },
    inBounce: function(t) { return 1 - EasingFunctions.outBounce(1 - t); },
    inOutBounce: function(t) {
        return (t < 0.5) ? EasingFunctions.inBounce(t * 2) * 0.5 : EasingFunctions.outBounce(t * 2 - 1) * 0.5 + 0.5;
    }
};

function customEasing(name, t, tMin, tMax, value1, value2, s) {
    if (tMax <= tMin) return (t >= tMax) ? value2 : value1;
    var u = clamp((t - tMin) / (tMax - tMin), 0, 1);
    var eased = EasingFunctions[name](u, s);
    return (typeof value1 === "number")
        ? (1 - eased) * value1 + eased * value2
        : add(mul(value1, 1 - eased), mul(value2, eased));
}

customEasing("{{easeName = outCubic}}", time, {{tMin = 0}}, {{tMax = 1}}, {{v1 = [960, 740]}}, {{v2 = [960, 540]}});
```
- **MVでの活用**: `key(1)`〜`key(2)` のリニアキーを打っておき、`tMin = key(1).time, tMax = key(2).time, v1 = key(1).value, v2 = key(2).value` を渡せば、AE標準のキー速度グラフを触らずに `outExpo` / `outQuint` / `outBack` のキレのある初速を1行で切り替えられる。

---

#### ② `expressions/easing4.js`（WebKit Spring 物理バネ）

- **原典シグネチャ**:
  - `spring(t, mass = 1, stiffness = 100, damping = 10, initialVelocity = 0)`
  - `springEasing(t, tMin, tMax, value1, value2, mass, stiffness, damping, initialVelocity)`
- **原理**: WebKit の `spring.js` 移植（減衰振動子 $\omega_0 = \sqrt{k/m},\ \zeta = c / (2\sqrt{km})$）。第1回の Dan Ebberts（到着速度連動の減衰正弦波）と違い、**質量（`mass`）・バネ硬さ（`stiffness`）・減衰（`damping`）・初速（`initialVelocity`）の4物理パラメータだけで、キー到着前から物理的に計算できる**。
- **原典の重大バグ**:
  1. `springEasing` に `t <= tMin` のクランプが無い。`tMin = 1.5` のような開始遅延を入れると、`time = 0` で `normal = -1.5` となり `Math.exp(-t * ...)` が **プラス指数発散して画面外（数億px）へ吹っ飛ぶ**！
  2. `mass = 1` のデフォルト引数構文は Legacy ExtendScript 非対応。
  3. `(1 - eased) * value1 + eased * value2` が AE JSエンジンの配列で `NaN` になる。
  4. **注意**: 入力 `t` を `normal = (t - tMin) / (tMax - tMin)` で正規化しているが、`tMax`（`normal = 1`）の時点でバネはまだ振動途中であることが多い（標準の `mass=1, stiffness=100, damping=10` だと `t=1` 以降も減衰して収束するため、`tMax` は「1単位の標準時間スケール」であり「終了時刻」ではない！）。
- **即戦力コピペ版（発散防止＋ES3互換＋1D/2D/3D両対応＋キー連動版）**:
```javascript
function spring(t, mass, stiffness, damping, initialVelocity) {
    if (t <= 0) return 0;
    mass = (mass === undefined) ? 1 : mass;
    stiffness = (stiffness === undefined) ? 100 : stiffness;
    damping = (damping === undefined) ? 10 : damping;
    initialVelocity = (initialVelocity === undefined) ? 0 : initialVelocity;
    var w0 = Math.sqrt(stiffness / mass);
    var zeta = damping / (2 * Math.sqrt(stiffness * mass));
    var A = 1;
    if (zeta < 1) {
        var wd = w0 * Math.sqrt(1 - zeta * zeta);
        var B = (zeta * w0 - initialVelocity) / wd;
        return 1 - (Math.exp(-t * zeta * w0) * (A * Math.cos(wd * t) + B * Math.sin(wd * t)));
    } else {
        var B2 = -initialVelocity + w0;
        return 1 - ((A + B2 * t) * Math.exp(-t * w0));
    }
}

function springEasing(t, tMin, tScale, value1, value2, mass, stiffness, damping, initialVelocity) {
    if (t <= tMin) return value1;
    var normal = (t - tMin) / tScale;
    var eased = spring(normal, mass, stiffness, damping, initialVelocity);
    return (typeof value1 === "number")
        ? (1 - eased) * value1 + eased * value2
        : add(mul(value1, 1 - eased), mul(value2, eased));
}

// 2キー間（key(1) -> key(2)）を自動バネ化する例（tScale は時間尺 1.0 固定で物理時間 t - t0 を使うのが直感的）
if (numKeys >= 2) {
    springEasing(time, key(1).time, 1.0, key(1).value, key(2).value, {{mass = 1}}, {{stiffness = 180}}, {{damping = 14}}, {{vel = 0}});
} else {
    value;
}
```
- **MV用プリセット数値目安（実式計算に基づく推奨）**:
  - **キレ着地（通常文字PV・プレート着地）**: `mass = 1, stiffness = 220, damping = 22`（$\zeta \approx 0.74$、わずかな1回の行き過ぎでピタッと止まる）
  - **重い着地（重い語・扉・暗め曲）**: `mass = 2.2, stiffness = 120, damping = 24`（$\zeta \approx 0.74$、動き出し・戻りが重い）
  - **弾み着地（ポップ曲の強調語のみ）**: `mass = 1, stiffness = 180, damping = 10`（$\zeta \approx 0.37$、2〜3回弾む。暗い曲・通常歌詞には使わない）

---

#### ③ `expressions/smoothRandom.js`（一定間隔のなめらか乱数）

- **原典実コード**:
  `numSeconds = 2` ごとに `seedRandom(Math.floor(time / numSeconds), true)` と `Math.floor((time + numSeconds) / numSeconds)` を引き、`value + linear(time % numSeconds, 0, numSeconds, prevRand, nextRand)` で線形補間。
- **落とし穴と改善**:
  1. `seedRandom(k, true)` が全レイヤー同じ `k`（0, 1, 2...）を引くため、**複数レイヤーに貼ると全員まったく同じ軌道で動く**。必ず `index`（レイヤー番号）を足すこと。
  2. 原典は 2D配列 `random(-300, 300)` 決め打ちで、1Dプロパティ（Rotation/Opacity）に貼るとエラーになる。また負時刻（コンポ開始前）では `%` が負になる。
- **即戦力コピペ版（1D/2D自動判定＋レイヤー個別シード＋滑らかイーズ版）**:
```javascript
var interval = {{intervalSec = 2.0}};
var amp = {{amp = 40}};
var step = Math.floor(time / interval);
var frac = time - step * interval; // 負時刻でも常に 0 <= frac < interval

function randAt(s) {
    seedRandom(s + index * 997, true);
    if (typeof value === "number") return random(-amp, amp);
    var out = [];
    for (var i = 0; i < value.length; i++) out.push(random(-amp, amp));
    return out;
}

var prevR = randAt(step);
var nextR = randAt(step + 1);
ease(frac, 0, interval, prevR, nextR); // linear の代わりに ease で折れ目を消す
```
- **MVでの活用**: 長回しカットの**手持ちカメラ風の極微小な漂い（`amp = 6〜12, interval = 1.8〜2.5`）**や、背景の浮遊物・光の揺らぎに最適。`wiggle()` より制御しやすく角が立たない。

---

#### ④ `expressions/biasedWiggle.js` / `biasedWiggle2.js` / `biasedWiggle3.js`（目標値・原点寄りの偏り揺れ）

- **3種の違い**:
  - `biasedWiggle.js`: 目標位置 `targetPosition` へ引き寄せる試みだが、**JSエンジンでは `targetPosition /= amplitude` と `targetPosition * distanceToTarget` が配列演算エラーになる**（Legacy専用記述）。
  - `biasedWiggle2.js`: 原点 `0` 付近に留まり、指数関数的にまれに大きく跳ねる（X/Y独立）。`clamp(wiggle(freq, amp) - value, -amp, amp)` の各軸に `Math.pow(Math.abs(dx) / amp, bias)` を掛ける。
  - `biasedWiggle3.js`: 上記の X/Y 統合版（距離ベクトル長 `length(wigglePos) / amp` の `bias` 乗を掛ける）。
- **即戦力コピペ版（`biasedWiggle3` ベース＋AE JSエンジン対応＋区間ゲート付き）**:
  - 凌さんルール §5「拍ごとに揺れ続ける画面は不可で、揺れは1曲5〜10回の一瞬だけ」に適合させるため、必ず `[tStart, tEnd]` ゲート（またはスライダー `0 → 値 → 0`）を組み込む。
```javascript
var tStart = {{tStart = 0}};
var tEnd = {{tEnd = 0.4}};
var freq = {{freq = 25}};
var amp = {{amp = 40}};
var bias = {{bias = 2.5}}; // 1=通常, 2〜4=普段は静かで一瞬だけ鋭く跳ねる

if (time >= tStart && time < tEnd) {
    var w = sub(wiggle(freq, amp), value);
    // 各成分を [-amp, amp] にクランプ
    var wp = (typeof value === "number")
        ? clamp(w, -amp, amp) * Math.pow(Math.abs(clamp(w, -amp, amp)) / amp, bias)
        : mul(w, Math.pow(Math.min(1, length(w) / amp), bias));
    add(value, wp);
} else {
    value;
}
```
- **MVでの活用**: `mvae.jsx` の `MV.jolt` は通常の `wiggle` を使っているが、`biasedWiggle3` を使うと「普段のブレが中心に吸い付いたまま、ごく一瞬だけガツンとズレるグリッチ／衝撃揺れ」が作れる。

---

#### ⑤ `expressions/keySelectorTransition.js`（＋関連 `keySelector*` 群）

- **原典実コード**:
  ```javascript
  var keyA = effect("Key A")(1);
  var keyB = effect("Key B")(1);
  var transition = effect("Transition")(1); // 0% to 100%
  linear(transition, 0, 100, key(keyA).value, key(keyB).value);
  ```
- **姉妹ファイル群との役割整理**:
  - `keySelectorValue.js` / `keySelectorValue2.js`: 1本のスライダー `n`（例: `1.0 → 2.5 → 3.0`）の整数部でキー番号、小数部で次のキーへの補間率を表す。
  - `keySelectorTime.js`: **Value ではなく `valueAtTime(linear(n % 1, 0, 1, prevKeyTime, nextKeyTime))` を使うため、シェイプ/マスクパス（Property型）でも動く！**
  - `keySelectorSkipper2.js`: スライダーに打ったキーフレーム値（例: キー1=ポーズ1, キー2=ポーズ4）の間を直接補間し、中間のキー2・3をスキップするポーズリグ。
- **即戦力コピペ版（安全クランプ＋エラー防止版）**:
```javascript
if (numKeys >= 2) {
    var kA = clamp(Math.round(effect("{{ctrlA = Key A}}")(1).value), 1, numKeys);
    var kB = clamp(Math.round(effect("{{ctrlB = Key B}}")(1).value), 1, numKeys);
    var tr = effect("{{ctrlTrans = Transition}}")(1).value;
    ease(tr, 0, 100, key(kA).value, key(kB).value);
} else {
    value;
}
```
- **MVでの活用**: 同じグラフィック部品・カメラ位置に「定常状態（キー1）」「強調状態（キー2）」「退避状態（キー3）」を事前に打っておき、スライダー `Transition` だけで状態遷移させる設計（`021 Linearizer` の簡潔版）。

---

#### ⑥ `expressions/accumulator.js`（音量累積・連続進行）

- **原典実コード**:
  ```javascript
  var volume = thisComp.layer("Audio Amplitude").effect("Both Channels")("Slider");
  var accum = 0;
  for (var t = 0; t < time; t += thisComp.frameDuration) {
      accum += volume.valueAtTime(t);
  }
  accum;
  ```
- **【重大パフォーマンス警告】**:
  - フレーム番号を $n$ とすると、時刻 `time` までに毎フレーム $n$ 回 `valueAtTime()` を呼ぶため、コンポ全体の計算量が $O(N^2)$ になる。
  - 例: 3分30秒（210秒・30fps = 6,300フレーム）のMVでそのまま使うと、**約2,000万回の式再評価**が走り、プレビューも `aerender` も極端に重くなる！
- **現実的な解決策（2通り）**:
  1. **直近ウィンドウ制限／レイヤー開始からのみ累積（AE式で使う場合）**: `for (var t = inPoint; t < time; t += thisComp.frameDuration)` に限定する（カット尺 2〜5秒＝60〜150フレームなら 1レイヤーあたり最大150回で一瞬）。さらに `gain` 係数と閾値（無音ノイズを足さない `Math.max(0, v - threshold)`）を入れる：
     ```javascript
     var vol = thisComp.layer("{{audioLayer = Audio Amplitude}}").effect("{{channel = Both Channels}}")(1);
     var th = {{threshold = 2}};
     var gain = {{gain = 0.25}};
     var accum = 0;
     var fd = thisComp.frameDuration;
     for (var t = inPoint; t < time; t += fd) {
         accum += Math.max(0, vol.valueAtTime(t).value - th) * gain; // ※volがPropertyならvol.valueAtTime(t)
     }
     value + accum;
     ```
     （※補足：AE式で `vol = ...effect(...)("Slider")` と変数に取った場合、`vol.valueAtTime(t)` 自体が数値を返すため `.value` は不要で `Math.max(0, vol.valueAtTime(t) - th)` と書くこと！）
  2. **【最推奨】Python 側で事前積分してキーフレーム化する**: 我々のパイプラインには既に `mv_analyze`（Demucs + Beat This!）と Python 側計算（`build_kinetic.jsx` の思想）があるため、**音量カーブの積分値配列を Python で 1ミリ秒で計算し、AEのキーフレーム（またはスライダーキー）として焼く**のが $O(N^2)$ フリーズをゼロにする最適解。

---

#### ⑦ `expressions/remapDuration.js`（サブコンポのフレーム数指定タイムリマップ）

- **原典実コード**:
  ```javascript
  var subcomp = comp("YourAnimation");
  var frameCount = effect("Frame Slider")("Slider").value;
  time * subcomp.duration / framesToTime(frameCount + 1);
  ```
- **落とし穴と改善**:
  1. `comp("YourAnimation")` とハードコードしているため、レイヤーを複製したり別コンポ名にすると壊れる。タイムリマップ対象はコンポレイヤーなので **`thisLayer.source`**（プリコンプ自身）を参照すればハードコード不要！
  2. レイヤーが `inPoint > 0`（または `startTime > 0`）に置かれた場合、原典の `time` だとレイヤー開始前から再生が進んでしまう。**`time - startTime`** 基準にすること。
  3. サブコンポの最終フレーム以降（`>= source.duration`）へ行くと最終コマが消えて透明になる場合があるため、`clamp(..., 0, source.duration - source.frameDuration)` で保護する。
- **即戦力コピペ版（レイヤー自己参照＋`startTime` 相対＋最終コマ消え防止）**:
```javascript
var frameCount = Math.max(1, effect("{{sliderName = Frame Slider}}")(1).value);
var targetDur = frameCount * thisComp.frameDuration;
var srcDur = source.duration;
var localT = time - startTime;
var mapped = (localT / targetDur) * (srcDur - source.frameDuration);
clamp(mapped, 0, Math.max(0, srcDur - source.frameDuration));
```
- **MVでの活用**: 手描き文字・1フレーズの汎用アニメーション部品・図形出現アニメをプリコンプ化しておき、曲の拍の長さ（例: 1拍＝15f、2拍＝30f）に合わせて `Frame Slider` の数値1つで伸縮させる用途に最適。

---

#### ⑧ その他の即戦力スニペット（`After-Effects-Fun/expressions/` 厳選）

| ファイル名 | 用途・特徴 | AE 25.6 / MV制作での実用メモ |
|---|---|---|
| **`loopOut.js` / `loopIn.js` / `loopInOut.js`** | **パスキーフレーム専用の `loopOut("pingpong")` 代替** | AE標準の `loopOut()` は Mask Path / Shape Path には使えないが、`valueAtTime()` ベースのこの式ならパス変形を往復・反復ループできる！ そのまま `expr/` 庫に採用推奨。 |
| **`pathLength.js`** | ベジェパスの近似全長（100分割）を取得 | `pointOnPath(i/100)` の2点間距離を積算。`Trim Paths` の物理速度合わせ（文字数・線長が変わっても描き速度を一定にする）にそのまま流用可能。 |
| **`pathRotation.js`** | 別パス上の点を等間隔サンプリングして回転追従 | `createPath(points)` でポリゴン化しながら回転。背景の幾何模様・魔法陣・波紋飾りに使える。 |
| **`spiralPath.js`** | アルキメデス／擬似対数螺旋パス生成 | `let/const` 使用のため JSエンジン専用。`var` 化すれば `mvae.jsx` からも流し込める。 |
| **`linearKeys.js` / `linearSlider.js`** | イーズ付きキー間を強制リニア補間化 | 一時的に滑らかイージングを殺してカクッと一定速度にしたい比較・デバッグ時に便利。 |
| **`threeZeroes.js`** | `001` 形式の3桁ゼロ埋め文字列生成 | タイムコード・カウンター表示用（※ただし凌さんルール §4 で「意味のないNo./行番号/カット番号飾りは不可」なので、曲テーマが機械・計器のときのみ限定）。 |

---

### 5.3 `presets/*.ffx` バイナリ解析から判明した実構造と `mvae.jsx` 標準エフェクト再構築

#### ① `Text_BackingBox_V7.ffx`（53,428B）の完全解剖

多くの背景箱リグが「テキスト＋別シェイプレイヤー（`sourceRectAtTime`）」の2レイヤー構成を採るのに対し、`Text_BackingBox_V7.ffx` は **テキストレイヤー1枚の上にエフェクト9段を積み上げて箱・角丸・傾き・抜き文字（Knockout）まで完結させる** 極めて独創的な設計になっている。

バイナリ解析により抽出した、全9エフェクトの正確な並び順・matchName・内部数式は以下の通り：

1. **`Box Controller`**（擬似エフェクト `Pseudo/0.07455773163725277`）— 全18項目の集中制御パネル：
   - `Box Transform`（グループ）: `Expansion`（既定 `10.0`）、`Horizontal Only`（`11.5`）、`Vertical Only`（`0.0`）
   - `Color`（色）、`Roundness`（既定 `0.0`）、`Box Opacity`（`100.0`）、`Text Opacity`（`100.0`、ただし抜きのどちらかONで強制 `100`）
   - `Box Skew`（グループ）: `Skew Text`（Checkbox `0`）、`Skew Amount`（`15.0`）
   - `Text Clipped by Box?`（Checkbox `1` — ※`Box Clipped by Text?` がONのとき自動で `false` になる排他式付き）、`Box Clipped by Text?`（Checkbox `0`）
   - `Box Position Offset`（Point `[0, 0]`）、`Master Rotation`（Angle `0`）
2. **`Simple Choker`**（`ADBE Simple Choker`）: `View = 2 (Matte)`、`Choke Matte = 0` → アンチエイリアスされた半透明文字アルファを硬い2値マットに揃える下処理。
3. **`Minimax` (`-1`)**（`ADBE Minimax`）:
   - `Operation = 2 (Maximum)`、`Channel = 6 (Alpha)`、`Direction = 3 (Just Vertical)`、`Don't Shrink Edges = 0`
   - `Radius` 式: `effect("Box Controller")("Vertical Only") + effect("Box Controller")("Expansion");` → 上下方向へ矩形拡張。
4. **`Minimax` (`-2`)**（`ADBE Minimax`）:
   - `Operation = 2 (Maximum)`、`Channel = 6 (Alpha)`、`Direction = 2 (Just Horizontal)`、`Don't Shrink Edges = 1`
   - `Radius` 式: `effect("Box Controller")("Horizontal Only") + effect("Box Controller")("Expansion");` → 左右方向へ矩形拡張（※2パスに分けることで円形膨張ではなく**四角い箱**になる！）。
5. **`Simple Choker` (`-3`)**（`ADBE Simple Choker`）:
   - `Choke Matte` 式: `effect("Box Controller")("Roundness")` → 角張った拡張ボックスの四隅に擬似的な角丸・膨張丸みを与える。
6. **`Fill` (`-4`)**（`ADBE Fill`）: `Color`・`Opacity` を `Box Controller` に連動させて箱を着色。
7. **`Transform` (`-5`)**（`ADBE Geometry2`）:
   - `Anchor Point`: `toComp(transform.anchorPoint,time);`
   - `Position`: `effect("-5")("Anchor Point") + effect("Box Controller")("Box Position Offset")`
   - `Skew`: `if(effect("Box Controller")("Skew Text")==true){0}else{effect("Box Controller")("Skew Amount")};`（Skew Axis `90°`）→ 箱だけをシアー変形（斜め札化）。
8. **`CC Composite` (`-6`)**（通常表示／箱で文字を抜くモード用）:
   - `Opacity`: `if(effect("Box Controller")("Box Clipped by Text?")==false){effect("Box Controller")("Text Opacity")}else{0;}`
   - `Composite Original = 3`（`In front`＝箱の上に元文字を乗せる）
   - `RGB Only`: `if(effect("Box Controller")("Text Clipped by Box?") == true){true}else{false};`（`RGB Only = true` かつ `In front` にすることで、**元文字のRGBだけを箱のアルファ内に描画＝箱で文字をクリップ**！）
9. **`CC Composite` (`-7`)**（文字で箱をくり抜くモード用）:
   - `Opacity`: `if(effect("Box Controller")("Box Clipped by Text?")==true){effect("Box Controller")("Text Opacity")}else{0;}`
   - `Composite Original = 37`（`Silhouette Alpha`＝元文字のアルファで箱を切り抜く！）
   - `RGB Only`: `if(effect("Box Controller")("Text Clipped by Box?") == true){true}else{false};`
10. **`Transform` (`-8`)**（`ADBE Geometry2`）:
    - `Anchor Point`: `toComp(transform.anchorPoint,time);`、`Position`: `effect("-8")("Anchor Point")`
    - `Skew`: `if(effect("Box Controller")("Skew Text")==false){0}else{effect("Box Controller")("Skew Amount")};`
    - `Rotation`: `effect("Box Controller")("Master Rotation")` → 箱＋文字をまとめて斜体・回転。

##### 【実務評価と注意点】
- **強み**: 1レイヤー完結なので文字アニメーターで1文字ずつ動くテキストに追従し、特に **`Box Clipped by Text?`（文字抜きの帯・札）** が非常に美しい。
- **弱み・罠**:
  1. **字間・行間が `Expansion + Horizontal/Vertical Only` より広いと箱が繋がらず「文字ごとの団子」に分かれる**。日本語の2行組み・句読点の間には十分大きな `Horizontal Only`（例: `30〜60px`）と `Vertical Only`（`15〜30px`）が必要。
  2. `Minimax` の半径が大きくなると CPU 負荷が増えるため、静止した長方形の帯を大量に出すなら `sourceRectAtTime` のシェイプ箱（第1回019）や `MV.plate` の方が圧倒的に高速・高精細。
  3. `.ffx` は `Pseudo/0.07455773163725277` というランダム浮動小数点 matchName を使っており、`mvae.jsx` から自動適用するなら **`.ffx` に頼らず標準 `ADBE Slider/Color/Checkbox/Point/Angle Control` ＋ 上記8エフェクトを matchName で積む**方が環境非依存で安全。

#### ② `InnerShadow.ffx`（18,153B）— レイヤースタイル不要の内側シャドウ

バイナリから抽出した3段構成（文字やグラフィックス図形に「凹み・版画感」を付ける軽量リグ）：
1. `ADBE Drop Shadow`: `Shadow Color` (黒), `Opacity = 127.5` (50%), `Direction = 135°`, `Distance = 22`, `Softness = 0`, `Shadow Only = 1`
2. `ADBE Set Matte3`: `Use For Matte = 4` (Alpha Channel), `If Layer Sizes Differ = 1`, `Composite Matte with Original = 1`, `Premultiply Matte Layer = 1`
3. `CC Composite`: `Opacity = 100`, `Composite Original = 6` (`Multiply`), `RGB Only = 0`

---

## 6. 023: Header Ornament For Weddings SVG Vector（SVG Repo）

- **出典**: SVG Repo / `https://www.svgrepo.com/svg/9400795/header-ornament-for-weddings`
- **利用条件**: アイテムページ上は **CC0 License** と明記（確認済）。ただし SVG Repo はアイテムごとにライセンス（CC0 / CC BY / 非商用）が異なるため、他アイテム追加時は個別確認が必須。
- **手元ファイルの有無**: 取得時のダウンロード用エンドポイントが HTTP 402 を返したため、ローカル実ファイルは未保存（リンク記録のみ）。

### 6.1 AE / Illustrator での再現・運用レシピ

1. **代替素材の取得／自作**: CC0 のオーナメントSVG（SVG Repo の他CC0アイテムや自作ベジェ）を Illustrator で開き、線（ストローク）中心のパスに整理して `.ai` または `.svg` で保存（あるいは Python/SVG 座標列から `build_kinetic.jsx` の `shape.groups` へ直接変換）。
2. **AE シェイプ化と線出しアニメーション**:
   - `.ai` をコンポへ配置 → 右クリック → `作成（Create）＞ ベクトルレイヤーからシェイプを作成（Create Shapes from Vector Layer）`。
   - センターから左右対称に伸びる飾り線にする場合：
     - 左右対称の2本のオープンパスに分ける（各グループ内に `パスのトリミング / Trim Paths` を配置）か、中央アンカーのラインに `Trim Paths` の `Start: 50% → 0%` / `End: 50% → 100%` を同フレーム（例: `15〜24f`、Ease Out `inInfl=95`）で打つ。
3. **凌さんルールとの照合（§4 必須チェック）**:
   - **「意味のない線・点線・ピン・集中線・覆いは不可」「横に線が伸びるだけの動きは意図が伝わりません」**という厳格な指摘が既に出ている。
   - したがって、この手のオーナメント飾りは**無目的な飾り線として乱用厳禁**。使うのは「タイトルカードの上下罫」「『黒薔薇ノ契リ』のようなゴシック／誓約／招待状世界観の章区切り」「曲コンセプトと直結する紋章」に限定し、必ず歌詞ブロックの格・世界観と一致させること。

---

## 7. 024: Free Light Leaks — 12 Light Leak Overlays and Transitions（Clipabay / CC0）

- **出典**: Clipabay / `https://clipabay.com/free-light-leaks`（2026-11-26）
- **利用条件**: **CC0 1.0 Universal（確認済）** — 商用利用可、クレジット不要、改変・再配布制限なし。
- **実ファイル検証**: `clipabay-free-light-leaks.zip` を `scratch\unzipped\light_leaks\Clipabay Free Light Leaks\` に展開し、全12本の `ffprobe` 計測、`Preview/sheet.jpg` 視認、3本の `ffmpeg signalstats` 輝度計測、および `01`・`07` の直接動画視聴を実施。

### 7.1 全12本の実測仕様とカタログ

- **共通技術仕様（全12本 `ffprobe` 実測で一致）**:
  - 解像度 / FPS / 尺: **1920 × 1080 / 30.00 fps / 4.00秒（120フレーム）**
  - コーデック / ピクセル形式: **H.264 (High Profile) / `yuv420p` / `color_range` 未指定（TV 16–235 準拠の Rec.709）**
  - ストリーム構成: **映像1本のみ（音声トラックなし）**

| ファイル名 | 実測ビットレート | ピーク色・画面上の動き（`sheet.jpg` & 視聴確認） | 向く場面・曲調 |
|---|---|---|---|
| `Light Leak 01 - Warm Sweep.mp4` | 641 kbps | 左端から斜め帯状の暖かいアンバー／ゴールド光が右へ緩やかに掃引（0s黒→1.5sピーク→3.5s右へ抜けて黒） | 夕景・叙情系・バラードのカットつなぎ |
| `Light Leak 02 - Golden Corner.mp4` | 589 kbps | 右上〜右端に柔らかな金色の光が滲み出る | 画面左側が暗いカットのアクセント |
| `Light Leak 03 - Red Burn.mp4` | 759 kbps | 左端が強く燃えるような赤橙〜白熱のフィルム焼け | エモーショナルなサビ入り、熱量上昇 |
| `Light Leak 04 - Magenta Drift.mp4` | 1234 kbps | 中央斜めにマゼンタ〜紫ピンクの光帯が漂う | ネオン・夜・ポップ／エレクトロ系 |
| `Light Leak 05 - Soft Peach.mp4` | 1304 kbps | 画面全体を斜めに横切る淡いピーチ〜肌色の柔らかい滲み | 朝の光・回想・穏やかなA/Bメロ |
| `Light Leak 06 - Teal Glow.mp4` | 935 kbps | 右側からの青緑（ティール）の冷たい光漏れ | 雨・夜・クール系・『雨粒パレード』系寒色 |
| `Light Leak 07 - Flash Pass.mp4` | 601 kbps | 左→右へ高速通過する白熱ゴールドの閃光（`YMAX=237` の強ピーク） | 強拍のフラッシュトランジション（カット跨ぎ） |
| `Light Leak 08 - Sunset Edge.mp4` | 1051 kbps | 左・下端L字の縁にオレンジ〜ピンクの夕焼け光 | 画面中央を開けたまま縁だけ照らす用途 |
| `Light Leak 09 - Rose Bloom.mp4` | 1204 kbps | 中央寄りにローズピンクの柔らかい発光が広がる | 可愛い系・回想・華やかな場面転換 |
| `Light Leak 10 - Violet Wave.mp4` | 527 kbps | 中央にバイオレット〜マゼンタの二層波光 | 幻想・ダークファンタジー・夜系 |
| `Light Leak 11 - Double Leak.mp4` | 1013 kbps | 左に黄橙・右に赤の2方向同時リーク | 画面左右を挟み込むドラマチックな場面 |
| `Light Leak 12 - Film Flicker.mp4` | 1405 kbps | 黄色系の光がフィルムの明滅のように揺らぐ（`YAVG` 最大 `103.7`） | レトロ・フィルム調・間奏の質感演出 |

### 7.2 輝度実測から判明した重要事実と AE 正しい合成レシピ

`ffmpeg signalstats`（`01`, `07`, `12`）の実測結果：
- **開始フレーム（f0）と終了フレーム（f119）の `YAVG` は全クリップとも `16.0`**（TVレンジの完全な黒）。つまり **クリップの両端がすでに黒へフェードしているため、カット境界を跨いでそのままポン置きしてもイン点・アウト点での不自然な段差が出ない**。
- ただし `YMIN` は `13〜17`（H.264圧縮による微小な黒浮き／バンディング）のため、8bitコンポで `Screen` や `Add` を複数重ねたり外部ツールでフルレンジ解釈されるとごくわずかに黒が浮く可能性がある。

#### AE 25.6 標準合成レシピ
1. **配置**: 対象カット境界の前後（トランジション用途ならピーク時刻をカット切り替わりフレームに合わせる）の最上位、ただし **歌詞レイヤーよりは下** に配置（光漏れが白文字のコントラストを潰すのを防ぐため）。
2. **描画モード**: `スクリーン（Screen）`（強く飛ばしたいフラッシュ `07` のみ `加算 / Add`、控えめに馴染ませたいなら `比較（明）/ Lighten`）。
3. **推奨エフェクト（2点）**:
   - **レベル（`ADBE Pro Levels2` / `Levels`）**: `入力黒（Input Black）` を **`3〜5`（8bit換算）** へわずかに締め、圧縮由来の暗部浮きを完全ゼロ化する。
   - **カラーバランス HLS / 色相・彩度（任意）**: 曲のキーカラー（`look.json` の2〜4色）に合うよう色相を寄せ、`不透明度（Opacity）` を **25〜60%**（トランジション瞬間のピークでも歌詞が読める範囲）に抑える。
4. **24fpsコンポで使う場合の注意**: 本素材は 30fps（4.00秒）。24fps コンポへそのまま載せても AE が自動リサンプリングするが、トランジションを速くキレ良くしたい場合は **`タイムストレッチ（Time Stretch）` を `40〜60%`（1.6〜2.4秒）** に縮めて使うとボカロ曲のテンポに合う。

#### `mvae.jsx` での組み込みスニペット
```javascript
// カット境界 tCut に光漏れトランジションを重ねる（peakFrac: 0.45 付近がピーク）
MV.lightLeak = function (comp, path, tCut, o) {
    o = o || {};
    var L = MV.layerFrom(comp, path, {fit: "cover", name: "light leak"});
    var stretch = o.stretch || 50; // 50% = 2.0秒に短縮
    L.stretch = stretch;
    var dur = L.source.duration * (stretch / 100);
    var tIn = tCut - dur * (o.peakFrac || 0.45);
    L.startTime = tIn;
    MV.span(L, Math.max(0, tIn), tIn + dur);
    MV.blendMode(L, o.blend || "screen");
    MV.tr(L, "opacity").setValue(o.opacity || 45);
    MV.fx(L, "ADBE Pro Levels2", {"ADBE Pro Levels2-0004": 4 / 255}); // Input Black をわずかに締める
    return L;
};
```
（※補足: `ADBE Pro Levels2` の実パラメータ matchName は環境依存の誤記を防ぐため、実装前に `effects_dump_ae25.6.json` で `"ADBE Pro Levels2-0004"` 等の exact matchName を必ず確認すること）。

- **凌さんルールとの照合（§3・§5）**:
  - 光漏れを歌詞文字の上に被せて輝度を上げると、文字周囲輝度が上がり `qa_contrast.py` で視認性NGになりやすい。**必ず歌詞レイヤーの下（絵〜帯の間）に敷く**。
  - また毎カット連発すると「安っぽい」と指摘されるため、**セクション境界（Aメロ→Bメロ、Bメロ→サビ等）の数箇所に絞って使用**する。

---

## 8. 025: Zen Maru Gothic（Yoshimichi Ohira / SIL OFL 1.1）

- **出典**: Yoshimichi Ohira / `https://fonts.google.com/specimen/Zen+Maru+Gothic`
- **ライセンス**: **SIL Open Font License 1.1（確認済）** — 商用利用・映像埋め込み・アウトライン化・作字すべて可（フォント単体の販売のみ不可）。

### 8.1 実ファイル検証・Windows インストール済み確認（訂正事項）

`learn_20261203_02_parts.md` L34 には「未インストール」と記載されていたが、本マシン実機を検証した結果、**全5ウェイトともすでに Windows へユーザーフォントとしてインストール済み**であることを MD5 ハッシュ完全一致で確認した。

| ファイル名 | サイズ (Bytes) | MD5（`025_D03` / `フォント\6_追加` / `%LOCALAPPDATA%\Microsoft\Windows\Fonts\` 3箇所完全一致） |
|---|---|---|
| `ZenMaruGothic-Light.ttf` | 3,723,392 | `0A892EA75F7241055C31EF7473B78B4C` |
| `ZenMaruGothic-Regular.ttf` | 3,832,756 | `5D12E8D9F082E4BE187524EC07FA2D71` |
| `ZenMaruGothic-Medium.ttf` | 3,810,988 | `25AC861AD6B09EB7413765468A76AF7E` |
| `ZenMaruGothic-Bold.ttf` | 3,779,008 | `1CBD95E46702254E59B3194018C5AAB2` |
| `ZenMaruGothic-Black.ttf` | 3,710,324 | `4056DC113CC18C50B4CB463EFF13CF06` |

- レジストリ登録先: `HKCU:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts`（`ZenMaruGothic-* (TrueType)`）
- 保管場所重複先: `C:\Users\user\Videos\MV制作\フォント\6_追加20261119\Zen Maru Gothic\`
- AE `MV.pickFont()` での指定候補名（推測・初回は `probe.jsx` で PostScript 名確認推奨）:
  `["ZenMaruGothic-Medium", "ZenMaruGothic-Bold", "ZenMaruGothic-Regular", "ZenMaruGothic-Black"]`

### 8.2 MV制作での運用ルール（凌さんルール §4 準拠）

- **造形特性**: 柔らかく親しみやすい端正な丸ゴシックで、5ウェイト（Light〜Black）揃っているため、**1書体の中で「本文＝Medium/Regular（66〜72px）」「強調語＝Bold/Black（400px〜）」という太さ・サイズの2段差**をつけられる。
- **絶対守るべき境界**:
  - **「書体は曲全体で統一し、サビで急にポップな書体へ替えたのは失敗」**（`01_決まりごとと好み.md` §4）。
  - したがって、明朝系やシリアス系の曲のサビ・吹き出しだけに突然 `Zen Maru Gothic` を混ぜるのはNG。**ポップ曲・日常系・可愛い系の曲で「曲全体の統一書体」として最初から採用する第3の軸**として運用する（第1軸: `Dela Gothic One` 極太、第2軸: `Shippori Mincho B1` 明朝、第3軸: `Zen Maru Gothic` 丸ゴシック）。

---

## 9. 総括：`mvae.jsx`・`expr/` 部品ライブラリへの統合設計アクション

第2回（018〜025）と第1回（`021 IVG Toolkit`）を統合し、今後の `mv-workflow` 部品整備で採用すべき具体設計をまとめる。

### 9.1 共有式ライブラリ（`expr/*.txt`）と `mvae.jsx` 連携アーキテクチャ

```text
pc/autopilot/mv/ae/
├── mvae.jsx                 # 自動ビルド用コア（既存 + MV.loadExpr / MV.backingBox 等を増設）
├── tools/
│   └── MV_ExpressionLoader.jsx  # 021 AE_ExpressionLoader のバグ修正版（ScriptUI Panels 用）
└── expr/                    # ★手動UIと自動ビルドの共通倉庫（1機能1 .txt）
    ├── easing/
    │   ├── custom_easing.txt    # 022 easing2.js 改（JS配列対応）
    │   └── spring_easing.txt    # 022 easing4.js 改（tMin発散防止・JS配列対応）
    ├── motion/
    │   ├── smooth_random.txt    # 022 smoothRandom.js 改（indexシード・任意次元対応）
    │   ├── biased_wiggle.txt    # 022 biasedWiggle3.js 改（時間窓ゲート付き）
    │   └── loop_path.txt        # 022 loopOut.js（パス専用ピンポンループ）
    ├── text/
    │   └── breakup_group.txt    # 018 Text Breakup Advanced 改（textIndex-1 補正）
    └── timing/
        ├── key_transition.txt   # 022 keySelectorTransition.js 改
        └── remap_frames.txt     # 022 remapDuration.js 改（source相対・終端クランプ）
```

- **共通テンプレート規約**: すべての `.txt` は `{{name = default}}` 形式で宣言する。
  - **手動利用時**: 改修版 `AE_ExpressionLoader.jsx` が `{{name = default}}` を自動検出し、UI入力欄にデフォルト値入りで提示する。
  - **自動利用時**: `mvae.jsx` に `MV.loadExpr(relPath, vars)` を実装し、`.txt` を読み込んで `vars` で渡されたキーを置換、未指定のキーは `= default` を自動採用して `.expression` へ流し込む。これにより**「手動ツール用の式」と「自動ビルド用の式」が1箇所で完全同期**する。

### 9.2 部品別パラメータ設計と自動化の可否／ハードル一覧

| 部品名 | 根拠素材 | 差し替え可能パラメータ設計 | 自動化可否と正直なハードル |
|---|---|---|---|
| **`MV.animatorBreakup`** | 018 (`Text Breakup Advanced`) | `groupId`("A"/"B"), `prop`({position, rotation, scale, opacity}), `slideKeys`([[t,0],[t2,1]]), `frameDelay`, `seed`, `bidir` | **完全自動化可**。ただし `mvae.jsx` からはスライダー生成＋アニメーター改名＋式代入を一貫して行うこと（リネーム後再評価バグを避けるため、必ず改名後に `.expression = ...` を設定する）。 |
| **`MV.spring` / `MV.customEase`** | 022 (`easing4.js`, `easing2.js`) | `mode`(`spring` / 30種イージング名), `tMin`, `tScale`/`tMax`, `v1`, `v2`, `mass`, `stiffness`, `damping`, `vel` | **完全自動化可**。ただし「静止画からキーが動かない」不具合を防ぐため、原則として `build_kinetic.jsx` のキーフレーム `setK()` で組める動きはキーフレームで焼き、ライブ式は「物理バネの微調整」や手動リグに使い分ける。 |
| **`MV.smoothDrift`** | 022 (`smoothRandom.js`) | `intervalSec`, `amp`, `seedOffset` | **完全自動化可**。カメラや背景レイヤーの長回し微揺らぎに無条件で使える。 |
| **`MV.biasedJolt`** | 022 (`biasedWiggle3.js`) | `tStart`, `tEnd`, `freq`, `amp`, `bias` | **完全自動化可**。必ず時間区間ゲートを必須引数にし、曲全体揺れを構造的に防ぐ。 |
| **`MV.backingBoxFX`** | 022 (`Text_BackingBox_V7.ffx`) | `exp`, `padX`, `padY`, `roundness`, `boxColor`, `boxOpacity`, `textOpacity`, `skew`, `skewText`, `offset`, `clipMode`(`none`/`textByBox`/`boxByText`), `rot` | **完全自動化可（標準エフェクト再構築版）**。`.ffx` のランダム matchName 擬似エフェクトを使わず、標準の Slider/Color/Checkbox/Point/Angle Control へ置き換えて積めば日本語AEでも100%再現可。**ハードル**: `Minimax` の半径が文字間ギャップより小さいと文字単位で団子になるため、文字サイズに応じた最低 `padX` 算出が必要。 |
| **`MV.remapFrames`** | 022 (`remapDuration.js`) | `layer`（プリコンプレイヤー）, `frameCount`（スライダーまたは定数） | **完全自動化可**。ただしプリコンプ内部の長さ・構成は事前に設計が必要。 |
| **`MV.lightLeak`** | 024 (`Clipabay`) | `clipId`(1〜12), `tCut`, `peakFrac`, `stretch`, `blend`, `opacity`, `blackFloor` | **完全自動化可**。ただし**文字レイヤーの下に配置する順序制御**と、セクション境界数箇所に絞る演出判断（`plan_check` 管理）は必須。 |
| **`MV.audioAccum`（音量累積）** | 022 (`accumulator.js`) | `audioCurve` / `threshold` / `gain` | **AE式そのままの自動適用は非推奨（要Python事前積分）**。長尺MVでAE式 `for` ループは $O(N^2)$ で激重になるため、Python でキーフレーム値配列を生成して `MV.keys()` で焼く構成が現実的。 |
| **手作業文字解体（構造分解）** | 020 (`GG分解`) | 分解モード 1〜5、プリコンプ有無 | **自動パイプライン組み込み不可（ライセンス上＋GUI操作）**。タイトルやサビ最重要語の凝ったパーツ解体だけ、凌さんがAE上で `GG分解` を手動実行する分担とする。 |
