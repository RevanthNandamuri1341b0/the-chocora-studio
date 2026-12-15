const byId = (id) => document.getElementById(id);
const bases = [
  { name: 'Dark', color: '#452015' },
  { name: 'Milk', color: '#945638' },
  { name: 'White', color: '#f4d6a0' }
];
const fillings = [
  { name: 'Peanut', rate: 100 },
  { name: 'Cashew', rate: 125 },
  { name: 'Almond', rate: 150 },
  { name: 'Sunflower + pumpkin', rate: 100, provisional: true }
];
const blend = [100, 0, 0];
const weights = [0, 0, 0, 0]; // Half-gram increments
const maxFillSteps = 8;
const baseBiteGrams = 7;
const includedFillingGrams = 2;
const tray = [];
const minimumOrder = 10;
const minimumPerRecipe = 10;
let quantity = minimumPerRecipe;
let editing = null;
const money = (paise) => '₹' + (paise / 100).toFixed(2);
const grams = (steps) => steps / 2 + ' g';
const fillSteps = () => weights.reduce((sum, weight) => sum + weight, 0);
const biteGrams = () => baseBiteGrams + Math.max(0, fillSteps() / 2 - includedFillingGrams);
const price = () => 500 + Math.round(weights.reduce((sum, weight, i) => sum + weight * fillings[i].rate, 0) / 2);

// Tray helpers, split by item kind ('bite' or 'pebble') -----------------
const biteTray = () => tray.filter((item) => item.kind === 'bite');
const pebbleTray = () => tray.filter((item) => item.kind === 'pebble');
const biteCount = () => biteTray().reduce((sum, item) => sum + item.quantity, 0);
const pebblePackCount = () => pebbleTray().reduce((sum, item) => sum + item.quantity, 0);
const pebbleGramTotal = () => pebbleTray().reduce((sum, item) => sum + item.weight * item.quantity, 0);
const trayTotal = () => tray.reduce((sum, item) => sum + item.price * item.quantity, 0);
const trayReady = () => tray.length > 0 && (biteCount() === 0 || biteCount() >= minimumOrder);

byId('blends').innerHTML = bases.map(({name,color}, i) => `
  <label class="blend"><span><i class="swatch" style="background:${color}"></i>${name}</span>
  <input id="base${i}" type="range" min="0" max="100" step="5" value="${blend[i]}" aria-label="${name} compound percentage">
  <output id="pct${i}" for="base${i}"></output></label>`).join('');
byId('fillings').innerHTML = fillings.map(({name, rate, provisional}, i) => `
  <div class="filling"><div>${name}<small>+${money(rate)} / g${provisional ? ' · trial price' : ''}</small></div>
  <div class="stepper"><button id="down${i}" aria-label="Less ${name}">−</button>
  <output id="weight${i}" aria-label="${name} weight"></output>
  <button id="up${i}" aria-label="More ${name}">+</button></div></div>`).join('');

function renderBuilder() {
  bases.forEach((base, i) => {
    byId('base' + i).value = blend[i];
    byId('base' + i).setAttribute('aria-valuetext', blend[i] + '%');
    byId('pct' + i).textContent = blend[i] + '%';
  });
  fillings.forEach((filling, i) => {
    byId('weight' + i).textContent = grams(weights[i]);
    byId('down' + i).disabled = weights[i] === 0;
    byId('up' + i).disabled = fillSteps() >= maxFillSteps;
  });
  byId('fillWeight').textContent = fillSteps() / 2 + ' / ' + grams(maxFillSteps);
  byId('biteWeight').textContent = biteGrams() + ' g';
  byId('qty').textContent = quantity;
  byId('minus').disabled = quantity <= minimumPerRecipe;
  byId('plus').disabled = quantity >= 99;
  byId('unit').textContent = money(price());
  byId('builderTitle').textContent = editing ? 'Edit recipe' : 'Customize a bite';
  byId('add').textContent = (editing ? 'Save recipe · ' : 'Add to tray · ') + money(price() * quantity);
  byId('another').textContent = editing ? 'Cancel edit' : 'Customize another recipe';
  byId('another').hidden = !biteTray().length;
  window.chocolateRecipe = {blend: [...blend], weights: [...weights]};
  window.dispatchEvent(new Event('recipechange'));
}

bases.forEach((base, i) => {
  byId('base' + i).addEventListener('input', (event) => {
    const next = Number(event.target.value);
    const others = [0, 1, 2].filter(index => index !== i);
    const remaining = (100 - next) / 5;
    const previous = blend[others[0]] + blend[others[1]];
    const first = previous ? Math.round(remaining * blend[others[0]] / previous) : remaining;
    blend[others[0]] = first * 5;
    blend[others[1]] = (remaining - first) * 5;
    blend[i] = next;
    renderBuilder();
  });
});
fillings.forEach((filling, i) => {
  byId('down' + i).onclick = () => { weights[i]--; renderBuilder(); };
  byId('up' + i).onclick = () => { weights[i]++; renderBuilder(); };
});
byId('minus').onclick = () => { quantity--; renderBuilder(); };
byId('plus').onclick = () => { quantity++; renderBuilder(); };
byId('surprise').onclick = () => {
  const first = Math.floor(Math.random() * 21);
  const second = Math.floor(Math.random() * (21 - first));
  blend.splice(0, 3, first * 5, second * 5, (20 - first - second) * 5);
  weights.fill(0);
  weights[Math.floor(Math.random() * fillings.length)] = 2;
  weights[Math.floor(Math.random() * fillings.length)] += 1;
  renderBuilder();
};

function biteThumbnail(item) {
  const thumb = document.createElement('div');
  thumb.className = 'recipe-thumb';
  thumb.setAttribute('aria-hidden', 'true');
  const bite = document.createElement('div');
  bite.className = 'recipe-bite';
  const rgb = [1, 3, 5].map(offset => Math.round(bases.reduce((sum, base, i) =>
    sum + parseInt(base.color.slice(offset, offset + 2), 16) * item.blend[i] / 100, 0)));
  bite.style.setProperty('--bite', 'rgb(' + rgb.join(',') + ')');
  const colors = ['#c88d56', '#f4cc93', '#a35f35', '#82944d'];
  const points = [[30,26],[56,37],[64,65],[40,66],[42,44],[68,46],[23,48],[50,19]];
  let next = 0;
  item.weights.forEach((weight, i) => {
    for (let j = 0; j < weight; j++) {
      const [left, top] = points[next++];
      const fleck = document.createElement('i');
      fleck.className = 'recipe-fleck';
      fleck.style.left = left + '%';
      fleck.style.top = top + '%';
      fleck.style.background = colors[i];
      bite.append(fleck);
    }
  });
  thumb.append(bite);
  return thumb;
}

function pebbleThumbnail(item) {
  const thumb = document.createElement('div');
  thumb.className = 'recipe-thumb';
  thumb.setAttribute('aria-hidden', 'true');
  const shape = document.createElement('div');
  shape.className = 'pebble-shape pebble-shape--small';
  shape.style.setProperty('--pebble', pebbleCoatings.find(c => c.name === item.coating).color);
  thumb.append(shape);
  return thumb;
}

function trayThumbnail(item) {
  return item.kind === 'pebble' ? pebbleThumbnail(item) : biteThumbnail(item);
}

function renderTray() {
  const list = byId('items');
  list.replaceChildren();
  tray.forEach((item, index) => {
    const isPebble = item.kind === 'pebble';
    const minQty = isPebble ? 1 : minimumPerRecipe;
    const row = document.createElement('li');
    row.className = 'recipe-card';
    const description = document.createElement('div');
    description.className = 'recipe-info';
    const title = document.createElement('h3');
    title.textContent = isPebble ? item.nut + ' · ' + item.coating : item.base;
    const details = document.createElement('small');
    details.textContent = isPebble
      ? item.weight + ' g per pack · ' + money(item.price) + ' per pack'
      : item.filling + ' · ' + item.weight + ' g per bite · ' + money(item.price) + ' each';

    const controls = document.createElement('div');
    controls.className = 'recipe-controls';
    const amount = document.createElement('div');
    amount.className = 'recipe-amount';
    const stepper = document.createElement('div');
    stepper.className = 'stepper';
    const increase = document.createElement('button');
    increase.type = 'button';
    increase.textContent = '+';
    increase.setAttribute('aria-label', 'Increase quantity for ' + title.textContent);
    const decrease = document.createElement('button');
    decrease.type = 'button';
    decrease.textContent = '−';
    decrease.setAttribute('aria-label', 'Decrease quantity for ' + title.textContent);
    const itemQuantity = document.createElement('output');
    itemQuantity.setAttribute('aria-label', isPebble ? 'Pack quantity' : 'Recipe quantity');
    const subtotal = document.createElement('strong');
    function renderAmount() {
      itemQuantity.textContent = item.quantity;
      subtotal.textContent = money(item.price * item.quantity);
      decrease.disabled = item.quantity <= minQty;
    }
    function changeAmount(delta) {
      item.quantity += delta;
      if (!isPebble && editing === item) { quantity = item.quantity; renderBuilder(); }
      if (isPebble && pebbleEditing === item) { pebbleQty = item.quantity; renderPebbleBuilder(); }
      renderAmount();
      renderTraySummary();
      if (decrease.disabled && document.activeElement === decrease) increase.focus();
    }
    increase.onclick = () => changeAmount(1);
    decrease.onclick = () => changeAmount(-1);
    stepper.append(decrease, itemQuantity, increase);
    amount.append(stepper, subtotal);
    renderAmount();

    const actions = document.createElement('div');
    actions.className = 'recipe-actions';
    const edit = document.createElement('button');
    edit.className = 'remove';
    edit.textContent = 'Edit';
    edit.setAttribute('aria-label', 'Edit ' + (index + 1));
    edit.onclick = () => {
      if (isPebble) {
        pebbleEditing = item;
        pebbleNutIndex = pebbleNuts.findIndex(n => n.name === item.nut);
        pebbleCoatingIndex = pebbleCoatings.findIndex(c => c.name === item.coating);
        pebbleWeight = item.weight;
        pebbleQty = item.quantity;
        openPebbleBuilder();
      } else {
        editing = item;
        blend.splice(0, blend.length, ...item.blend);
        weights.splice(0, weights.length, ...item.weights);
        quantity = item.quantity;
        openBuilder();
      }
    };
    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + (index + 1));
    remove.onclick = () => {
      tray.splice(index, 1);
      if (!isPebble && editing === item) resetBuilder();
      if (isPebble && pebbleEditing === item) resetPebbleBuilder();
      renderBuilder();
      renderPebbleBuilder();
      renderTray();
      byId('trayAdd').focus();
    };
    actions.append(edit, remove);
    controls.append(amount, actions);
    description.append(title, details, controls);
    row.append(trayThumbnail(item), description);
    list.append(row);
  });
  renderTraySummary();
}

function renderTraySummary() {
  const bites = biteCount();
  const remaining = minimumOrder - bites;
  const packs = pebblePackCount();
  const packGrams = pebbleGramTotal();
  byId('count').textContent = biteCount() + packs;
  byId('total').textContent = money(trayTotal());
  byId('empty').hidden = tray.length > 0;
  byId('trayProgress').hidden = bites === 0;
  byId('trayProgress').max = minimumOrder;
  byId('trayProgress').value = Math.min(bites, minimumOrder);
  byId('order').disabled = !trayReady();
  const minimumNote = byId('orderMinimum');
  if (bites === 0) minimumNote.textContent = packs ? '' : 'Add Chocora Pebbles or custom bites to order.';
  else if (remaining <= 0) minimumNote.textContent = bites + ' bites · Ready to order';
  else minimumNote.textContent = bites + ' / ' + minimumOrder + ' bites · Add ' + remaining + ' more to order';
  const pebbleNote = byId('pebbleOrderNote');
  pebbleNote.textContent = packs ? packs + ' Pebble pack' + (packs === 1 ? '' : 's') + ' · ' + packGrams + ' g' : '';
  pebbleNote.hidden = !packs;
}

function resetBuilder() {
  editing = null;
  blend.splice(0, blend.length, 100, 0, 0);
  weights.fill(0);
  quantity = minimumPerRecipe;
}

function openBuilder() {
  byId('status').textContent = '';
  renderBuilder();
  byId('builderTitle').focus({preventScroll: true});
  byId('builder').scrollIntoView({block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}

byId('another').onclick = () => { resetBuilder(); openBuilder(); };
byId('trayAdd').onclick = () => { if (biteTray().length) resetBuilder(); openBuilder(); };
byId('add').onclick = () => {
  const base = bases.flatMap(({name}, i) => blend[i] ? [blend[i] + '% ' + name.toLowerCase()] : []).join(' + ');
  const filling = fillings.flatMap(({name}, i) => weights[i] ? [grams(weights[i]) + ' ' + name.toLowerCase()] : []).join(', ') || 'Plain';
  const item = {kind: 'bite', base, filling, blend: [...blend], weights: [...weights], quantity, weight: biteGrams(), price: price()};
  const existing = tray.find(entry => entry.kind === 'bite' && entry !== editing && entry.base === base && entry.filling === filling);

  if (existing) {
    existing.quantity += quantity;
    if (editing) tray.splice(tray.indexOf(editing), 1);
  } else if (editing) {
    tray.splice(tray.indexOf(editing), 1, item);
  } else {
    tray.push(item);
  }

  const action = editing ? 'Recipe updated.' : 'Recipe added.';
  editing = null;
  renderBuilder();
  renderTray();
  byId('status').textContent = action + ' ' + biteCount() + ' bites in your tray.';
};

// Chocora Pebbles --------------------------------------------------------
// Central, provisional pricing — confirm ingredient costs and batch yield
// before publishing this collection for real orders.
const pebblePricing = { perStepPaise: 4900, stepGrams: 25 };
const pebbleMaxWeight = 200;
const pebbleNuts = [
  { name: 'Almond' },
  { name: 'Cashew' }
];
const pebbleCoatings = [
  { name: 'White', color: '#f4d6a0' },
  { name: 'Milk', color: '#945638' },
  { name: 'Dark', color: '#452015' }
];
let pebbleNutIndex = 0;
let pebbleCoatingIndex = 1;
let pebbleWeight = 25;
let pebbleQty = 1;
let pebbleEditing = null;
const pebblePackPrice = () => Math.round(pebbleWeight / pebblePricing.stepGrams) * pebblePricing.perStepPaise;

byId('pebbleNuts').innerHTML = pebbleNuts.map(({name}, i) => `
  <label class="pill"><input type="radio" name="pebbleNut" value="${i}" ${i === pebbleNutIndex ? 'checked' : ''}>${name}</label>`).join('');
byId('pebbleCoatings').innerHTML = pebbleCoatings.map(({name, color}, i) => `
  <label class="pill"><input type="radio" name="pebbleCoating" value="${i}"><i class="swatch" style="background:${color}"></i>${name}</label>`).join('');

function renderPebbleBuilder() {
  pebbleWeight = Math.min(pebbleMaxWeight, Math.max(pebblePricing.stepGrams, pebbleWeight));
  byId('pebbleNuts').querySelectorAll('input').forEach((input, i) => { input.checked = i === pebbleNutIndex; });
  byId('pebbleCoatings').querySelectorAll('input').forEach((input, i) => { input.checked = i === pebbleCoatingIndex; });
  byId('pebbleWeightLabel').textContent = pebbleWeight + ' g';
  byId('pebbleWeightOut').textContent = pebbleWeight + ' g';
  byId('pebbleWeightMinus').disabled = pebbleWeight <= pebblePricing.stepGrams;
  byId('pebbleWeightPlus').disabled = pebbleWeight >= pebbleMaxWeight;
  byId('pebbleUnit').textContent = money(pebblePackPrice());
  byId('pebblePackWeight').textContent = pebbleWeight + ' g';
  byId('pebbleQty').textContent = pebbleQty;
  byId('pebbleMinus').disabled = pebbleQty <= 1;
  byId('pebblePlus').disabled = pebbleQty >= 99;
  byId('pebblesTitle').textContent = pebbleEditing ? 'Edit Pebbles pack' : 'Pick your Pebbles';
  byId('pebbleSummary').textContent = pebbleWeight + ' g per pack × ' + pebbleQty + ' pack' + (pebbleQty > 1 ? 's' : '') +
    ' = ' + (pebbleWeight * pebbleQty) + ' g total.';
  byId('pebbleAdd').textContent = (pebbleEditing ? 'Save pack · ' : 'Add to tray · ') + money(pebblePackPrice() * pebbleQty);
  byId('pebbleAnother').textContent = pebbleEditing ? 'Cancel edit' : 'Add another Pebble pack';
  byId('pebbleAnother').hidden = !pebbleTray().length;
  byId('pebbleFallback').style.setProperty('--pebble', pebbleCoatings[pebbleCoatingIndex].color);
  window.pebbleRecipe = {nut: pebbleNuts[pebbleNutIndex].name, coatingColor: pebbleCoatings[pebbleCoatingIndex].color};
  window.dispatchEvent(new Event('pebblechange'));
}

byId('pebbleNuts').addEventListener('change', (event) => { pebbleNutIndex = Number(event.target.value); renderPebbleBuilder(); });
byId('pebbleCoatings').addEventListener('change', (event) => { pebbleCoatingIndex = Number(event.target.value); renderPebbleBuilder(); });
byId('pebbleWeightMinus').onclick = () => { pebbleWeight -= pebblePricing.stepGrams; renderPebbleBuilder(); };
byId('pebbleWeightPlus').onclick = () => { pebbleWeight += pebblePricing.stepGrams; renderPebbleBuilder(); };
byId('pebbleMinus').onclick = () => { pebbleQty--; renderPebbleBuilder(); };
byId('pebblePlus').onclick = () => { pebbleQty++; renderPebbleBuilder(); };

function resetPebbleBuilder() {
  pebbleEditing = null;
  pebbleNutIndex = 0;
  pebbleCoatingIndex = 1;
  pebbleWeight = pebblePricing.stepGrams;
  pebbleQty = 1;
}

function openPebbleBuilder() {
  byId('pebbleStatus').textContent = '';
  renderPebbleBuilder();
  byId('pebblesTitle').focus({preventScroll: true});
  byId('pebbles').scrollIntoView({block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}

byId('pebbleAnother').onclick = () => { resetPebbleBuilder(); openPebbleBuilder(); };
byId('pebbleAdd').onclick = () => {
  const nut = pebbleNuts[pebbleNutIndex].name;
  const coating = pebbleCoatings[pebbleCoatingIndex].name;
  const item = {kind: 'pebble', nut, coating, weight: pebbleWeight, quantity: pebbleQty, price: pebblePackPrice()};
  const existing = tray.find(entry => entry.kind === 'pebble' && entry !== pebbleEditing &&
    entry.nut === nut && entry.coating === coating && entry.weight === pebbleWeight);

  if (existing) {
    existing.quantity += pebbleQty;
    if (pebbleEditing) tray.splice(tray.indexOf(pebbleEditing), 1);
  } else if (pebbleEditing) {
    tray.splice(tray.indexOf(pebbleEditing), 1, item);
  } else {
    tray.push(item);
  }

  const action = pebbleEditing ? 'Pack updated.' : 'Pack added.';
  pebbleEditing = null;
  renderPebbleBuilder();
  renderTray();
  byId('pebbleStatus').textContent = action + ' ' + pebblePackCount() + ' pack' + (pebblePackCount() === 1 ? '' : 's') + ' in your tray.';
};

// Checkout ---------------------------------------------------------------
const checkout = byId('checkout');
const address = byId('address');
const customerName = byId('customerName');
checkout.addEventListener('change', () => {
  const isDelivery = checkout.elements.fulfilment.value === 'Delivery';
  byId('addressLabel').hidden = !isDelivery;
  byId('pickupNote').hidden = isDelivery;
  address.required = isDelivery;
});
checkout.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!trayReady()) return;
  const delivery = checkout.elements.fulfilment.value === 'Delivery';
  const name = customerName.value.trim().replace(/\s+/g, ' ');
  if (!name) {
    customerName.setCustomValidity('Enter a name or nickname.');
    customerName.reportValidity();
    return;
  }
  if (delivery && !address.value.trim()) {
    address.setCustomValidity('Enter your tower and flat number.');
    address.reportValidity();
    return;
  }
  const g = (value) => Math.round(value * 10) / 10 + ' g';
  const divider = '━━━━━━━━━━━━━━';

  const pebbleLines = pebbleTray().map((item, index) => [
    index + 1 + '. ' + item.nut + ' · ' + item.coating,
    '   ' + item.quantity + ' × ' + item.weight + ' g pack' + (item.quantity > 1 ? 's' : '') +
      ' · ' + (item.weight * item.quantity) + ' g total',
    '   ' + money(item.price) + ' per pack · ' + money(item.price * item.quantity) + ' subtotal'
  ].join('\n'));

  const biteRecipes = biteTray().map((item, index) => {
    const fillingSteps = item.weights.reduce((sum, steps) => sum + steps, 0);
    const batchFillings = fillings.flatMap(({name}, i) => item.weights[i]
      ? [g(item.weights[i] / 2 * item.quantity) + ' ' + name.toLowerCase()]
      : []);
    return [
      '*RECIPE ' + (index + 1) + ' of ' + biteTray().length + '* · ' + item.quantity + ' bites',
      'Blend: ' + item.base,
      'Fillings: ' + (fillingSteps ? item.filling + ' per bite' : 'None (plain)'),
      'Bite weight: ' + item.weight + ' g',
      'Price: ' + money(item.price) + ' × ' + item.quantity + ' = ' + money(item.price * item.quantity),
      '',
      '_Prep for this batch_',
      '• Melt: ' + item.base,
      '• Fillings: ' + (batchFillings.length ? batchFillings.join(' + ') : 'None')
    ].join('\n');
  });

  const blocks = [];
  if (pebbleLines.length) blocks.push(['*🍬 CHOCORA PEBBLES*', '', pebbleLines.join('\n\n')].join('\n'));
  if (biteRecipes.length) blocks.push(['*🍪 CUSTOM CHOCORA BITES*', '', biteRecipes.join('\n\n')].join('\n'));

  const summary = ['*🧾 ORDER SUMMARY*', 'Name: ' + name,
    delivery ? 'Delivery to: ' + address.value.trim() : 'Pickup at: House 31085'];
  if (pebbleTray().length) summary.push('Chocora Pebbles: ' + pebblePackCount() + ' pack' + (pebblePackCount() === 1 ? '' : 's') +
    ' · ' + pebbleGramTotal() + ' g');
  if (biteTray().length) summary.push('Chocora Bites: ' + biteCount() + ' bites (' + biteTray().length +
    ' recipe' + (biteTray().length === 1 ? '' : 's') + ')');
  const total = byId('total').textContent;
  summary.push('Order total: *' + total + '*');

  const message = [
    'Hi! 👋 I\'d like to place an order with *The Chocora Studio*.',
    '',
    summary.join('\n'),
    '',
    divider,
    blocks.join('\n' + divider + '\n'),
    divider,
    '',
    '*💳 PAYMENT*',
    'Amount due: *' + total + '*',
    delivery ? 'Pay on delivery, once you receive your bites.' : 'Pay at pickup, when you collect your bites.',
    '',
    '⏰ _The ' + (delivery ? 'delivery' : 'pickup') + ' time will be shared once The Chocora Studio acknowledges this order._'
  ].join('\n');
  const chat = new URL('https://wa.me/919581262000');
  chat.searchParams.set('text', message);
  window.location.assign(chat.href);
});
address.addEventListener('input', () => address.setCustomValidity(''));
customerName.addEventListener('input', () => customerName.setCustomValidity(''));
renderBuilder();
renderPebbleBuilder();
renderTray();
