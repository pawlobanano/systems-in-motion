import { Barriers } from "./barriers.js";
import { Calls } from "./calls.js";
import { Herds } from "./herds.js";
import { Story } from "./story.js";
import { Traffic } from "./traffic.js";

export const runOf = (scene) => (scene.story ? [Story, "look"] : scene.calls ? [Calls, "desk"] : scene.herd ? [Herds, "herd"] : scene.barrier ? [Barriers, "barrier"] : [Traffic]);
