export const $ = (id) => document.getElementById(id);

const present = (child) => child !== null && child !== undefined && child !== false;

export function element(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(present));
  return node;
}

export function fill(node, ...children) {
  node.replaceChildren(...children.filter(present));
}

export function link(href, text) {
  const once = (event) => {
    if (event.detail > 1) event.preventDefault();
  };
  return element("a", { href, textContent: text, target: "_blank", rel: "noopener", onclick: once });
}

export function edged(node) {
  const edges = () => {
    const { paddingTop, paddingBottom } = getComputedStyle(node);
    node.classList.toggle("more-up", node.scrollTop > parseFloat(paddingTop) + 2);
    node.classList.toggle("more-down", node.scrollTop + node.clientHeight < node.scrollHeight - parseFloat(paddingBottom) - 2);
  };
  node.addEventListener("scroll", () => edges());
  new ResizeObserver(() => edges()).observe(node);
  return node;
}

export const scroller = (...children) => edged(element("div", { className: "scroll" }, ...children));
