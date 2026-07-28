import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cursorSchema } from "../schemas/collaborationSchemas";

describe("collaboration schemas", () => {
  it("validates cursor payloads used by cursor.move", () => {
    const cursor = cursorSchema.parse({ x: 120, y: 240, target: "node-1", viewport: { zoom: 1.2 } });
    assert.equal(cursor.x, 120);
    assert.equal(cursor.target, "node-1");
  });
});
