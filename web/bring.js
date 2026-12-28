export function bring(open, changed) {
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
    ask(lesson, show) {
      const own = (wanted = {});
      set("waits");
      return open(lesson).then(
        () => {
          if (wanted !== own) return;
          drop();
          show();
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
