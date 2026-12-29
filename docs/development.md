# 開発

ShiPainterNEOを開発する方向けの説明です。進め方の決まり（資料・テスト・実装の順、コミットの書式、公開の手順）は [AGENTS.md](../AGENTS.md) にあります。

## 準備

Node.js（`mise.toml` の版）とpnpmを使います。

```bash
pnpm install
```

## よく使うコマンド

```bash
pnpm build      # dist/s-neo.js と dist/s-neo.css を生成
pnpm test       # テスト（vitest、happy-dom）
pnpm typecheck  # 型検査
```

GitHubに送ると、同じ型検査・テスト・ビルドが自動で走ります（`.github/workflows/check.yml`）。Node.jsの版を変えるときは、`mise.toml` とこのファイルの両方を直してください。

ブラウザーで確かめるときは、`pnpm build` のあとでリポジトリのルートをHTTPで配信し、`test/index.html` を開きます。

```bash
python3 -m http.server 8000
# http://localhost:8000/test/index.html
```

## OpenSpecによる変更管理

仕様と変更の記録にOpenSpecを使います。

### 資料の役割

- `openspec/specs/`: 実装済みの機能の要件と受け入れシナリオ。変更をアーカイブするときに差分を反映します。
- `openspec/changes/<変更名>/`: 作業中の提案（`proposal.md`）、仕様差分（`specs/`）、設計（`design.md`）、タスク（`tasks.md`）。
- `openspec/changes/archive/`: 完了した変更の記録。Java版を測った結果と、Java版との差もここに残ります。
- `docs/`: 人向けの使い方・組み込み・しくみの資料。
- `README.md`・`changelog.md`: 更新履歴。

### 作業の流れ

修正や機能追加は1回に1つとし、`main` 以外のブランチで進めます。ompでCodexを使う場合は、以下の段階ごとにコミットします。それ以外は原則として、修正や機能追加1つにつき1コミットです。

1. **資料:** `openspec/changes/<変更名>/` に提案・仕様差分・設計・タスクを書き、`README.md` と `changelog.md` に更新履歴を追記します。`openspec validate <変更名> --strict` で検証してからコミットします。
2. **テスト:** 仕様のシナリオに対応するテストを `test/` に書き、失敗することを確かめてからコミットします。
3. **実装:** 最小限の実装でテストを通し、`pnpm test`・`pnpm typecheck`・`pnpm build` を確かめてからコミットします。
4. **仕上げ:** 不要なコードと資料の矛盾がないか確かめます。`openspec archive <変更名> -y` で仕様に反映し、`openspec validate --specs --strict` が通ることを確かめてコミットします。

成果物の本文は日本語で書きます。`## ADDED Requirements`、`### Requirement:`、`#### Scenario:` などの見出しと `SHALL`・`MUST` は検証に使うので変えません。

## テストの書き方

- テストは `test/<機能>.test.ts` に置きます。`Neo.init()` と `Neo.start()` で実際の描画画面を組み立て、ボタンのクリックやポインタイベントで操作します。
- happy-domにはキャンバスの描画がないので、`getContext` を差し替えて `putImageData` に渡された画像を調べます。
- `getBoundingClientRect` は、`HTMLElement.prototype` を `vi.spyOn` で差し替えるとキャンバスにも効いてしまいます。キャンバスには要素に直接関数を持たせてください。
- Java版を測って合わせた値は、測定値と許容する差（例: 2段階以内）をシナリオに書き、そのままテストにします。

## Java版の動作を調べる

描き方をJava版に合わせるときは、[しくみ](architecture.md#java版に合わせる方法)にある方法で動作を外から観察します。

- Java版は `archive/spainter_all.jar`、説明書は `archive/Readme_Shichan.html` にあります。
- クラスファイルの逆コンパイルと、Java版のリソース画像の利用はしません。
- 測った値、求めた規則、比べた結果は、変更の `design.md` に書きます。

## 公開

「リリースして」と依頼されたときだけ、`main` から `vX.Y.Z` のタグでGitHubのリリースを作ります。リリースノートは `changelog.md` の該当バージョンから作り、`shiPainterNEO_vX.Y.Z` の7z・tar.gz・zipを添付します。詳しくは [AGENTS.md](../AGENTS.md) を参照してください。

## 資料の翻訳

`docs/en/`、`docs/zh-Hans/`、`docs/zh-Hant/`、`docs/ko/`、`docs/es/`、`docs/pt/` に、READMEと利用者・設置者向けの資料の翻訳を置いています。日本語版が元です。日本語版を直したら、同じ変更で各言語版の該当箇所も直してください。「しくみ」「開発」と更新履歴は日本語だけです。
