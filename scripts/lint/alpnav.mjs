import { commentRatchet } from "./comment-ratchet.mjs";

const plugin = { meta: { name: "alpnav" }, rules: { "comment-ratchet": commentRatchet } };

export default plugin;
