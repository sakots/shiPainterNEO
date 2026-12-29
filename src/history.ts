/** 取り消し・やり直しできる 1 回の操作 */
export interface Operation {
  undo(): void;
  redo(): void;
}

export interface History {
  /** 操作を記録する。取り消した後なら、やり直せる操作を捨てる。 */
  push(operation: Operation): void;
  undo(): void;
  redo(): void;
  clear(): void;
  /** 記録した操作の回数。取り消しても減らない。 */
  count: number;
  /** 記録・取り消し・やり直しの後に呼ぶ */
  onChange: () => void;
}

const toCount = (value: string | undefined, fallback: number) => Math.max(1, parseInt(value ?? "", 10) || fallback);

/** 起動パラメータ `undo`・`undo_in_mg` で決まる、取り消せる回数 */
export function historyLimit(config: Record<string, string>): number {
  const group = toCount(config["undo_in_mg"], 15);
  return Math.ceil(toCount(config["undo"], 90) / group) * group - 1;
}

/** `historyLimit` の回数まで操作を記録する。 */
export function createHistory(config: Record<string, string>): History {
  const limit = historyLimit(config);
  const operations: Operation[] = [];
  // 取り消していない操作の数
  let position = 0;

  const history: History = {
    push(operation) {
      operations.splice(position, operations.length - position, operation);
      if (operations.length > limit) operations.shift();
      position = operations.length;
      history.count++;
      history.onChange();
    },
    undo() {
      if (position === 0) return;
      operations[--position]!.undo();
      history.onChange();
    },
    redo() {
      if (position === operations.length) return;
      operations[position++]!.redo();
      history.onChange();
    },
    clear() {
      operations.length = 0;
      position = 0;
    },
    count: 0,
    onChange() {},
  };
  return history;
}
