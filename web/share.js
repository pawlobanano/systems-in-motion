import { element } from "./dom.js";
import { copier, write } from "./copy.js";

const sends = () => matchMedia("(pointer: coarse)").matches && Boolean(navigator.share);
const left = ({ name }) => name === "AbortError";

export async function pass(box, page) {
  if (sends()) {
    const error = await navigator.share(page).then(
      () => null,
      (error) => error,
    );
    if (!error || left(error)) return "";
  }
  return (await write(box, page.url)) ? "done" : "failed";
}

export function share({ make, words }) {
  const node = element("div", { className: "share" });
  let named = "";

  function offer(url) {
    const { take } = words();
    const field = element("input", { type: "text", readOnly: true, value: url, title: take, ariaLabel: take });
    field.onblur = () => field.remove();
    field.onkeydown = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      node.querySelector("button").focus();
    };
    node.append(field);
    field.focus({ preventScroll: true });
    field.select();
  }

  function build() {
    const { label, name, sent, done } = words();
    const direct = sends();
    const copy = copier(direct ? sent : name, { done }, () => make().url, "link", offer);
    const [button] = copy.children;
    button.append(element("span", { className: "link-words" }, label));
    const press = button.onclick;
    if (direct) button.onclick = () => navigator.share(make()).catch((error) => left(error) || press());
    node.replaceChildren(copy);
  }

  return {
    node,
    draw() {
      const { name } = words();
      if (name === named) return;
      named = name;
      build();
    },
  };
}
