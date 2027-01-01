export function bring(changed) {
  let state = "";
  let wanted = null;

  function set(next) {
    state = next;
    changed();
  }

  function drop() {
    if (!wanted) return;
    wanted = null;
    set("");
  }

  return {
    ask(work, show) {
      const own = (wanted = {});
      set("waits");
      return work(() => wanted === own).then(
        (found) => {
          if (wanted !== own) return;
          drop();
          show(found);
        },
        (error) => {
          console.warn(error);
          if (wanted === own) set("failed");
        },
      );
    },
    drop,
    state: () => state,
  };
}
