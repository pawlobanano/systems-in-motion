const SKIP = ".stage, .vignette, .hover-card, .pin, .sleep, .wheel-layer, .wheel, .boot, svg, script";

function words(ctx, node, style) {
  const range = document.createRange();
  ctx.font = style.font;
  ctx.fillStyle = style.color;
  for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
    range.setStart(node, index);
    range.setEnd(node, index + word.length);
    const box = range.getBoundingClientRect();
    ctx.fillText(word, box.left, box.top + box.height * 0.77);
  }
}

function paint(ctx, node, area) {
  if (node.nodeType === Node.TEXT_NODE) words(ctx, node, getComputedStyle(node.parentNode));
  if (node.nodeType !== Node.ELEMENT_NODE || node.matches(SKIP)) return false;
  const box = node.getBoundingClientRect();
  if (box.right < area.left || box.left > area.right || box.bottom < area.top || box.top > area.bottom) return false;
  const style = getComputedStyle(node);
  if (style.visibility === "hidden" || style.opacity === "0") return false;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(box.left, box.top, box.width, box.height, parseFloat(style.borderTopLeftRadius) || 0);
  for (const colour of [style.backgroundColor, style.backgroundImage.match(/rgba?\([^)]*\)/g)?.at(-1)]) {
    if (!colour) continue;
    ctx.fillStyle = colour;
    ctx.fill();
  }
  if (parseFloat(style.borderTopWidth)) {
    ctx.strokeStyle = style.borderTopColor;
    ctx.stroke();
  }
  if (style.overflowY !== "visible") ctx.clip();
  for (const child of node.childNodes) paint(ctx, child, area);
  ctx.restore();
  return true;
}

export function backdrop(canvas, area, scene, ratio) {
  const ctx = canvas.getContext("2d");
  canvas.width = Math.round((area.right - area.left) * ratio);
  canvas.height = Math.round((area.bottom - area.top) * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, -area.left * ratio, -area.top * ratio);
  ctx.beginPath();
  ctx.rect(area.left, area.top, area.right - area.left, area.bottom - area.top);
  ctx.rect(scene.left, scene.top, scene.width, scene.height);
  ctx.fillStyle = getComputedStyle(document.body).backgroundColor;
  ctx.fill("evenodd");
  const outside = area.left < scene.left || area.right > scene.right || area.top < scene.top || area.bottom > scene.bottom;
  return [...document.body.children].map((child) => paint(ctx, child, area)).some(Boolean) || outside;
}
