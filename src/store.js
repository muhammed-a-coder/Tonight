/* Tonight: where the kitchen lives.

   One key in localStorage, a starting pantry so the deck is never empty on the
   first tap, and a JSON file in and out so the list survives a new browser.

   Nothing here touches the DOM, so `npm test` can run it against a fake
   storage object. */

(function (global) {
  "use strict";

  const L = typeof require === "function" && typeof window === "undefined"
    ? require("./logic.js")
    : global.TonightLogic;

  const KEY = "tonight.v1";
  const VERSION = 1;

  function memoryStorage() {
    const data = {};
    return {
      getItem: function (key) {
        return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
      },
      setItem: function (key, value) {
        data[key] = String(value);
      },
      removeItem: function (key) {
        delete data[key];
      }
    };
  }

  /* localStorage throws in some private modes and can be full, so a fallback
     keeps the app usable for one session instead of dying on the first save. */
  function defaultStorage() {
    try {
      const store = global.localStorage;
      store.setItem(KEY + ".probe", "1");
      store.removeItem(KEY + ".probe");
      return store;
    } catch (error) {
      return memoryStorage();
    }
  }

  /* A starting kitchen, so the first screen already has a deck to swipe. It is
     eight things a fridge usually has, and one button clears it. */
  function seed() {
    return {
      version: VERSION,
      pantry: ["bread", "butter", "cheese", "cucumber", "eggs", "garlic", "lemon", "milk", "onion", "pasta", "rice", "soy sauce", "tomato"],
      settings: { maxTime: 30, maxMissing: 0 },
      likes: [],
      passes: [],
      cooked: [],
      history: []
    };
  }

  function isState(value) {
    if (!value || typeof value !== "object") return false;
    if (value.version !== VERSION) return false;
    if (!Array.isArray(value.pantry) || !Array.isArray(value.likes)) return false;
    if (!Array.isArray(value.passes) || !Array.isArray(value.cooked)) return false;
    if (!Array.isArray(value.history)) return false;
    if (!value.settings || typeof value.settings.maxTime !== "number") return false;
    return true;
  }

  function save(storage, state) {
    storage.setItem(KEY, JSON.stringify(state));
  }

  function load(storage) {
    const raw = storage.getItem(KEY);
    if (!raw) {
      const fresh = seed();
      save(storage, fresh);
      return fresh;
    }
    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      parsed = null;
    }
    if (!isState(parsed)) {
      /* Keep the unreadable copy instead of quietly throwing it away, then
         start again so the app still opens. */
      storage.setItem(KEY + ".unreadable", raw);
      const fresh = seed();
      save(storage, fresh);
      return fresh;
    }
    return parsed;
  }

  function reset(storage) {
    const fresh = seed();
    save(storage, fresh);
    return fresh;
  }

  function toJSON(state) {
    return JSON.stringify(state, null, 2);
  }

  function fromJSON(text) {
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      return { ok: false, reason: "That is not a JSON file." };
    }
    if (!isState(parsed)) {
      return { ok: false, reason: "That file is not a Tonight kitchen (or it is from a newer version)." };
    }
    return { ok: true, state: parsed };
  }

  const api = {
    KEY: KEY,
    VERSION: VERSION,
    memoryStorage: memoryStorage,
    defaultStorage: defaultStorage,
    seed: seed,
    isState: isState,
    save: save,
    load: load,
    reset: reset,
    toJSON: toJSON,
    fromJSON: fromJSON
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.TonightStore = api;
})(typeof window !== "undefined" ? window : globalThis);
