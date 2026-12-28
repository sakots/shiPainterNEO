# Proposal

## Why

Java 版では消し・薄消・四角消の「塗潰し」で、つながった同じ色の範囲をまとめて消せるが、今は何も起きない。

## What Changes

- 消し・薄消・四角消の「塗潰し」で、押した所とつながる同じ色の範囲を消す。

## Capabilities

### Modified Capabilities

- `drawing`: 塗潰しで消す。

## Impact

`src/painter.ts`。
