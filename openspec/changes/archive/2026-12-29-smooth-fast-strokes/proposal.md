# Proposal

## Why

速く描くと、線が角ばったり、なぞった所からずれたりする。ブラウザーは画面の更新ごとに 1 回だけ位置を知らせ、間に通った位置はまとめてしまうため。

## What Changes

- まとめられた途中の位置も、間が離れていれば線に使う。

## Capabilities

### Modified Capabilities

- `drawing`: 速く動かしたときの線の通り道。

## Impact

描画と、動画に記録する点。起動パラメータと npch の形は変わらない。
