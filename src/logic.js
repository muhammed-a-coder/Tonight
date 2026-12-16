/* Tonight: the matching rules.

   Pure functions. No DOM, no storage, no clock of their own, so the same code
   runs in the browser and under `npm test`.

   The whole app rests on one idea: a deck is only worth swiping if it is
   already filtered to what this kitchen can actually cook tonight. So the deck
   is built from the pantry, never from a list of all recipes. */

(function (global) {
  "use strict";

  /* Things almost every kitchen has, so a recipe is not "missing" them. */
  const STAPLES = ["salt", "pepper", "oil", "water"];

  /* Offered as one-tap chips in the kitchen, roughly by how often they matter. */
  const SUGGESTIONS = [
    "eggs", "bread", "cheese", "milk", "butter", "tomato", "onion", "garlic",
    "pasta", "rice", "potato", "chicken", "tuna", "lentils", "chickpeas",
    "beans", "yogurt", "cucumber", "lettuce", "spinach", "mushroom", "carrot",
    "bell pepper", "lemon", "mayo", "soy sauce", "flour", "oats", "banana", "honey",
    "couscous", "curry powder", "cream", "spring onion"
  ];

  const RECIPES = [
    { id: "r-scramble", name: "Scrambled eggs on toast", emoji: "🍳", minutes: 10, tags: ["breakfast", "5 ingredients"], ingredients: ["eggs", "butter", "bread"], steps: "Beat the eggs, cook them low and slow in butter, pile onto toast while they are still soft." },
    { id: "r-omelette", name: "Cheese omelette", emoji: "🧈", minutes: 12, tags: ["breakfast"], ingredients: ["eggs", "cheese", "butter"], steps: "Two eggs, a pinch of salt, cheese in the middle, fold it before it sets." },
    { id: "r-tomato-pasta", name: "Tomato and garlic pasta", emoji: "🍝", minutes: 20, tags: ["dinner", "cheap"], ingredients: ["pasta", "tomato", "garlic"], steps: "Fry sliced garlic in oil, add chopped tomato, simmer ten minutes, toss the pasta through." },
    { id: "r-butter-pasta", name: "Garlic butter pasta", emoji: "🧄", minutes: 15, tags: ["dinner", "late night"], ingredients: ["pasta", "butter", "garlic", "cheese"], steps: "Melt butter with garlic, toss the hot pasta in it, finish with cheese and black pepper." },
    { id: "r-tuna-sandwich", name: "Tuna mayo sandwich", emoji: "🥪", minutes: 7, tags: ["lunch", "no cooking"], ingredients: ["tuna", "mayo", "bread", "cucumber"], steps: "Drain the tuna, mix with mayo, sliced cucumber between two slices of bread." },
    { id: "r-toastie", name: "Cheese toastie", emoji: "🧀", minutes: 10, tags: ["lunch"], ingredients: ["bread", "cheese", "butter"], steps: "Butter the outside of the bread, cheese inside, press it in a hot pan until it is brown." },
    { id: "r-fried-rice", name: "Egg fried rice", emoji: "🍚", minutes: 15, tags: ["dinner", "leftovers"], ingredients: ["rice", "eggs", "soy sauce", "onion"], steps: "Cold rice only. Fry the onion, scramble the eggs in the pan, add rice and soy sauce, keep it moving." },
    { id: "r-chicken-rice", name: "Chicken and rice, one pot", emoji: "🍗", minutes: 35, tags: ["dinner", "one pot"], ingredients: ["chicken", "rice", "onion", "garlic"], steps: "Brown the chicken, soften onion and garlic, add rice and twice its water, lid on for eighteen minutes." },
    { id: "r-lentil-soup", name: "Lentil soup", emoji: "🍲", minutes: 30, tags: ["dinner", "cheap"], ingredients: ["lentils", "onion", "carrot", "garlic"], steps: "Everything in a pot with plenty of water, simmer twenty minutes, blend or leave it chunky." },
    { id: "r-chickpea-curry", name: "Chickpea curry", emoji: "🍛", minutes: 25, tags: ["dinner", "cheap"], ingredients: ["chickpeas", "tomato", "onion", "curry powder"], steps: "Fry onion and curry powder, add tomato and chickpeas, simmer fifteen minutes." },
    { id: "r-tortilla", name: "Potato omelette", emoji: "🥔", minutes: 30, tags: ["dinner", "cheap"], ingredients: ["potato", "eggs", "onion"], steps: "Soft-cook thin potato slices in oil, fold into beaten eggs, cook slow on both sides." },
    { id: "r-roast-potato", name: "Crispy roast potatoes", emoji: "🍟", minutes: 40, tags: ["side"], ingredients: ["potato", "garlic"], steps: "Parboil, shake them rough, hot oil, forty minutes and turn them once." },
    { id: "r-tomato-soup", name: "Tomato soup", emoji: "🍅", minutes: 25, tags: ["dinner", "soup"], ingredients: ["tomato", "onion", "garlic", "cream"], steps: "Soften onion and garlic, add tomato, simmer fifteen, blend with a splash of cream." },
    { id: "r-grilled-cheese-tomato", name: "Grilled cheese with tomato", emoji: "🥪", minutes: 12, tags: ["lunch"], ingredients: ["bread", "cheese", "tomato", "butter"], steps: "Sliced tomato inside with the cheese, buttered outside, low heat so the cheese melts first." },
    { id: "r-yogurt-salad", name: "Yogurt and cucumber salad", emoji: "🥒", minutes: 10, tags: ["side", "no cooking"], ingredients: ["yogurt", "cucumber", "garlic", "lemon"], steps: "Grated cucumber squeezed dry, stirred into yogurt with crushed garlic and lemon." },
    { id: "r-banana-pancakes", name: "Banana pancakes", emoji: "🥞", minutes: 15, tags: ["breakfast", "sweet"], ingredients: ["banana", "eggs", "flour"], steps: "Mash the banana into the eggs, stir in flour, small pancakes in a dry pan." },
    { id: "r-porridge", name: "Porridge with honey", emoji: "🥣", minutes: 8, tags: ["breakfast"], ingredients: ["oats", "milk", "honey"], steps: "Oats and milk, low heat, stir until it thickens, honey on top." },
    { id: "r-beans-toast", name: "Beans on toast", emoji: "🫘", minutes: 8, tags: ["breakfast", "cheap"], ingredients: ["beans", "bread", "butter"], steps: "Warm the beans, butter the toast, black pepper on top." },
    { id: "r-shakshuka", name: "Shakshuka", emoji: "🍳", minutes: 25, tags: ["breakfast", "dinner"], ingredients: ["eggs", "tomato", "onion", "bell pepper"], steps: "Cook down tomato, onion and pepper, make wells, crack the eggs in, lid on until set." },
    { id: "r-mushroom-pasta", name: "Creamy mushroom pasta", emoji: "🍄", minutes: 25, tags: ["dinner"], ingredients: ["pasta", "mushroom", "garlic", "cream"], steps: "Brown the mushrooms properly first, garlic, cream, then the pasta and its water." },
    { id: "r-chicken-sandwich", name: "Chicken sandwich", emoji: "🥙", minutes: 20, tags: ["lunch"], ingredients: ["chicken", "bread", "lettuce", "mayo"], steps: "Cook the chicken however you like, slice it, mayo and lettuce in the bread." },
    { id: "r-couscous-salad", name: "Couscous salad", emoji: "🥗", minutes: 15, tags: ["lunch", "no cooking"], ingredients: ["couscous", "cucumber", "tomato", "lemon"], steps: "Cover the couscous with boiling water, fork it through, chop everything in, lemon and oil." },
    { id: "r-tuna-pasta-salad", name: "Tuna pasta salad", emoji: "🥗", minutes: 18, tags: ["lunch", "leftovers"], ingredients: ["pasta", "tuna", "mayo", "cucumber"], steps: "Cold pasta, tuna, mayo, cucumber. Better after an hour in the fridge." },
    { id: "r-egg-rice-bowl", name: "Fried egg rice bowl", emoji: "🍳", minutes: 12, tags: ["dinner", "late night"], ingredients: ["rice", "eggs", "soy sauce", "spring onion"], steps: "Hot rice, a crisp fried egg on top, soy sauce and sliced spring onion." },
    { id: "r-spinach-pasta", name: "Spinach and cheese pasta", emoji: "🥬", minutes: 20, tags: ["dinner"], ingredients: ["pasta", "spinach", "cheese", "garlic"], steps: "Wilt the spinach with garlic, toss with pasta, cheese and a spoon of the pasta water." },
    { id: "r-baked-potato", name: "Baked potato, cheese and butter", emoji: "🥔", minutes: 45, tags: ["dinner", "cheap"], ingredients: ["potato", "cheese", "butter"], steps: "Prick it, salt the skin, oven for forty-five, split it and load it up." },
    { id: "r-smoothie", name: "Banana oat smoothie", emoji: "🥤", minutes: 5, tags: ["breakfast", "no cooking"], ingredients: ["oats", "banana", "milk", "honey"], steps: "Everything in a blender with a handful of ice, thirty seconds." },
    { id: "r-stir-fry", name: "Chicken stir fry", emoji: "🥘", minutes: 25, tags: ["dinner"], ingredients: ["chicken", "bell pepper", "onion", "soy sauce", "rice"], steps: "Hot pan, chicken first, then the vegetables, soy sauce at the end, rice under it." },
    { id: "r-hummus-toast", name: "Hummus toast", emoji: "🫓", minutes: 10, tags: ["lunch", "no cooking"], ingredients: ["chickpeas", "bread", "lemon", "garlic"], steps: "Blend chickpeas with lemon, garlic, oil and a little water. Spread it thick." },
    { id: "r-french-toast", name: "French toast", emoji: "🍞", minutes: 12, tags: ["breakfast", "sweet"], ingredients: ["bread", "eggs", "milk", "butter"], steps: "Egg and milk beaten together, bread through it, butter in the pan until golden." }
  ];

  /* ---------- small helpers ---------- */

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalize(name) {
    return String(name === null || name === undefined ? "" : name)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function title(name) {
    return String(name)
      .split(" ")
      .map(function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(" ");
  }

  function recipeById(id) {
    for (let i = 0; i < RECIPES.length; i++) {
      if (RECIPES[i].id === id) return RECIPES[i];
    }
    return null;
  }

  /* Everything the kitchen has, staples included. An object rather than a Set
     so it survives a JSON round trip in the exported file. */
  function kitchen(state) {
    const have = {};
    STAPLES.forEach(function (name) {
      have[name] = true;
    });
    state.pantry.forEach(function (name) {
      have[normalize(name)] = true;
    });
    return have;
  }

  /* ---------- matching ---------- */

  function evaluate(recipe, have) {
    const missing = [];
    let haveCount = 0;
    recipe.ingredients.forEach(function (name) {
      if (have[normalize(name)]) haveCount += 1;
      else missing.push(name);
    });
    return { missing: missing, haveCount: haveCount, cookable: missing.length === 0 };
  }

  /* The deck: only what this kitchen can cook, closest to cookable first, and
     never anything already swiped or cooked. */
  function buildDeck(state) {
    const have = kitchen(state);
    const deck = [];
    RECIPES.forEach(function (recipe) {
      if (state.likes.indexOf(recipe.id) >= 0) return;
      if (state.passes.indexOf(recipe.id) >= 0) return;
      const cooked = state.cooked.some(function (entry) {
        return entry.id === recipe.id;
      });
      if (cooked) return;
      if (recipe.minutes > state.settings.maxTime) return;
      const view = evaluate(recipe, have);
      if (view.missing.length > state.settings.maxMissing) return;
      deck.push({ recipe: recipe, missing: view.missing, cookable: view.cookable, haveCount: view.haveCount });
    });
    deck.sort(function (a, b) {
      if (a.missing.length !== b.missing.length) return a.missing.length - b.missing.length;
      if (a.recipe.minutes !== b.recipe.minutes) return a.recipe.minutes - b.recipe.minutes;
      return a.recipe.name < b.recipe.name ? -1 : 1;
    });
    return deck;
  }

  /* ---------- the deck actions ---------- */

  function swipe(state, recipeId, direction, now) {
    if (direction !== "left" && direction !== "right") {
      return { ok: false, reason: "A swipe goes left or right." };
    }
    if (!recipeById(recipeId)) return { ok: false, reason: "No such recipe." };
    const next = clone(state);
    next.likes = next.likes.filter(function (id) {
      return id !== recipeId;
    });
    next.passes = next.passes.filter(function (id) {
      return id !== recipeId;
    });
    if (direction === "right") next.likes.push(recipeId);
    else next.passes.push(recipeId);
    next.history.push({ id: recipeId, direction: direction, at: stamp(now) });
    return { ok: true, state: next };
  }

  function undo(state) {
    if (!state.history.length) return { ok: false, reason: "Nothing to undo." };
    const next = clone(state);
    const last = next.history.pop();
    if (last.direction === "right") {
      next.likes = next.likes.filter(function (id) {
        return id !== last.id;
      });
    } else {
      next.passes = next.passes.filter(function (id) {
        return id !== last.id;
      });
    }
    return { ok: true, state: next, recipeId: last.id };
  }

  /* Cooking clears the meal off tonight's list. The pantry is left alone: the
     app never tracked amounts, so it cannot honestly say a packet is empty. */
  function cook(state, recipeId, now) {
    if (!recipeById(recipeId)) return { ok: false, reason: "No such recipe." };
    if (state.likes.indexOf(recipeId) < 0) return { ok: false, reason: "That one is not on tonight's list." };
    const next = clone(state);
    next.likes = next.likes.filter(function (id) {
      return id !== recipeId;
    });
    next.cooked.push({ id: recipeId, at: stamp(now) });
    return { ok: true, state: next };
  }

  function stamp(now) {
    const date = now || new Date();
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function pad(number) {
    return number < 10 ? "0" + number : String(number);
  }

  /* ---------- the kitchen ---------- */

  function addIngredient(state, name) {
    const clean = normalize(name);
    if (!clean) return { ok: false, reason: "Type an ingredient first." };
    if (clean.length > 30) return { ok: false, reason: "That is a very long ingredient." };
    if (STAPLES.indexOf(clean) >= 0) return { ok: false, reason: title(clean) + " is already assumed." };
    if (state.pantry.indexOf(clean) >= 0) return { ok: false, reason: title(clean) + " is already in the kitchen." };
    const next = clone(state);
    next.pantry.push(clean);
    next.pantry.sort();
    return { ok: true, state: next };
  }

  function removeIngredient(state, name) {
    const clean = normalize(name);
    if (state.pantry.indexOf(clean) < 0) return { ok: false, reason: "That is not in the kitchen." };
    const next = clone(state);
    next.pantry = next.pantry.filter(function (item) {
      return item !== clean;
    });
    return { ok: true, state: next };
  }

  function clearKitchen(state) {
    const next = clone(state);
    next.pantry = [];
    return { ok: true, state: next };
  }

  function setSettings(state, patch) {
    const next = clone(state);
    if (patch.maxTime !== undefined) {
      const allowed = [15, 30, 45, 60];
      next.settings.maxTime = allowed.indexOf(Number(patch.maxTime)) >= 0 ? Number(patch.maxTime) : 30;
    }
    if (patch.maxMissing !== undefined) {
      const value = Number(patch.maxMissing);
      next.settings.maxMissing = value >= 0 && value <= 3 ? value : 0;
    }
    return { ok: true, state: next };
  }

  function suggestions(state) {
    return SUGGESTIONS.filter(function (name) {
      return state.pantry.indexOf(name) < 0;
    });
  }

  function tonight(state) {
    const have = kitchen(state);
    return state.likes
      .map(function (id) {
        const recipe = recipeById(id);
        if (!recipe) return null;
        const view = evaluate(recipe, have);
        return { recipe: recipe, missing: view.missing, cookable: view.cookable };
      })
      .filter(Boolean);
  }

  function stats(state) {
    return {
      pantry: state.pantry.length,
      deck: buildDeck(state).length,
      tonight: state.likes.length,
      cooked: state.cooked.length
    };
  }

  const api = {
    STAPLES: STAPLES,
    SUGGESTIONS: SUGGESTIONS,
    RECIPES: RECIPES,
    normalize: normalize,
    title: title,
    recipeById: recipeById,
    kitchen: kitchen,
    evaluate: evaluate,
    buildDeck: buildDeck,
    swipe: swipe,
    undo: undo,
    cook: cook,
    addIngredient: addIngredient,
    removeIngredient: removeIngredient,
    clearKitchen: clearKitchen,
    setSettings: setSettings,
    suggestions: suggestions,
    tonight: tonight,
    stats: stats
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.TonightLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
