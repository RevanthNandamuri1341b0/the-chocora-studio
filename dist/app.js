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
const minimumPerRecipe = 5;
const trayQuantity = () => tray.reduce((sum, item) => sum + item.quantity, 0);
let quantity = minimumPerRecipe;
let editing = null;
const money = (paise) => '₹' + (paise / 100).toFixed(2);
const grams = (steps) => steps / 2 + ' g';
const fillSteps = () => weights.reduce((sum, weight) => sum + weight, 0);
const biteGrams = () => baseBiteGrams + Math.max(0, fillSteps() / 2 - includedFillingGrams);
const price = () => 500 + Math.round(weights.reduce((sum, weight, i) => sum + weight * fillings[i].rate, 0) / 2);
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
  byId('another').hidden = !tray.length;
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

function recipeThumbnail(item) {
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

function renderTray() {
  const list = byId('items');
  list.replaceChildren();
  tray.forEach((item, index) => {
    const row = document.createElement('li');
    row.className = 'recipe-card';
    const description = document.createElement('div');
    description.className = 'recipe-info';
    const title = document.createElement('h3');
    title.textContent = item.base;
    const details = document.createElement('small');
    details.textContent = item.filling + ' · ' + item.weight + ' g per bite · ' + money(item.price) + ' each';

    const controls = document.createElement('div');
    controls.className = 'recipe-controls';
    const amount = document.createElement('div');
    amount.className = 'recipe-amount';
    const stepper = document.createElement('div');
    stepper.className = 'stepper';
    const increase = document.createElement('button');
    increase.type = 'button';
    increase.textContent = '+';
    increase.setAttribute('aria-label', 'Increase quantity for ' + item.base + ', ' + item.filling);
    const decrease = document.createElement('button');
    decrease.type = 'button';
    decrease.textContent = '−';
    decrease.setAttribute('aria-label', 'Decrease quantity for ' + item.base + ', ' + item.filling);
    const itemQuantity = document.createElement('output');
    itemQuantity.setAttribute('aria-label', 'Recipe quantity');
    const subtotal = document.createElement('strong');
    function renderAmount() {
      itemQuantity.textContent = item.quantity;
      subtotal.textContent = money(item.price * item.quantity);
      decrease.disabled = item.quantity <= minimumPerRecipe;
    }
    function changeAmount(delta) {
      item.quantity += delta;
      if (editing === item) {
        quantity = item.quantity;
        renderBuilder();
      }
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
    edit.setAttribute('aria-label', 'Edit recipe ' + (index + 1));
    edit.onclick = () => {
      editing = item;
      blend.splice(0, blend.length, ...item.blend);
      weights.splice(0, weights.length, ...item.weights);
      quantity = item.quantity;
      openBuilder();
    };
    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove recipe ' + (index + 1));
    remove.onclick = () => {
      tray.splice(index, 1);
      if (editing === item) resetBuilder();
      renderBuilder();
      renderTray();
      byId('trayAdd').focus();
    };
    actions.append(edit, remove);
    controls.append(amount, actions);
    description.append(title, details, controls);
    row.append(recipeThumbnail(item), description);
    list.append(row);
  });
  renderTraySummary();
}

function renderTraySummary() {
  const count = trayQuantity();
  const remaining = minimumOrder - count;
  byId('count').textContent = count;
  byId('total').textContent = money(tray.reduce((sum, item) => sum + item.price * item.quantity, 0));
  byId('empty').hidden = tray.length > 0;
  byId('trayProgress').max = minimumOrder;
  byId('trayProgress').value = Math.min(count, minimumOrder);
  byId('order').disabled = remaining > 0;
  const minimumNote = byId('orderMinimum');
  if (remaining <= 0) minimumNote.textContent = count + ' bites · Ready to order';
  else if (count === 0) minimumNote.textContent = 'Minimum order is ' + minimumOrder + ' Chocora bites. Mix any recipes.';
  else minimumNote.textContent = count + ' / ' + minimumOrder + ' bites · Add ' + remaining + ' more to order';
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
byId('trayAdd').onclick = () => { if (tray.length) resetBuilder(); openBuilder(); };
byId('add').onclick = () => {
  const base = bases.flatMap(({name}, i) => blend[i] ? [blend[i] + '% ' + name.toLowerCase()] : []).join(' + ');
  const filling = fillings.flatMap(({name}, i) => weights[i] ? [grams(weights[i]) + ' ' + name.toLowerCase()] : []).join(', ') || 'Plain';
  const item = {base, filling, blend: [...blend], weights: [...weights], quantity, weight: biteGrams(), price: price()};
  const existing = tray.find(entry => entry !== editing && entry.base === base && entry.filling === filling);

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
  byId('status').textContent = action + ' ' + trayQuantity() + ' in your tray.';
};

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
  if (trayQuantity() < minimumOrder) return;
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
  const recipes = tray.map((item, index) => {
    const fillingSteps = item.weights.reduce((sum, steps) => sum + steps, 0);
    const compoundGrams = item.weight - fillingSteps / 2;
    const melt = bases.flatMap(({name}, i) => item.blend[i]
      ? [g(compoundGrams * item.blend[i] / 100 * item.quantity) + ' ' + name.toLowerCase()]
      : []);
    const batchFillings = fillings.flatMap(({name}, i) => item.weights[i]
      ? [g(item.weights[i] / 2 * item.quantity) + ' ' + name.toLowerCase()]
      : []);
    return [
      '*RECIPE ' + (index + 1) + ' of ' + tray.length + '* · ' + item.quantity + ' bites',
      'Blend: ' + item.base,
      'Fillings: ' + (fillingSteps ? item.filling + ' per bite' : 'None (plain)'),
      'Bite weight: ' + item.weight + ' g',
      'Price: ' + money(item.price) + ' × ' + item.quantity + ' = ' + money(item.price * item.quantity),
      '',
      '_Prep for this batch_',
      '• Melt: ' + melt.join(' + ') + (melt.length > 1 ? ' (' + g(compoundGrams * item.quantity) + ' total)' : ''),
      '• Fillings: ' + (batchFillings.length ? batchFillings.join(' + ') : 'None')
    ].join('\n');
  });
  const total = byId('total').textContent;
  const message = [
    'Hi! 👋 I\'d like to place an order with *The Chocora Studio*.',
    '',
    '*🧾 ORDER SUMMARY*',
    'Name: ' + name,
    delivery ? 'Delivery to: ' + address.value.trim() : 'Pickup at: House 31085',
    'Bites: ' + trayQuantity() + ' (' + tray.length + (tray.length === 1 ? ' recipe)' : ' recipes)'),
    'Order total: *' + total + '*',
    '',
    divider,
    recipes.join('\n' + divider + '\n'),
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
renderTray();
