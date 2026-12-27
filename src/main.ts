import { Neo } from "./neo";

window.Neo = Neo;
document.neo = Neo;

document.addEventListener("DOMContentLoaded", () => {
  if (Neo.init()) Neo.start();
});
