## MODIFIED Requirements

### Requirement: 起動対象の検出
システムは、文書順で最初に見つかった `name="paintbbs"` の `applet` 要素、`name="paintbbs"` の `applet-dummy` 要素、または `neo-applet-paintbbs` クラスを持つ要素を起動対象としなければならない（SHALL）。無ければ、同じ書き方で名前が `pch` の要素を再生画面の起動対象とし、起動パラメータは `Neo.params` の `pch` から読まなければならない（SHALL）。`Neo.init()` は起動対象が見つかれば `true`、無ければ `false` を返さなければならない（SHALL）。

#### Scenario: applet-dummy タグを検出する
- **WHEN** ページに `<applet-dummy name="paintbbs">` があり `Neo.init()` を呼ぶ
- **THEN** `true` が返る

#### Scenario: クラス指定の要素を検出する
- **WHEN** ページに `<div class="neo-applet-paintbbs">` があり `Neo.init()` を呼ぶ
- **THEN** `true` が返る

#### Scenario: 再生画面
- **WHEN** ページに `<div class="neo-applet-pch">` だけがあり、`Neo.init()` と `Neo.start()` を呼ぶ
- **THEN** その位置に再生画面が表示される

#### Scenario: 起動対象が無い
- **WHEN** ページに起動対象が無い状態で `Neo.init()` を呼ぶ
- **THEN** `false` が返り、ページは変更されない
