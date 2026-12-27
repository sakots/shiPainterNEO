## MODIFIED Requirements

### Requirement: グローバル API
システムは、`s-neo.js` の読み込み時に `window.Neo` と `document.neo` に同じオブジェクトを公開しなければならない（SHALL）。このオブジェクトは `version`、`config`、`params`、`init()`、`start()` を持たなければならない（SHALL）。

#### Scenario: 読み込み直後に設定できる
- **WHEN** `s-neo.js` を読み込んだ直後のスクリプトで `Neo.params = { paintbbs: {...} }` を設定する
- **THEN** その設定が `DOMContentLoaded` 時の起動に使われる
