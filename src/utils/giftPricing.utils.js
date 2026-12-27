export const GIFT_PERSONALIZATION_FEE = 5;

const hasNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const hasNonEmptyGiftMessageEntry = (entries) =>
  Array.isArray(entries) && entries.some((entry) => hasNonEmptyString(entry?.message));

/**
 * Mirrors backend server-authoritative gift fee rule:
 * Adds exactly $5 when the Gift Option is selected with a non-empty personalized message.
 */
export const calculateGiftPersonalizationFee = ({
  items = [],
  purchaseType = "self",
  giftMessage = null,
  giftMessages = [],
} = {}) => {
  const isGiftOrder =
    purchaseType === "gift" ||
    (Array.isArray(items) && items.some((item) => item?.purchaseType === "gift"));

  if (!isGiftOrder) {
    return 0;
  }

  if (hasNonEmptyString(giftMessage) || hasNonEmptyGiftMessageEntry(giftMessages)) {
    return GIFT_PERSONALIZATION_FEE;
  }

  const hasItemGiftMessage =
    Array.isArray(items) &&
    items.some(
      (item) =>
        item?.purchaseType === "gift" &&
        (hasNonEmptyString(item?.giftMessage) ||
          hasNonEmptyGiftMessageEntry(item?.giftMessages))
    );

  return hasItemGiftMessage ? GIFT_PERSONALIZATION_FEE : 0;
};
