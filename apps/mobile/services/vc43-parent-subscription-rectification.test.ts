/**
 * VC43 — Parent subscription rectification (source / safe local checks).
 * No live Razorpay charges, no production DB writes.
 * Run: node --test services/vc43-parent-subscription-rectification.test.ts  (from apps/mobile)
 */
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { describe, it } = require("node:test");

const root = join(__dirname, "..");

function read(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

describe("VC43 parent subscription rectification", () => {
  it("exposes Razorpay/Cashfree plan checkout on Android (not iOS-only web)", () => {
    const sub = read("app/subscription.tsx");
    assert.match(sub, /const WEB_CHECKOUT = Platform\.OS !== "ios"/);
    assert.doesNotMatch(sub, /const WEB_CHECKOUT = Platform\.OS === "web"/);
    assert.match(sub, /\/payments\/plans/);
    assert.match(sub, /\/agreements\?planId=/);
  });

  it("does not show Google Play “not open yet” when Play Billing is disabled", () => {
    const sub = read("app/subscription.tsx");
    assert.match(sub, /googlePlayEnabled/);
    assert.match(sub, /Platform\.OS === "android" && googlePlayEnabled/);
  });

  it("passes planId through agreements on Android into Razorpay checkout", () => {
    const agree = read("app/agreements.tsx");
    assert.match(agree, /const planId = Platform\.OS === "ios" \? undefined : params\.planId/);
    assert.match(agree, /openRazorpayCheckout/);
    assert.match(agree, /\$\{paymentsBase\}\/orders/);
    assert.match(agree, /\$\{paymentsBase\}\/verify/);
    assert.match(agree, /\$\{paymentsBase\}\/cancel/);
  });

  it("restores native Razorpay SDK open (Live keys come from existing backend order)", () => {
    const native = read("services/razorpay.native.ts");
    assert.match(native, /react-native-razorpay/);
    assert.match(native, /RazorpayCheckout\.open/);
    assert.match(native, /CheckoutCancelled/);
    assert.doesNotMatch(native, /subscribe through Google Play/);
  });

  it("keeps iOS without an in-app purchase path", () => {
    const sub = read("app/subscription.tsx");
    assert.match(sub, /Platform\.OS === "ios"/);
    assert.match(sub, /can't be purchased in the iPhone app yet/);
  });

  it("declares react-native-razorpay for the next Android native build", () => {
    const pkg = JSON.parse(read("package.json"));
    assert.ok(pkg.dependencies["react-native-razorpay"]);
  });
});
