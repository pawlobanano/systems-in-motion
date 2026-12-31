import { element } from "./dom.js";
import { copier, write } from "./copy.js";

const sends = () => matchMedia("(pointer: coarse)").matches && Boolean(navigator.share);
const left = ({ name }) => ["AbortError", "InvalidStateError"].includes(name);

export const course = (text) => ({ title: "Systems in Motion", text, url: new URL("./", location.href).href });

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

function field(url, name, back) {
  const node = element("input", { type: "text", className: "address", readOnly: true, value: url, title: name, ariaLabel: name });
  node.onblur = () => node.remove();
  node.onkeydown = (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    back.focus();
  };
  return node;
}

export function chain(make, { label, name, sent, done, take }) {
  const direct = sends();
  const copy = copier(direct ? sent : name, { done }, () => make().url, "link", offer);
  const [button] = copy.children;
  const press = button.onclick;
  if (label) button.append(element("span", { className: "link-words" }, label));
  if (direct) button.onclick = () => navigator.share(make()).catch((error) => left(error) || press());

  function offer(url) {
    const address = field(url, take, button);
    copy.parentElement.append(address);
    address.focus({ preventScroll: true });
    address.select();
  }

  return copy;
}

export function share({ make, words }) {
  const node = element("div", { className: "share" });
  let named = "";

  return {
    node,
    draw() {
      const { name } = words();
      if (name === named) return;
      named = name;
      node.replaceChildren(chain(make, words()));
    },
  };
}
