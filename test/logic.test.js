/* Run with `npm test` (Node 18+, nothing to install).

   These cover what would actually ruin the app: a deck that deals meals the
   kitchen cannot cook, a swipe that gets lost or doubled, and an ingredient
   that quietly matches the wrong recipe. */

const test = require("node:test");
const assert = require("node:assert/strict");

const L = require("../src/logic.js");
const S = require("../src/store.js");

function kitchen(pantry, settings) {
  const state = S.seed();
  state.pantry = pantry;
  state.settings = Object.assign({ maxTime: 60, maxMissing: 0 }, settings || {});
  return state;
}

function names(deck) {
  return deck.map(function (entry) {
    return entry.recipe.name;
  });
}

test("every recipe is well formed", () => {
  const ids = {};
  L.RECIPES.forEach(function (recipe) {
    assert.ok(recipe.id && !ids[recipe.id], "unique id: " + recipe.id);
    ids[recipe.id] = true;
    assert.ok(recipe.name.length > 3, "name: " + recipe.id);
    assert.ok(recipe.minutes > 0, "minutes: " + recipe.id);
    assert.ok(recipe.ingredients.length > 0, "ingredients: " + recipe.id);
    assert.ok(recipe.steps.length > 20, "steps: " + recipe.id);
    recipe.ingredients.forEach(function (name) {
      assert.equal(name, L.normalize(name), "ingredient is normalised: " + name);
    });
  });
});

test("an ingredient typed in any case or with spaces still matches", () => {
  assert.equal(L.normalize("  Bell   Pepper "), "bell pepper");
  assert.equal(L.title("bell pepper"), "Bell Pepper");

  const state = kitchen(["eggs", "butter", "bread"]);
  const deck = L.buildDeck(state);
  assert.ok(names(deck).indexOf("Scrambled eggs on toast") >= 0);
});

test("staples are assumed, so a recipe is not missing salt or oil", () => {
  const have = L.kitchen(kitchen([]));
  const view = L.evaluate({ ingredients: ["potato", "salt", "oil", "pepper"] }, have);
  assert.deepEqual(view.missing, ["potato"]);
  assert.equal(view.cookable, false);
});

test("the deck only deals meals this kitchen can cook", () => {
  const state = kitchen(["eggs", "butter", "bread", "cheese"]);
  const deck = L.buildDeck(state);
  assert.ok(deck.length > 0);
  deck.forEach(function (entry) {
    assert.equal(entry.cookable, true, entry.recipe.name + " is cookable");
    assert.deepEqual(entry.missing, []);
  });
  assert.ok(names(deck).indexOf("Cheese omelette") >= 0);
  assert.ok(names(deck).indexOf("Tomato and garlic pasta") < 0, "no pasta in the kitchen");
});

test("allowing a missing item opens the deck up, and says what is missing", () => {
  const strict = kitchen(["pasta", "garlic", "butter", "cheese"], { maxMissing: 0 });
  const loose = kitchen(["pasta", "garlic", "butter", "cheese"], { maxMissing: 1 });

  assert.ok(names(L.buildDeck(strict)).indexOf("Garlic butter pasta") >= 0);
  assert.ok(names(L.buildDeck(strict)).indexOf("Tomato and garlic pasta") < 0);

  const looser = L.buildDeck(loose);
  const tomato = looser.filter(function (entry) {
    return entry.recipe.id === "r-tomato-pasta";
  })[0];
  assert.ok(tomato, "the tomato pasta is in the looser deck");
  assert.deepEqual(tomato.missing, ["tomato"]);
});

test("the time setting keeps long meals out of a short evening", () => {
  const quick = L.buildDeck(kitchen(["chicken", "rice", "onion", "garlic", "potato", "cheese", "butter"], { maxTime: 15 }));
  const slow = L.buildDeck(kitchen(["chicken", "rice", "onion", "garlic", "potato", "cheese", "butter"], { maxTime: 60 }));

  assert.ok(names(quick).indexOf("Chicken and rice, one pot") < 0);
  assert.ok(names(slow).indexOf("Chicken and rice, one pot") >= 0);
  quick.forEach(function (entry) {
    assert.ok(entry.recipe.minutes <= 15, entry.recipe.name + " fits 15 minutes");
  });
});

test("the deck puts the most cookable meals first, then the fastest", () => {
  const state = kitchen(["bread", "butter", "cheese", "eggs", "milk", "banana"], { maxMissing: 1 });
  const deck = L.buildDeck(state);
  for (let i = 1; i < deck.length; i++) {
    const before = deck[i - 1];
    const after = deck[i];
    assert.ok(before.missing.length <= after.missing.length, "missing count never goes down the deck");
    if (before.missing.length === after.missing.length) {
      assert.ok(before.recipe.minutes <= after.recipe.minutes, "faster meals come first at the same missing count");
    }
  }
});

test("swiping right keeps a meal and takes it out of the deck", () => {
  const state = kitchen(["eggs", "butter", "bread"]);
  const first = L.buildDeck(state)[0].recipe.id;
  const result = L.swipe(state, first, "right", new Date(2026, 11, 16));

  assert.equal(result.ok, true, result.reason);
  assert.deepEqual(result.state.likes, [first]);
  assert.ok(names(L.buildDeck(result.state)).indexOf(L.recipeById(first).name) < 0);
  assert.equal(result.state.history.length, 1);
});

test("swiping left passes, and swiping the other way moves it across", () => {
  const state = kitchen(["eggs", "butter", "bread"]);
  const id = L.buildDeck(state)[0].recipe.id;

  const left = L.swipe(state, id, "left", new Date());
  assert.deepEqual(left.state.passes, [id]);
  assert.deepEqual(left.state.likes, []);

  const right = L.swipe(left.state, id, "right", new Date());
  assert.deepEqual(right.state.likes, [id]);
  assert.deepEqual(right.state.passes, [], "it is not in both lists");
});

test("a swipe only goes left or right", () => {
  const state = kitchen(["eggs", "butter", "bread"]);
  const id = L.buildDeck(state)[0].recipe.id;
  assert.equal(L.swipe(state, id, "up", new Date()).ok, false);
  assert.equal(L.swipe(state, "r-not-a-recipe", "right", new Date()).ok, false);
});

test("undo puts the last card back in the deck", () => {
  const state = kitchen(["eggs", "butter", "bread"]);
  const id = L.buildDeck(state)[0].recipe.id;
  const swiped = L.swipe(state, id, "right", new Date()).state;

  const undone = L.undo(swiped);
  assert.equal(undone.ok, true, undone.reason);
  assert.equal(undone.recipeId, id);
  assert.deepEqual(undone.state.likes, []);
  assert.ok(names(L.buildDeck(undone.state)).indexOf(L.recipeById(id).name) >= 0, "back on the deck");
});

test("undo works on a pass too, and says so when there is nothing to undo", () => {
  const state = kitchen(["eggs", "butter", "bread"]);
  const id = L.buildDeck(state)[0].recipe.id;
  const passed = L.swipe(state, id, "left", new Date()).state;
  const undone = L.undo(passed);
  assert.deepEqual(undone.state.passes, []);
  assert.equal(L.undo(S.seed()).ok, false);
});

test("cooking clears a meal off tonight's list and retires it", () => {
  const state = kitchen(["eggs", "butter", "bread"]);
  const id = L.buildDeck(state)[0].recipe.id;
  const kept = L.swipe(state, id, "right", new Date()).state;

  const cooked = L.cook(kept, id, new Date(2026, 11, 16));
  assert.equal(cooked.ok, true, cooked.reason);
  assert.deepEqual(cooked.state.likes, []);
  assert.equal(cooked.state.cooked.length, 1);
  assert.equal(cooked.state.cooked[0].at, "2026-12-16");
  assert.equal(L.cook(cooked.state, id, new Date()).ok, false, "cannot cook the same one twice");
});

test("you can only cook something you kept", () => {
  const state = kitchen(["eggs", "butter", "bread"]);
  const id = L.buildDeck(state)[0].recipe.id;
  assert.equal(L.cook(state, id, new Date()).ok, false);
});

test("ingredients are cleaned, and nonsense is refused", () => {
  const state = S.seed();
  state.pantry = [];

  assert.equal(L.addIngredient(state, "   ").ok, false);
  assert.equal(L.addIngredient(state, "salt").ok, false, "staples are assumed");
  assert.equal(L.addIngredient(state, "a".repeat(31)).ok, false);

  const added = L.addIngredient(state, "  Chicken ");
  assert.equal(added.ok, true, added.reason);
  assert.deepEqual(added.state.pantry, ["chicken"]);
  assert.equal(L.addIngredient(added.state, "CHICKEN").ok, false, "no duplicates");
});

test("removing an ingredient leaves the rest of the kitchen alone", () => {
  const state = kitchen(["eggs", "bread", "cheese"]);
  const removed = L.removeIngredient(state, "bread");
  assert.equal(removed.ok, true);
  assert.deepEqual(removed.state.pantry, ["eggs", "cheese"]);
  assert.equal(L.removeIngredient(removed.state, "bread").ok, false);
});

test("emptying the kitchen keeps tonight's list", () => {
  const state = kitchen(["eggs", "butter", "bread"]);
  const id = L.buildDeck(state)[0].recipe.id;
  const kept = L.swipe(state, id, "right", new Date()).state;
  const empty = L.clearKitchen(kept).state;

  assert.deepEqual(empty.pantry, []);
  assert.deepEqual(empty.likes, [id]);
  assert.deepEqual(L.buildDeck(empty), []);
});

test("settings refuse values the app does not offer", () => {
  const state = S.seed();
  assert.equal(L.setSettings(state, { maxTime: 7 }).state.settings.maxTime, 30);
  assert.equal(L.setSettings(state, { maxTime: 45 }).state.settings.maxTime, 45);
  assert.equal(L.setSettings(state, { maxMissing: 9 }).state.settings.maxMissing, 0);
  assert.equal(L.setSettings(state, { maxMissing: 2 }).state.settings.maxMissing, 2);
});

test("tonight's list reports what is still missing", () => {
  const state = kitchen(["pasta", "garlic", "butter"], { maxMissing: 1 });
  const id = "r-tomato-pasta";
  const kept = L.swipe(state, id, "right", new Date()).state;
  const list = L.tonight(kept);

  assert.equal(list.length, 1);
  assert.deepEqual(list[0].missing, ["tomato"]);
  assert.equal(list[0].cookable, false);
});

test("the seeded kitchen has a deck to swipe on the first tap", () => {
  const state = S.seed();
  const deck = L.buildDeck(state);
  assert.ok(deck.length >= 6, "deck of " + deck.length);
  deck.forEach(function (entry) {
    assert.equal(entry.cookable, true);
  });
  assert.equal(L.stats(state).tonight, 0);
});

test("the kitchen survives a reload", () => {
  const storage = S.memoryStorage();
  const first = S.load(storage);
  assert.ok(first.pantry.length > 0);

  const added = L.addIngredient(first, "chickpeas").state;
  const kept = L.swipe(added, L.buildDeck(added)[0].recipe.id, "right", new Date()).state;
  S.save(storage, kept);

  const second = S.load(storage);
  assert.ok(second.pantry.indexOf("chickpeas") >= 0);
  assert.equal(second.likes.length, 1);
});

test("an exported kitchen imports back unchanged", () => {
  const state = S.seed();
  state.pantry = ["eggs", "bread"];
  const back = S.fromJSON(S.toJSON(state));
  assert.equal(back.ok, true, back.reason);
  assert.deepEqual(back.state.pantry, ["eggs", "bread"]);
});

test("a file that is not a kitchen is refused, and a broken save is kept", () => {
  assert.equal(S.fromJSON("nope").ok, false);
  assert.equal(S.fromJSON('{"version":1}').ok, false);
  assert.equal(S.fromJSON('{"version":7,"pantry":[],"likes":[],"passes":[],"cooked":[],"history":[],"settings":{"maxTime":30}}').ok, false);

  const storage = S.memoryStorage();
  storage.setItem(S.KEY, "{ broken");
  const state = S.load(storage);
  assert.ok(state.pantry.length > 0, "the app still opens");
  assert.equal(storage.getItem(S.KEY + ".unreadable"), "{ broken");
});
