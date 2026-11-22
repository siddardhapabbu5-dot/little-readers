import assert from "node:assert/strict";
import {
  androidLayoutKind,
  contentMaxWidth,
  gridColumns,
  isTabletWidth,
} from "./layout";

assert.equal(androidLayoutKind(390), "phone");
assert.equal(androidLayoutKind(599), "phone");
assert.equal(androidLayoutKind(600), "tablet");
assert.equal(androidLayoutKind(899), "tablet");
assert.equal(androidLayoutKind(900), "largeTablet");

assert.equal(isTabletWidth(390), false);
assert.equal(isTabletWidth(768), true);

assert.equal(contentMaxWidth(390), undefined);
assert.equal(contentMaxWidth(768), 720);
assert.equal(contentMaxWidth(1024), 840);

assert.equal(gridColumns(390), 2);
assert.equal(gridColumns(768), 2);
assert.equal(gridColumns(1024), 3);

console.log("layout.test.ts: ok");
