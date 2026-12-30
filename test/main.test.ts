import { expect, it, vi } from "vitest";
import { versionLabel } from "../src/container";
import { Neo } from "../src/neo";
import "../src/main";

it("window.Neo と document.neo を公開し、DOMContentLoaded で Neo.params に従って起動する", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  expect(window.Neo).toBe(Neo);
  expect(document.neo).toBe(Neo);
  expect(typeof Neo.version).toBe("string");

  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  window.Neo.params = { paintbbs: { image_width: 120, image_height: 80 } };
  document.dispatchEvent(new Event("DOMContentLoaded"));

  const canvas = document.getElementById("neo-canvas") as HTMLCanvasElement;
  expect(canvas.width).toBe(120);
  expect(canvas.height).toBe(80);
  expect(document.querySelector("#neo-container #neo-version")?.textContent).toBe("しぃペインターNEO 1.0.0β16");
});

it("版の表示は、描いているページを残して oekakibbs.moe を開き、日本語以外では英字の名前にする", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  document.body.innerHTML = '<div lang="en"><div class="neo-applet-paintbbs"></div></div>';
  Neo.params = { paintbbs: {} };
  Neo.init();
  Neo.start();
  const link = document.querySelector<HTMLAnchorElement>("#neo-version")!;
  expect(link.textContent).toBe("ShiPainterNEO 1.0.0β16");
  expect(link.getAttribute("href")).toBe("https://oekakibbs.moe");
  expect(link.target).toBe("_blank");
});

it.each([
  ["1.0.0-alpha", "1.0.0α"],
  ["1.0.0-alpha.2", "1.0.0α2"],
  ["1.0.0-beta.1", "1.0.0β1"],
  ["1.0.0", "1.0.0"],
])("バージョン %s を %s と表示する", (version, label) => {
  expect(versionLabel(version)).toBe(label);
});
