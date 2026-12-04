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

## Ordering and fulfilment

- Select the blend and fillings, or use **Surprise me** to try a recipe. Price and finished weight update as the recipe changes.
- Add at least **5 bites per recipe**. A tray can have multiple recipes, each with its own blend, fillings, and quantity. Identical recipes merge. Customers can edit or remove a recipe and adjust its quantity in the tray.
- The tray shows a thumbnail, recipe details, quantity, subtotal, and progress toward the **10-bite order minimum**. Two different recipes of five bites each qualify.
- Customers can pick up at **House 31085** or request delivery to their flat. Delivery requires a tower and flat number. The maker confirms pickup or delivery timing on WhatsApp.
- The checkout note in the local version reads **“Chocolate first, payment second. Pay when you get your bites!”** Payment is due at pickup or after successful delivery. The site does not collect payment or calculate a delivery fee.
- **Request on WhatsApp** opens a prefilled private chat with the configured maker number. The customer taps **Send**. The local draft shows the order total and fulfilment at the top. Each numbered recipe gives the quantity, finished weight, subtotal, **compound grams to melt for the batch**, and **filling grams to add per bite**.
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

The maker still needs to confirm the seed-mix price, the actual mould yield for loaded recipes, any delivery fee, and ingredient and allergen disclosures using the product labels.
