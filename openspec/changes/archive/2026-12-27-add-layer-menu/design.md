# Design

## Context

レイヤーの状態は `src/layer.ts` が持ち、レイヤーの数は起動時に決まったまま、名前は番号から作っている。neo 最新版のレイヤーは 2 枚固定の `LayerControl` だけで、メニューに当たる実装は無い。neo の確認は `window.confirm()`（全消しなど）。そこで項目と挙動は Java 版を CheerpJ 上で動かして観察した結果に合わせる（クラスファイルの逆コンパイルはしない）。観察した主な挙動:

- メニューの項目は、空の項目、Add layer、Delete layer、Visible layers merge.、Property、区切り、Use preview（チェックボックス、初期値オン）。日本語リソースでは 新規レイヤー・削除・可視レイヤ結合・プロパティ・プレビュー表示。
- Add layer は一番上に追加し、2 枚から 2 回追加すると Layer2・Layer3。選択は変わらない。
- Delete layer は「Layer2Delete? / Undo data get resetted after merge.」（日本語リソースは「を削除しますか？ 削除後アンドゥは初期化されます。」）を Yes/No で確かめる。Layer3・Layer2・Layer1・Layer0 で Layer2 を消すと Layer3・Layer1・Layer0 になり、名前は振り直さない。選択は同じ位置の Layer3 になる。
- Property は名前の入力欄、Normal・Multiply・Reverse の選択、Yes ボタンのダイアログ。名前を変えると一覧の名前が変わる。開き直すと変えた値が入っている。
- Visible layers merge. は確認の後、何も描いていない状態では一覧に変化が無い（画素の結合）。

## Goals / Non-Goals

**Goals:**

- 新規レイヤー・削除・プロパティを、レイヤーの状態だけで完結させる。

**Non-Goals:**

- 可視レイヤ結合、プレビュー表示、メニュー先頭の空の項目（用途が不明）、名前のドラッグによる移動・結合、合成方法のキャンバスへの反映。

## Decisions

- **状態**: レイヤーを `{ name, alpha, mode }` の配列（下が先頭）で持ち、作った枚数の通し番号を別に数える。新規レイヤーの名前はこの通し番号から作る（削除の後に同じ名前を作らないため。Java 版の削除後の採番は確かめていない）。
- **一覧の作り直し**: レイヤーの増減のときだけ一覧の行を作り直し、それ以外は既存の行を描き直す（不透明度のドラッグ中に行を作り直さないため）。
- **メニュー**: ツールバーの描画方法の一覧と同じ `neo-list` の見た目で、メニューボタンの下に開く。項目の `click` で実行し、`document` の `pointerdown` で外を押したら閉じる。
- **削除の確認**: neo と同じく `window.confirm()` を使う。文言は日本語リソースのうち「（名前）を削除しますか？」だけにする（アンドゥはまだ無いため「削除後アンドゥは初期化されます。」は出さない）。1 枚のときは確認も出さない（0 枚にしないため。Java 版の 1 枚での挙動は確かめていない）。
- **プロパティのダイアログ**: `src/layer-property.ts` の `openLayerProperty(container, config, layer, onApply)` が、描画画面の中央に `createWindow` のウインドウ（× 付き）で、`<input>`・`<select>`・「了解」ボタンを出す。合成方法の表示名は日本語リソースの ノーマル・乗算・反転 とし、値は `normal`・`multiply`・`reverse` で持つ。

## Risks / Trade-offs

- [削除後の採番と 1 枚での削除が Java 版と違う可能性] → 確かめられたら spec を更新する。
