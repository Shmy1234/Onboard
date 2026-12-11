import { test } from "node:test";
import assert from "node:assert";
import { route } from "../src/routes/notes.js";

test("route is a function", () => {
  assert.equal(typeof route, "function");
});
