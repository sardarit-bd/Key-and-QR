import test from "node:test";
import assert from "node:assert/strict";
import {
  GIFT_PERSONALIZATION_FEE,
  calculateGiftPersonalizationFee,
} from "./giftPricing.utils.js";

test("returns $0 for non-gift cart items", () => {
  assert.equal(
    calculateGiftPersonalizationFee({
      items: [{ purchaseType: "self", giftMessage: null }],
    }),
    0
  );
});

test("returns $0 for gift item with empty message", () => {
  assert.equal(
    calculateGiftPersonalizationFee({
      items: [{ purchaseType: "gift", giftMessage: "   " }],
    }),
    0
  );
});

test("returns $5 for qualifying gift item with personalized message", () => {
  assert.equal(
    calculateGiftPersonalizationFee({
      items: [{ purchaseType: "gift", giftMessage: "Thinking of you!" }],
    }),
    GIFT_PERSONALIZATION_FEE
  );
});

test("returns $5 once even when multiple gift messages exist", () => {
  assert.equal(
    calculateGiftPersonalizationFee({
      items: [
        {
          purchaseType: "gift",
          giftMessages: [
            { tagIndex: 1, message: "Hello 1" },
            { tagIndex: 2, message: "Hello 2" },
          ],
        },
      ],
    }),
    5
  );
});
