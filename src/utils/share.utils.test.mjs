import test from "node:test";
import assert from "node:assert/strict";
import {
  getPublicShareUrl,
  shareQuoteImageFile,
} from "./share.utils.js";

test("getPublicShareUrl returns canonical /q/:id for valid quoteId", () => {
  const url = getPublicShareUrl({ quoteId: "65f123abc", tagCode: "TAG-1" });
  assert.equal(url, "https://myinspiretag.com/q/65f123abc");
});

test("getPublicShareUrl resolves latestQuote._id after first reveal (never falls back to homepage)", () => {
  const url = getPublicShareUrl({
    latestQuote: { _id: "65f999revealed" },
    tagCode: "TAG-1",
  });
  assert.equal(url, "https://myinspiretag.com/q/65f999revealed");
  assert.notEqual(url, "https://myinspiretag.com");
});

test("getPublicShareUrl falls back to /t/:tagCode when no quote ID is present", () => {
  const url = getPublicShareUrl({ tagCode: "TAG-FALLBACK" });
  assert.equal(url, "https://myinspiretag.com/t/TAG-FALLBACK");
});

test("getPublicShareUrl returns origin when neither quoteId nor tagCode exists", () => {
  assert.equal(getPublicShareUrl({}), "https://myinspiretag.com");
  assert.equal(getPublicShareUrl(null), "https://myinspiretag.com");
});

test("shareQuoteImageFile returns unsupported when navigator.canShare is unavailable", async () => {
  const origNavigator = globalThis.navigator;
  try {
    Object.defineProperty(globalThis, "navigator", {
      value: {},
      configurable: true,
    });
    const res = await shareQuoteImageFile("https://cdn.example.com/quote.webp", {
      quoteId: "q1",
      text: "Stay strong",
    });
    assert.deepEqual(res, { shared: false, unsupported: true });
  } finally {
    Object.defineProperty(globalThis, "navigator", {
      value: origNavigator,
      configurable: true,
    });
  }
});

test("shareQuoteImageFile shares File with title and canonical link when supported", async () => {
  const origNavigator = globalThis.navigator;
  const origFetch = globalThis.fetch;
  let capturedPayload = null;

  try {
    globalThis.fetch = async () => ({
      ok: true,
      blob: async () => new Blob(["fake-image"], { type: "image/webp" }),
    });
    Object.defineProperty(globalThis, "navigator", {
      value: {
        canShare: ({ files }) => Array.isArray(files) && files.length === 1,
        share: async (payload) => {
          capturedPayload = payload;
        },
      },
      configurable: true,
    });

    const res = await shareQuoteImageFile("https://cdn.example.com/quote.webp", {
      quoteId: "q123",
      text: "Keep shining",
    });

    assert.deepEqual(res, { shared: true });
    assert.equal(capturedPayload.files.length, 1);
    assert.equal(capturedPayload.title, "MyInspireTag Daily Inspiration");
    assert.ok(capturedPayload.text.includes("https://myinspiretag.com/q/q123"));
  } finally {
    Object.defineProperty(globalThis, "navigator", {
      value: origNavigator,
      configurable: true,
    });
    globalThis.fetch = origFetch;
  }
});

test("shareQuoteImageFile treats AbortError as user cancellation", async () => {
  const origNavigator = globalThis.navigator;
  const origFetch = globalThis.fetch;

  try {
    globalThis.fetch = async () => ({
      ok: true,
      blob: async () => new Blob(["fake-image"], { type: "image/png" }),
    });
    Object.defineProperty(globalThis, "navigator", {
      value: {
        canShare: () => true,
        share: async () => {
          const err = new Error("User cancelled");
          err.name = "AbortError";
          throw err;
        },
      },
      configurable: true,
    });

    const res = await shareQuoteImageFile("https://cdn.example.com/quote.png", {
      quoteId: "q123",
    });
    assert.deepEqual(res, { shared: false, cancelled: true });
  } finally {
    Object.defineProperty(globalThis, "navigator", {
      value: origNavigator,
      configurable: true,
    });
    globalThis.fetch = origFetch;
  }
});

test("shareQuoteImageFile throws cleanly on fetch/CORS failure", async () => {
  const origNavigator = globalThis.navigator;
  const origFetch = globalThis.fetch;

  try {
    globalThis.fetch = async () => ({ ok: false, status: 403 });
    Object.defineProperty(globalThis, "navigator", {
      value: {
        canShare: () => true,
        share: async () => {},
      },
      configurable: true,
    });

    await assert.rejects(
      () => shareQuoteImageFile("https://cdn.example.com/blocked.webp", { quoteId: "q123" }),
      /Failed to fetch image \(403\)/
    );
  } finally {
    Object.defineProperty(globalThis, "navigator", {
      value: origNavigator,
      configurable: true,
    });
    globalThis.fetch = origFetch;
  }
});
