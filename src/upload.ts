import type { Autosave, Work } from "./autosave";
import { messages } from "./i18n";
import { encodeNpch, type SavedLayers } from "./npch";

/** ページを移る。テストで差し替えられるようにオブジェクトにしている。 */
export const navigation = {
  go(url: string): void {
    window.location.href = url;
  },
};

/** 長さを 10 進 8 桁の 0 埋めにする */
const length8 = (size: number): string => String(size).padStart(8, "0");

/** 拡張ヘッダ。コールバックの文字列、無ければ `send_header` に、指定された項目を前置する。 */
function sendHeader(config: Record<string, string>, { count, time }: Work): string {
  const fromCallback = window.paintBBSCallback?.("header");
  const header = typeof fromCallback === "string" && fromCallback ? fromCallback : config["send_header"] ?? "";
  const timerField = config["send_header_timer"] === "true" ? `timer=${time}&` : "";
  const countField = config["send_header_count"] === "true" ? `count=${count}&` : "";
  const imageField = config["send_header_image_type"] === "true" ? "image_type=png&" : "";
  return timerField + countField + imageField + header;
}

/** npch を足した合計が `neo_max_pch`（MB）に収まるか。無いか 0 以下なら無制限。 */
function fits(config: Record<string, string>, header: string, png: Blob, npch: Blob): boolean {
  const limit = Number(config["neo_max_pch"]);
  return !(limit > 0) || new Blob([header, png, npch]).size <= limit * 1024 * 1024;
}

/** 送る本体。Java 版しぃペインターと同じ形式か、`neo_send_with_formdata` なら FormData。 */
function sendBody(config: Record<string, string>, header: string, png: Blob, npch: Blob | null): Blob | FormData {
  if (config["neo_send_with_formdata"] === "true") {
    const form = new FormData();
    form.append("header", header);
    form.append("picture", png, "blob");
    if (npch) form.append("pch", npch, "blob");
    return form;
  }
  const headerBytes = new TextEncoder().encode(header);
  return new Blob(
    [config["header_magic"] || "S", length8(headerBytes.length), headerBytes, length8(png.size), "\r\n", png, ...(npch ? [length8(npch.size), npch] : [])],
    { type: "application/octet-stream" },
  );
}

/** 掲示板が決めた手数か時間に足りなければ、代わりに移るページ */
function refusalUrl(config: Record<string, string>, { count, time }: Work): string | undefined {
  if (config["neo_emulate_security_error"] !== "true") return undefined;
  const short = count < Number(config["security_click"]) || time < Number(config["security_timer"]) * 1000;
  return short ? config["security_url"] : undefined;
}

/**
 * 「投稿」が押されたときの処理を返す。確認してから表示中の絵を PNG に（指定があればレイヤーも npch に）して `url_save` に送り、
 * 自動保存を消してから応答に従ってページを移るか、エラーを表示して `button` を押せるように戻す。
 */
export function createUploader(
  canvas: HTMLCanvasElement,
  config: Record<string, string>,
  snapshot: () => SavedLayers,
  work: () => Work,
  handleExit: () => (() => void) | undefined,
  autosave: () => Autosave,
): (button: HTMLButtonElement) => Promise<void> {
  return async (button) => {
    const check = window.paintBBSCallback?.("check");
    if (check === false || check === 0 || check === "false" || check === "0") return;
    const skipConfirm = check === true || check === 1 || check === "true" || check === "1";
    if (!skipConfirm && !window.confirm(messages().confirmSubmit)) return;

    button.disabled = true;
    const submittedWork = work();
    const refusal = refusalUrl(config, submittedWork);
    if (refusal) {
      await autosave().flush();
      button.disabled = false;
      return navigation.go(new URL(refusal, location.href).href);
    }
    const fail = (message: string) => {
      button.disabled = false;
      window.alert(message);
    };
    try {
      // 送る間に描き足されても絵とずれないよう、PNG と同じ時点のレイヤーを写しておく
      const layers = config["thumbnail_type"] === "animation" ? snapshot() : null;
      // 対象は ES2020 なので Promise.withResolvers は使えない
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!png) return fail(messages().submitFailed);
      const header = sendHeader(config, submittedWork);
      let npch: Blob | null = null;
      if (layers) {
        /** 送れる大きさの npch。作れないか大きすぎれば null。 */
        const pack = async (saved: SavedLayers) => {
          const data = await encodeNpch(saved, canvas.width, canvas.height).then((file) => new Blob([file]), () => null);
          return data && fits(config, header, png, data) ? data : null;
        };
        const { animation, ...layersOnly } = layers;
        npch = await pack(layers);
        let question = npch ? "" : messages().confirmWithoutLayers;
        if (!npch && animation) {
          npch = await pack(layersOnly);
          if (npch) question = messages().confirmWithoutSteps;
        }
        if (question && !window.confirm(question)) {
          button.disabled = false;
          return;
        }
      }
      const body = sendBody(config, header, png, npch);
      const response = await fetch(new URL(config["url_save"] ?? "", location.href).href, {
        method: "POST",
        mode: "same-origin",
        headers: { "X-Requested-With": "PaintBBS" },
        body,
      });
      if (!response.ok) return fail(messages().submitFailed);
      const text = await response.text();
      const error = /^error\n/m.exec(text);
      if (error) return fail(text.slice(error.index + error[0].length));
      if (config["neo_validate_exact_ok_text_in_response"] === "true" && text !== "ok") return fail(messages().submitFailed);

      await autosave().discard();
      const exit = handleExit();
      if (typeof exit === "function") return exit();
      const next = text.startsWith("URL:") ? text.slice(4) : config["url_exit"] || "finish.cgi";
      navigation.go(new URL(next, location.href).href);
    } catch {
      fail(messages().submitFailed);
    }
  };
}
