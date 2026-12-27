/** ツールバーに置くレイヤーの行を作る。 */
export function createLayerRow(config: Record<string, string>): HTMLElement {
  const count = Math.max(0, parseInt(config["layer_count"] ?? "", 10) || 0) || 2;
  const visible = Array.from({ length: count }, () => true);
  let current = 0;

  const row = document.createElement("div");
  row.id = "neo-layer";
  row.className = "neo-layer";
  row.style.backgroundColor = config["tool_color_bar"] ?? "#ddddff";
  row.style.color = config["tool_color_text"] ?? "#773333";
  row.style.borderColor = config["tool_color_frame"] ?? "#000000";

  const render = () => {
    row.textContent = `ﾚｲﾔｰ${current}`;
    row.classList.toggle("neo-hidden", !visible[current]);
  };
  row.addEventListener("click", () => {
    current = (current + 1) % count;
    render();
  });
  row.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    visible[current] = !visible[current];
    render();
  });

  render();
  return row;
}
