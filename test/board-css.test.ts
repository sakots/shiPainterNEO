import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { Neo } from "../src/neo";

it("中央寄せの場所に置いても文字を左に寄せる", () => {
  const board = `section { text-align: center; }`;
  const css = readFileSync("src/neo.css", "utf8");
  document.head.innerHTML = `<style>${css}</style><style>${board}</style>`;
  document.body.innerHTML = `<section><applet-dummy name="paintbbs"></applet-dummy></section>`;
  Neo.init();
  Neo.start();

  expect(getComputedStyle(document.querySelector("#neo-container")!).textAlign).toBe("left");
});
