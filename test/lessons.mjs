import { lessons, open } from "../web/lessons/index.js";

await Promise.all(lessons.map(open));

export * from "../web/lessons/index.js";
