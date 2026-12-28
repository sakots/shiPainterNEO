/** `Neo.params` の形。`paintbbs` が描画画面、`pch` が再生画面の起動パラメータ。 */
export type BootParams = Record<string, Record<string, unknown>>;

/** Java の色指定 `#12345` を `#012345` にし、真偽値を小文字にそろえる。 */
export function fixConfig(value: string): string {
  if (/^#[0-9a-fA-F]{5}$/.test(value)) return `#0${value.slice(1)}`;
  const lower = value.toLowerCase();
  if (lower === "true" || lower === "false") return lower;
  return value;
}

/** `params` が空でなければその `name` を、そうでなければ起動対象の `param` タグを読む。 */
export function readParams(applet: Element, params: BootParams | undefined, name: string): Record<string, string> {
  const config: Record<string, string> = {};
  if (params && Object.keys(params).length > 0) {
    for (const [key, value] of Object.entries(params[name] ?? {})) {
      config[key] = fixConfig(String(value));
    }
    return config;
  }
  for (const param of applet.querySelectorAll<Element>("param")) {
    const key = param.getAttribute("name");
    if (key) config[key] = fixConfig(param.getAttribute("value") ?? "");
  }
  return config;
}
