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
const trayQuantity = () => tray.reduce((sum, item) => sum + item.quantity, 0);
let quantity = 1;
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
  byId('minus').disabled = quantity === 1;
  byId('plus').disabled = quantity === 99;
  byId('unit').textContent = money(price());
  byId('add').textContent = 'Add to tray · ' + money(price() * quantity);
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

function renderTray() {
  byId('items').replaceChildren();
  tray.forEach((item, index) => {
    const row = document.createElement('li');
    const description = document.createElement('div');
    description.textContent = item.quantity + ' × ' + item.base;
    const details = document.createElement('small');
    details.textContent = item.weight + ' g per bite · ' + item.filling + ' · ' + money(item.price) + ' each';
    description.append(details);
    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove recipe ' + (index + 1));
    remove.onclick = () => { tray.splice(index, 1); renderTray(); };
    row.append(description, remove);
    byId('items').append(row);
  });
  const count = trayQuantity();
  const remaining = minimumOrder - count;
  byId('count').textContent = count;
  byId('total').textContent = money(tray.reduce((sum, item) => sum + item.price * item.quantity, 0));
  byId('empty').hidden = tray.length > 0;
  byId('order').disabled = remaining > 0;
  const minimumNote = byId('orderMinimum');
  minimumNote.hidden = remaining <= 0;
  minimumNote.textContent = count === 0
    ? 'Minimum order is ' + minimumOrder + ' Chocora bites. Mix any recipes.'
    : 'Add ' + remaining + ' more ' + (remaining === 1 ? 'bite' : 'bites') + ' to reach the ' + minimumOrder + '-bite minimum.';
}

byId('add').onclick = () => {
  const base = bases.flatMap(({name}, i) => blend[i] ? [blend[i] + '% ' + name.toLowerCase()] : []).join(' + ');
  const filling = fillings.flatMap(({name}, i) => weights[i] ? [grams(weights[i]) + ' ' + name.toLowerCase()] : []).join(', ') || 'Plain';
  const existing = tray.find(item => item.base === base && item.filling === filling);
  if (existing) existing.quantity += quantity;
  else tray.push({base, filling, quantity, weight: biteGrams(), price: price()});
  renderTray();
  const count = byId('count').textContent;
  byId('status').textContent = 'Tray now has ' + count + ' Chocora ' + (count === '1' ? 'bite.' : 'bites.');
  byId('add').animate([{transform:'scale(.98)'},{transform:'scale(1)'}], {duration:220});
};

const checkout = byId('checkout');
const address = byId('address');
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
  if (delivery && !address.value.trim()) {
    address.setCustomValidity('Enter your tower and flat number.');
    address.reportValidity();
    return;
  }
  const lines = tray.map(item => `${item.quantity} × ${item.weight} g Chocora ${item.quantity === 1 ? 'bite' : 'bites'} (${item.base}; ${item.filling}) — ${money(item.price * item.quantity)}`);
  const method = delivery ? 'Deliver to my flat: ' + address.value.trim() : 'Pickup at House 31085';
  const message = ['Hi The Chocora Studio! I’d like to request:', '', ...lines, '', 'Tray total: ' + byId('total').textContent, method, delivery ? 'Please confirm availability, timing and any delivery fee.' : 'Please message me when my order is ready for pickup.'].join('\n');
  const chat = new URL('https://wa.me/919581262000');
  chat.searchParams.set('text', message);
  window.location.assign(chat.href);
});
address.addEventListener('input', () => address.setCustomValidity(''));
renderBuilder();
renderTray();
