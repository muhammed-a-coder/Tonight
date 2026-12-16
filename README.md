# 🥘 Tonight

**Tell it what is in your fridge, and it deals you the meals you can actually cook tonight. Swipe, keep, cook.**

You type in what is in your fridge and cupboards. The deck fills itself with the meals those ingredients can make, closest to cookable first. Swipe right to keep one for tonight, left to pass, tap a card for the method, and the ones you keep become a shortlist with anything you would still need to buy.

One page. No framework, no build step, no backend, no login, no API key.

---

## ⚡ Quick Start

```bash
git clone https://github.com/muhammed-a-coder/Tonight.git
cd Tonight
python3 -m http.server 8080
```

Open **http://localhost:8080**. Double-clicking `index.html` also works.

```bash
npm test
```

Runs the matching rules with Node's own test runner. Node 18 or newer, nothing to install.

---

## 🧭 What It Does

1. **Starts with a kitchen, not a menu**: thirteen things a fridge usually has, so there is a deck to swipe on the first tap. Empty it and add your own, one at a time or from the quick-add chips.
2. **Builds the deck from what you have**: every meal is scored against your kitchen, and only the ones you can cook right now are dealt. The others are not hidden behind a search box, they are simply not in the deck.
3. **Orders the deck by how close you are**: meals you can cook first, then the fastest of those. Allow a missing item and the ones you are one ingredient short of join, with that ingredient named on the card.
4. **Swipes**: drag the card left or right, or use the two round buttons. A KEEP or PASS stamp fades in as you drag, and the card flies off when you let go.
5. **Takes it back**: undo puts the last card on top of the deck, whether you kept it or passed it.
6. **Tap a card for the method**: the two-line way to cook it, plus the full ingredient list with what you already have ticked.
7. **Keeps tonight's list**: everything you swiped right, with what is still missing, a **Cooked it** button that retires the meal, and a line remembering the last three you cooked.
8. **Has two settings that matter**: how much time you have (15, 30, 45 or an hour) and how many missing items you will tolerate. Both rebuild the deck immediately.
9. **Exports the kitchen to a JSON file and imports it back**, so the list survives a new browser or a new phone.

---

## 🧵 Why the deck starts with the kitchen

The reel's line was "swipe on meals from what is in your fridge", and the whole idea lives in the second half of that sentence. Swiping is only worth anything if the cards are already filtered to this kitchen: a deck of thirty recipes you cannot cook is a magazine, and you would be swiping to find out what you are missing instead of deciding what to eat.

So this takes the reading that makes it a decision rather than a browse. You never search, you never scroll a list of everything. You say what is in the fridge, the app works out which meals are possible, and then you swipe through a deck where every card is already an answer. The swipe is the fun part, but the filtering is the product.

---

## 🛠️ Built With

- **Vanilla HTML, CSS and JavaScript** (it has to run on GitHub Pages and open by double-clicking a file, so a build step would only get in the way)
- **Thirty hand-written recipes in `src/logic.js`** (a recipe API needs a key, a quota and a network; thirty good meals cover most kitchens and cost nothing to ship)
- **Pointer events for the swipe** (`pointerdown`/`pointermove`/`pointerup` work the same with a finger, a mouse and a trackpad, so one handler covers phones and laptops)
- **`localStorage`, one key** (no account, no server, and the kitchen is a few kilobytes)
- **JSON export and import** (a browser is not a backup, and one file is how the kitchen moves to another device)
- **`node --test` for the matching** (the deck, the ordering and the swipe bookkeeping are pure functions, so the parts that could go wrong are testable without a browser or a dependency)

---

## 📝 Notes

- **The ingredient list is matched, not measured.** The app knows you have eggs, not that you have three. So cooking a meal does not remove anything from the kitchen.
- **Staples are always assumed**: salt, pepper, oil and water. Everything else has to be in the kitchen.
- **Thirty recipes, hand-written**, in `RECIPES` in `src/logic.js`. Adding one is a single object with a name, a time, its ingredients and a two-line method.
- **Ingredient names must match.** `bell pepper` and `pepper` are different things, and the second one is a staple. The quick-add chips use the exact words the recipes use.
- **The demo kitchen is seeded on first load** so the app opens with something to swipe. *Empty the kitchen* and *Reset* are both one tap.
- **One deck at a time.** The deck is rebuilt from the kitchen every time it is drawn, so changing the time setting or adding an ingredient reshuffles it.
- **The swipe is remembered**: passes and keeps are stored, so a meal you passed does not come back on the next visit. Undo is the way back.
- **Opening the file directly works**, but a browser that blocks storage on `file://` (Safari does) will run the app and forget it on reload. Use the local server if you want it to stick.
- **No analytics, no tracking, no network requests after the page loads.**

---

## 📄 License

MIT License with Attribution. Reuse is fine, but you must give visible credit to [muhammed-a-coder](https://github.com/muhammed-a-coder). See [LICENSE](LICENSE).

---

**Author:** [Muhammed Azzouz Ali](https://github.com/muhammed-a-coder)
