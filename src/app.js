/* Tonight: the page.

   Reads the kitchen, deals the deck, and turns a swipe into the pure actions
   in logic.js. No framework: three views, one render function, one delegated
   click handler, and a small pointer handler for the cards. */

(function () {
  "use strict";

  const L = window.TonightLogic;
  const S = window.TonightStore;

  const storage = S.defaultStorage();
  let state = S.load(storage);
  let view = "deck";
  let sheet = null;
  let dealt = 0; // how many cards this sitting has been through, for the "3 of 9" line

  const $ = function (id) {
    return document.getElementById(id);
  };

  function esc(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function commit(result) {
    if (!result.ok) {
      toast(result.reason);
      return false;
    }
    state = result.state;
    S.save(storage, state);
    render();
    return true;
  }

  let toastTimer = null;
  function toast(message) {
    const node = $("toast");
    node.textContent = message;
    node.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      node.hidden = true;
    }, 2400);
  }

  /* ---------- views ---------- */

  function render() {
    const counts = L.stats(state);
    const tabs = [
      { id: "kitchen", label: "Kitchen", badge: counts.pantry },
      { id: "deck", label: "Deck", badge: counts.deck },
      { id: "tonight", label: "Tonight", badge: counts.tonight }
    ];
    $("tabs").innerHTML = tabs
      .map(function (tab) {
        return (
          '<button class="tab' + (view === tab.id ? " is-on" : "") + '" data-act="view" data-id="' + tab.id + '">' +
          tab.label + '<span class="badge">' + tab.badge + "</span></button>"
        );
      })
      .join("");

    $("kitchen-view").hidden = view !== "kitchen";
    $("deck-view").hidden = view !== "deck";
    $("tonight-view").hidden = view !== "tonight";

    if (view === "kitchen") renderKitchen();
    if (view === "deck") renderDeck();
    if (view === "tonight") renderTonight();
  }

  function renderKitchen() {
    const counts = L.stats(state);
    $("pantry-chips").innerHTML = state.pantry.length
      ? state.pantry
          .map(function (name) {
            return (
              '<button class="chip" data-act="remove-ingredient" data-id="' + esc(name) + '" title="Remove">' +
              esc(L.title(name)) + ' <span aria-hidden="true">×</span></button>'
            );
          })
          .join("")
      : '<p class="empty">Nothing yet. Add what is actually in there.</p>';

    $("suggestions").innerHTML = L.suggestions(state)
      .slice(0, 14)
      .map(function (name) {
        return '<button class="chip ghost" data-act="add-ingredient" data-id="' + esc(name) + '">+ ' + esc(L.title(name)) + "</button>";
      })
      .join("");

    $("kitchen-line").textContent =
      counts.pantry + " things in the kitchen · " + counts.deck + " meals you can cook now";

    const times = [15, 30, 45, 60];
    $("settings").innerHTML =
      '<label class="field"><span>Time I have</span><select data-act="max-time">' +
      times
        .map(function (value) {
          return '<option value="' + value + '"' + (state.settings.maxTime === value ? " selected" : "") + ">" +
            (value === 60 ? "An hour or so" : value + " minutes") + "</option>";
        })
        .join("") +
      "</select></label>" +
      '<label class="field"><span>Missing items allowed</span><select data-act="max-missing">' +
      [0, 1, 2, 3]
        .map(function (value) {
          return '<option value="' + value + '"' + (state.settings.maxMissing === value ? " selected" : "") + ">" +
            (value === 0 ? "Only what I can cook now" : "Up to " + value) + "</option>";
        })
        .join("") +
      "</select></label>";

    $("staples").textContent = "Always assumed: " + L.STAPLES.join(", ") + ".";
  }

  function mealCard(entry, top, index) {
    const recipe = entry.recipe;
    const ingredients = recipe.ingredients
      .map(function (name) {
        const missing = entry.missing.indexOf(name) >= 0;
        return (
          '<li class="' + (missing ? "miss" : "have") + '"><span class="mark">' + (missing ? "×" : "✓") + "</span>" +
          esc(L.title(name)) + "</li>"
        );
      })
      .join("");

    return (
      '<article class="meal' + (top ? " top" : "") + '" data-id="' + esc(recipe.id) + '" data-top="' + (top ? "1" : "0") + '" style="--i:' + index + '">' +
      '<div class="stamp stamp-keep">KEEP</div><div class="stamp stamp-pass">PASS</div>' +
      '<div class="meal-emoji">' + recipe.emoji + "</div>" +
      '<h2 class="meal-name">' + esc(recipe.name) + "</h2>" +
      '<p class="meal-meta">' + recipe.minutes + " min · " + esc(recipe.tags.join(" · ")) + "</p>" +
      '<ul class="ingredients">' + ingredients + "</ul>" +
      (entry.cookable
        ? '<p class="verdict good">You have everything for this.</p>'
        : '<p class="verdict">You would need: ' + esc(entry.missing.map(L.title).join(", ")) + ".</p>") +
      '<p class="hint">Tap the card for the method</p>' +
      "</article>"
    );
  }

  function renderDeck() {
    const deck = L.buildDeck(state);
    const area = $("deck-area");
    const counts = L.stats(state);

    if (!deck.length) {
      area.innerHTML = deckEmpty(counts);
      $("deck-actions").hidden = true;
      $("deck-progress").textContent = "";
      return;
    }

    const shown = deck.slice(0, 3);
    const top = shown[0];
    const behind = shown.slice(1).reverse();
    area.innerHTML =
      '<div class="deck">' +
      behind
        .map(function (entry, index) {
          return mealCard(entry, false, behind.length - index);
        })
        .join("") +
      mealCard(top, true, 0) +
      "</div>";

    $("deck-actions").hidden = false;
    $("deck-progress").textContent =
      counts.deck + (counts.deck === 1 ? " meal left" : " meals left") + (counts.tonight ? " · " + counts.tonight + " kept" : "");
    bindSwipe(area.querySelector(".meal.top"));
  }

  function deckEmpty(counts) {
    if (!counts.pantry) {
      return (
        '<div class="deck-empty"><div class="big">🧺</div><h2>The kitchen is empty</h2>' +
        '<p>Add what is actually in your fridge and cupboards, and the deck fills itself.</p>' +
        '<button class="btn primary" data-act="view" data-id="kitchen">Open the kitchen</button></div>'
      );
    }
    if (counts.tonight) {
      return (
        '<div class="deck-empty"><div class="big">🍽️</div><h2>That is the whole deck</h2>' +
        "<p>" + counts.tonight + " kept for tonight. Go and cook one.</p>" +
        '<button class="btn primary" data-act="view" data-id="tonight">See tonight</button></div>'
      );
    }
    return (
      '<div class="deck-empty"><div class="big">🤷</div><h2>Nothing left to swipe</h2>' +
      "<p>Nothing in the kitchen matches these settings. Add an ingredient, allow a missing item, or give yourself more time.</p>" +
      '<button class="btn primary" data-act="view" data-id="kitchen">Back to the kitchen</button></div>'
    );
  }

  function renderTonight() {
    const kept = L.tonight(state);
    const counts = L.stats(state);
    if (!kept.length) {
      $("tonight-list").innerHTML =
        '<div class="deck-empty"><div class="big">🌙</div><h2>Nothing kept yet</h2>' +
        "<p>Swipe right on a meal and it lands here, with anything you would still need to buy.</p>" +
        '<button class="btn primary" data-act="view" data-id="deck">Back to the deck</button></div>';
      $("cooked-line").textContent = counts.cooked ? "Cooked so far: " + counts.cooked : "";
      return;
    }
    $("tonight-list").innerHTML = kept
      .map(function (entry) {
        const recipe = entry.recipe;
        return (
          '<article class="kept" data-id="' + esc(recipe.id) + '">' +
          '<div class="kept-top"><span class="kept-emoji">' + recipe.emoji + "</span>" +
          "<div><h3>" + esc(recipe.name) + '</h3><p class="meal-meta">' + recipe.minutes + " min</p></div></div>" +
          (entry.cookable
            ? '<p class="verdict good">Everything is in.</p>'
            : '<p class="verdict">Still need: ' + esc(entry.missing.map(L.title).join(", ")) + ".</p>") +
          '<div class="actions">' +
          '<button class="btn primary" data-act="cook" data-id="' + esc(recipe.id) + '">Cooked it</button>' +
          '<button class="btn ghost" data-act="method" data-id="' + esc(recipe.id) + '">Method</button>' +
          '<button class="btn ghost" data-act="drop" data-id="' + esc(recipe.id) + '">Not tonight</button>' +
          "</div></article>"
        );
      })
      .join("");
    const cookedNames = state.cooked
      .map(function (entry) {
        const recipe = L.recipeById(entry.id);
        return recipe ? recipe.name : "";
      })
      .filter(Boolean);
    $("cooked-line").textContent = cookedNames.length
      ? "Cooked so far: " + cookedNames.slice(-3).join(" · ")
      : "";
  }

  /* ---------- the swipe ---------- */

  function bindSwipe(card) {
    if (!card) return;
    const keep = card.querySelector(".stamp-keep");
    const pass = card.querySelector(".stamp-pass");
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let dy = 0;
    let active = false;
    let moved = false;

    card.addEventListener("pointerdown", function (event) {
      active = true;
      moved = false;
      startX = event.clientX;
      startY = event.clientY;
      dx = 0;
      dy = 0;
      card.classList.add("dragging");
      if (card.setPointerCapture) card.setPointerCapture(event.pointerId);
    });

    card.addEventListener("pointermove", function (event) {
      if (!active) return;
      dx = event.clientX - startX;
      dy = event.clientY - startY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      card.style.transform = "translate(" + dx + "px," + dy * 0.3 + "px) rotate(" + dx / 22 + "deg)";
      const strength = Math.min(1, Math.abs(dx) / 110);
      keep.style.opacity = dx > 0 ? strength : 0;
      pass.style.opacity = dx < 0 ? strength : 0;
    });

    function release() {
      if (!active) return;
      active = false;
      card.classList.remove("dragging");
      if (Math.abs(dx) > 90) {
        fling(card, dx > 0 ? "right" : "left");
        return;
      }
      card.style.transform = "";
      keep.style.opacity = 0;
      pass.style.opacity = 0;
      if (!moved) openMethod(card.getAttribute("data-id"));
    }

    card.addEventListener("pointerup", release);
    card.addEventListener("pointercancel", release);
  }

  function fling(card, direction) {
    const keep = card.querySelector(".stamp-keep");
    const pass = card.querySelector(".stamp-pass");
    const id = card.getAttribute("data-id");
    card.classList.add("gone");
    card.style.transform =
      "translate(" + (direction === "right" ? 620 : -620) + "px," + -30 + "px) rotate(" + (direction === "right" ? 24 : -24) + "deg)";
    card.style.opacity = "0";
    if (keep) keep.style.opacity = direction === "right" ? 1 : 0;
    if (pass) pass.style.opacity = direction === "left" ? 1 : 0;
    dealt += 1;
    setTimeout(function () {
      const result = L.swipe(state, id, direction, new Date());
      if (!result.ok) {
        toast(result.reason);
        render();
        return;
      }
      state = result.state;
      S.save(storage, state);
      render();
      toast(direction === "right" ? "Kept for tonight." : "Not tonight.");
    }, 190);
  }

  function openMethod(id) {
    const recipe = L.recipeById(id);
    if (!recipe) return;
    const entry = L.evaluate(recipe, L.kitchen(state));
    sheet = { kind: "method", id: id };
    $("sheet-card").innerHTML =
      '<div class="sheet-head"><h2 id="sheet-title">' + esc(recipe.name) + "</h2>" +
      '<button class="x" data-act="close-sheet" aria-label="Close">&times;</button></div>' +
      '<p class="meal-meta">' + recipe.emoji + " " + recipe.minutes + " min · " + esc(recipe.tags.join(" · ")) + "</p>" +
      '<p class="method">' + esc(recipe.steps) + "</p>" +
      '<p class="label">What it takes</p>' +
      '<ul class="ingredients">' +
      recipe.ingredients
        .map(function (name) {
          const missing = entry.missing.indexOf(name) >= 0;
          return '<li class="' + (missing ? "miss" : "have") + '"><span class="mark">' + (missing ? "×" : "✓") + "</span>" + esc(L.title(name)) + "</li>";
        })
        .join("") +
      "</ul>" +
      '<div class="actions">' +
      '<button class="btn primary" data-act="keep" data-id="' + esc(recipe.id) + '">Keep for tonight</button>' +
      '<button class="btn ghost" data-act="close-sheet">Close</button></div>';
    $("sheet").hidden = false;
  }

  function closeSheet() {
    sheet = null;
    $("sheet").hidden = true;
    $("sheet-card").innerHTML = "";
  }

  /* ---------- files ---------- */

  function exportKitchen() {
    const blob = new Blob([S.toJSON(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tonight-kitchen.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    toast("Saved a copy of the kitchen.");
  }

  function openImport() {
    sheet = { kind: "import" };
    $("sheet-card").innerHTML =
      '<div class="sheet-head"><h2 id="sheet-title">Import a kitchen</h2>' +
      '<button class="x" data-act="close-sheet" aria-label="Close">&times;</button></div>' +
      '<p class="sheet-note">Importing replaces what is in this browser. Export first if you are not sure.</p>' +
      '<label class="field"><span>Kitchen file</span><input id="import-file" type="file" accept="application/json,.json" /></label>' +
      '<label class="field"><span>Or paste it</span><textarea id="import-text" rows="5" placeholder=\'{"version":1, ...}\'></textarea></label>' +
      '<button class="btn primary wide" data-act="do-import">Import</button>';
    $("sheet").hidden = false;
    const file = $("import-file");
    file.addEventListener("change", function () {
      const chosen = file.files && file.files[0];
      if (!chosen) return;
      const reader = new FileReader();
      reader.onload = function () {
        $("import-text").value = String(reader.result);
      };
      reader.readAsText(chosen);
    });
  }

  /* ---------- events ---------- */

  function onClick(event) {
    const node = event.target.closest ? event.target.closest("[data-act]") : null;
    if (!node) return;
    const act = node.getAttribute("data-act");
    const id = node.getAttribute("data-id") || "";

    if (act === "view") {
      view = id;
      dealt = 0;
      render();
      return;
    }
    if (act === "add-ingredient") {
      if (commit(L.addIngredient(state, id))) $("ingredient-input").value = "";
      return;
    }
    if (act === "add-typed") {
      const input = $("ingredient-input");
      if (commit(L.addIngredient(state, input.value))) input.value = "";
      input.focus();
      return;
    }
    if (act === "remove-ingredient") {
      commit(L.removeIngredient(state, id));
      return;
    }
    if (act === "clear-kitchen") {
      if (!window.confirm("Empty the kitchen? Your swipes and tonight's list stay.")) return;
      commit(L.clearKitchen(state));
      toast("Kitchen emptied.");
      return;
    }
    if (act === "pass" || act === "keep") {
      const card = document.querySelector(".meal.top");
      if (!card) return;
      fling(card, act === "keep" ? "right" : "left");
      return;
    }
    if (act === "undo") {
      const result = L.undo(state);
      if (!result.ok) {
        toast(result.reason);
        return;
      }
      state = result.state;
      S.save(storage, state);
      render();
      toast("Undone.");
      return;
    }
    if (act === "cook") {
      if (commit(L.cook(state, id, new Date()))) toast("Cooked. Enjoy it.");
      return;
    }
    if (act === "drop") {
      const result = L.swipe(state, id, "left", new Date());
      if (commit(result)) toast("Off tonight's list.");
      return;
    }
    if (act === "method") {
      openMethod(id);
      return;
    }
    if (act === "close-sheet") {
      closeSheet();
      return;
    }
    if (act === "export") {
      exportKitchen();
      return;
    }
    if (act === "import") {
      openImport();
      return;
    }
    if (act === "do-import") {
      const result = S.fromJSON($("import-text").value);
      if (!result.ok) {
        toast(result.reason);
        return;
      }
      state = result.state;
      S.save(storage, state);
      closeSheet();
      render();
      toast("Kitchen imported.");
      return;
    }
    if (act === "reset") {
      if (!window.confirm("Throw away this kitchen and start from the demo one?")) return;
      state = S.reset(storage);
      view = "deck";
      render();
      toast("Fresh kitchen.");
    }
  }

  function onChange(event) {
    const target = event.target;
    if (!target || !target.getAttribute) return;
    const act = target.getAttribute("data-act");
    if (act === "max-time") {
      if (commit(L.setSettings(state, { maxTime: Number(target.value) }))) dealt = 0;
    }
    if (act === "max-missing") {
      if (commit(L.setSettings(state, { maxMissing: Number(target.value) }))) dealt = 0;
    }
  }

  document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && sheet) {
      closeSheet();
      return;
    }
    if (view !== "deck" || sheet) return;
    if (event.key === "ArrowRight") {
      const card = document.querySelector(".meal.top");
      if (card) fling(card, "right");
    }
    if (event.key === "ArrowLeft") {
      const card = document.querySelector(".meal.top");
      if (card) fling(card, "left");
    }
  });
  $("sheet").addEventListener("click", function (event) {
    if (event.target === $("sheet")) closeSheet();
  });
  $("ingredient-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const input = $("ingredient-input");
    if (commit(L.addIngredient(state, input.value))) input.value = "";
    input.focus();
  });

  render();
})();
