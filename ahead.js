import { open } from "./lessons/index.js";
import { whereabouts } from "./whereabouts.js";

open(whereabouts().address().lesson).catch(() => {});
