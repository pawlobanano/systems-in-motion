const reach = ({ options, min, max }) => options?.map(({ id }) => id) ?? Array.from({ length: max - min + 1 }, (_, i) => min + i);

export const every = ({ controls }) => controls.reduce((all, control) => all.flatMap((values) => reach(control).map((value) => ({ ...values, [control.id]: value }))), [{}]);

export const shown = ({ test, [test]: setting, crash }) => [test, setting, ...(test === "service" ? [crash] : [])].join(" ");

export const scenes = (lab) => Object.fromEntries(every(lab).map((values) => [shown(values), lab.step(values).scene]));
