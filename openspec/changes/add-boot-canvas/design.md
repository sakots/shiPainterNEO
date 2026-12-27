# Design

## Context

リポジトリにはソースもビルド設定も無い。外部仕様は neo 最新版（funige/neo `src/container.js` の `Neo.init` / `extractBootConfig` / `initConfig` / `Neo.start`）に合わせる。Java 版しぃペインター（`archive/`）は同梱の `Readme_Shichan.html` を仕様資料として参照する。同 Readme はクラスファイルのリバースエンジニアリングと、テクスチャ等リソースのしぃちゃん製以外のツールでの利用を禁じているため、`spainter_all.jar` の逆コンパイルや `res.zip` / `tt_def.zip` の流用はしない。

## Goals / Non-Goals

**Goals:**

- ビルドとテストの基盤を用意し、以後の機能を TDD で積み上げられるようにする。
- neo 用に書かれた掲示板 HTML で起動し、キャンバスを表示する。

**Non-Goals:**

- ツールバー、パレット、描画、レイヤー、アンドゥ、投稿、動画、多言語化。
- neo 独自パラメータ（`neo_*`）の挙動。読み込んで `Neo.config` に入れるだけとする。
- 起動対象の CSS からの色読み込み（neo の `readStyles`）。

## Decisions

- **ビルド**: esbuild で `src/main.ts` を IIFE 1 ファイルにまとめ `dist/neo.js` を出力し、`src/neo.css` を `dist/neo.css` にコピーする。neo と同じファイル名にすることで、既存の掲示板 HTML の読み込み記述を変えずに差し替えられる。型検査は `tsc --noEmit` に分ける（esbuild は型を見ないため）。
- **グローバル公開**: `src/neo.ts` で `Neo` オブジェクトを作り、エントリの `src/main.ts` が `window.Neo` / `document.neo` へ代入し `DOMContentLoaded` を登録する。テストは `Neo` を直接 import でき、グローバル汚染はエントリに閉じる。
- **モジュール分割**: 設定読み込み（`config.ts`: 起動対象の検出、パラメータ抽出、値の正規化、既定値付きの数値・色の取得）と DOM 生成（`container.ts`）に分ける。設定は副作用の無い関数にしてテストしやすくする。
- **テスト**: Vitest + happy-dom。jsdom より軽く、DOM 構造と属性の検証には十分。happy-dom は 2D コンテキストの描画結果を持たないため、キャンバスの塗りは `image_bkcolor` の解決値を単体テストし、実際の表示はブラウザで確認する。
- **アプレットサイズ既定値**: 未指定時の 450×470 は neo の `neo-pageView` 初期スタイルに合わせる。

## Risks / Trade-offs

- [neo の起動処理が今後変わる] → 仕様は spec に固定し、neo 追従時は spec を先に更新する。
- [キャンバスの塗りを自動テストできない] → 色の解決をテストで担保し、塗り処理自体は 1 行の `fillRect` に留める。
