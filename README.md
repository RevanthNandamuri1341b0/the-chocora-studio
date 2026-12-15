# The Chocora Studio

The Chocora Studio is a mobile-first chocolate picker for a gated community. Residents open the site from their society WhatsApp group, design their own **Chocora bites**, mix recipes in one tray, and send an order request to the maker on WhatsApp. The original working names were Honeycomb Studio and The Bite Lab.

## Product and pricing

Chocora bites are solid hexagonal chocolates. The 3D preview rotates and shows the chocolate blend and roasted fillings. Customers can blend dark, milk, and white compound in 5-percentage-point increments. The sliders rebalance to keep the total at 100%. Every blend starts at ₹5 per bite.

| Compound | Pack size | Purchase price | Cost of a plain 7 g bite |
| --- | ---: | ---: | ---: |
| Dark | 500 g | ₹200 | ₹2.80 |
| Milk | 500 g | ₹220 | ₹3.08 |
| White | 500 g | ₹232 | ₹3.25 |

These are the supplied purchase prices for the compound. The cost column covers the compound only. Selling prices use the rules below.

| Roasted filling | Selling price per gram |
| --- | ---: |
| Peanut | ₹1.00 |
| Cashew | ₹1.25 |
| Almond | ₹1.50 |
| Sunflower and pumpkin seed mix | ₹1.00, trial price |

Fillings are selected in 0.5 g increments, up to **4 g combined**. The first 2 g replace compound in a 7 g bite. Filling above 2 g increases the finished weight, up to **9 g**. For example, a bite with 1.5 g of filling uses 5.5 g of compound, while a bite with 4 g of filling uses 5 g of compound.

The price per bite is ₹5 plus the selected filling charges, rounded to the nearest paise. The recipe subtotal multiplies that displayed price by the quantity. For example, 2 g of peanut and 2 g of almond add ₹5 to the base, so five 9 g bites cost ₹50.

### Chocora Pebbles (seasonal)

Chocora Pebbles are whole nuts coated in compound chocolate and finished with a cocoa–Horlicks dusting, sold alongside the custom bites as a Christmas collection.

- **Nuts:** Almond or Cashew.
- **Coating:** White, Milk, or Dark compound — one coating per pack, separate from the bite blend sliders.
- **Pack weight:** starts at 25 g, in 25 g increments, up to 200 g. This is the finished weight of nuts, coating and dusting together.
- **Pack quantity:** starts at 1, independent of pack weight (e.g. 2 packs of 25 g is 50 g total; a single 50 g pack is also 50 g total, but a different line item).

Pricing is a central, provisional config in `dist/app.js` (`pebblePricing`): **₹49 per 25 g step**, scaling linearly with pack weight. Money is stored as integer paise throughout. This rate, the ingredient costs, and the batch yield still need the maker's confirmation before the collection goes live for real orders.

The ingredients and allergens panel next to the builder is placeholder text (compound chocolate, roasted nuts, cocoa and Horlicks malt) pending the maker's actual product labels, including storage guidance and shelf life.

No product photography was supplied, so the Pebbles preview is a 3D illustration (procedurally generated lumpy "stones," colored to the chosen coating, in `dist/scene.js`), not a photo, with a CSS fallback (`.pebble-shape` in `dist/style.css`) if WebGL is unavailable. Swap in real photos or a photo-based texture once available.

The Chocora Pebbles section appears first on the page, above the custom Chocora bite builder.

## Ordering and fulfilment

- Select the blend and fillings, or use **Surprise me** to try a recipe. Price and finished weight update as the recipe changes.
- Add at least **5 bites per recipe**. A tray can have multiple recipes, each with its own blend, fillings, and quantity. Identical recipes merge. Customers can edit or remove a recipe and adjust its quantity in the tray.
- The tray shows a thumbnail, recipe details, quantity, subtotal, and progress toward the **10-bite order minimum**. Two different recipes of five bites each qualify.
- Customers can pick up at **House 31085** or request delivery to their flat. Delivery requires a tower and flat number. The maker confirms pickup or delivery timing on WhatsApp.
- The checkout note in the local version reads **“Chocolate first, payment second. Pay when you get your bites!”** Payment is due at pickup or after successful delivery. The site does not collect payment or calculate a delivery fee.
- **Request on WhatsApp** opens a prefilled private chat with the configured maker number. The customer taps **Send**. The local draft shows the order total and fulfilment at the top, a *Chocora Pebbles* section (nut, coating, pack weight × quantity, subtotal) when the tray has any, a *Custom Chocora Bites* section (quantity, finished weight, subtotal, **compound grams to melt for the batch**, and **filling grams to add per bite**) when the tray has any, and the payment method and amount last. The chocolatier confirms the pickup or delivery time on WhatsApp after acknowledging the order; the draft does not propose a time.
- Pebbles and bites share one tray and one WhatsApp draft. A **single 25 g Pebble pack is enough on its own** — it does not need the 10-bite minimum. If the tray has any custom bites, that bite portion still needs its own 5-bites-per-recipe and 10-bites-per-order minimums; Pebble packs and their weight don't count toward those bite minimums.
- The tray is held in memory for the current page session. The site has no backend, order database, inventory tracking, or automatic confirmation.

## Source and local preview

This is a buildless static site. The deployable source is in `dist/`.

| File | Purpose |
| --- | --- |
| `dist/index.html` | Brand, builder, tray, checkout and customer-facing copy |
| `dist/chocora-logo.png` | Approved cocoa hexagon and ivory C artwork used in the header and splash |
| `dist/style.css` | Responsive layout, tray artwork and interaction styles |
| `dist/app.js` | Blend, pricing, weight, recipe and order rules, plus the WhatsApp recipient and message formatter |
| `dist/scene.js` | Three.js hexagonal bite geometry, lighting, animation and interactive toppings |
| `dist/three.module.js` | Vendored Three.js r170 |

To preview locally:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Open [localhost:8765](http://localhost:8765/).

## Hosting

GitHub Pages deploys `dist/` on every push to `main` (see `.github/workflows/pages.yml`).
Live site: https://revanthnandamuri1341b0.github.io/the-chocora-studio/

The order recipient (WhatsApp number) is configured in `dist/app.js`.

When you change `app.js`, `style.css` or `scene.js`, bump the `?v=` tag on its link in `dist/index.html` so phones load the new file instead of a cached copy.

## Before launch

The maker still needs to confirm the seed-mix price, the actual mould yield for loaded recipes, any delivery fee, and ingredient and allergen disclosures using the product labels. For Chocora Pebbles specifically: confirm the ₹49 / 25 g provisional rate, the nut and compound costs, the finished-pack yield, the ingredient and allergen labels (nuts, milk, wheat, barley), and storage guidance and shelf life — then swap the CSS illustration for real product photography.

Pebble preview revision awaiting review: Almond uses a tapered asymmetric oval; Cashew uses a rounded kidney curve. Both use the matte powder bump material. Nut selection swaps the cached geometry. No deployment performed.

Approved update: removed the Pebbles ingredients panel and its renderer. Both models now support screen-space trackball dragging and gentle idle rotation.
