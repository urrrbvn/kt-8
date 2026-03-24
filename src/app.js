
const defaultData = [
  { period: 'Декабрь 2024', quantity: 118, revenue: 8850, markup: 18 },
  { period: 'Январь 2025', quantity: 110, revenue: 8030, markup: 18 },
  { period: 'Февраль 2025', quantity: 124, revenue: 9300, markup: 20 },
  { period: 'Март 2025', quantity: 135, revenue: 10530, markup: 22 },
  { period: 'Апрель 2025', quantity: 128, revenue: 10112, markup: 21 },
  { period: 'Май 2025', quantity: 142, revenue: 11502, markup: 23 },
  { period: 'Июнь 2025', quantity: 150, revenue: 12450, markup: 24 }
];

let state = JSON.parse(JSON.stringify(defaultData));

const fmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const percentFmt = new Intl.NumberFormat('ru-RU', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function computeRows(data) {
  return data.map(row => {
    const price = row.revenue / row.quantity;
    const cost = price - row.markup;
    const income = row.revenue - cost * row.quantity; // то же, что quantity * markup
    return { ...row, price, cost, income };
  });
}

function computeFactors(rows) {
  const result = [];
  for (let i = 1; i < rows.length; i += 1) {
    const prev = rows[i - 1];
    const cur = rows[i];
    const revenueDelta = cur.revenue - prev.revenue;
    const revenueVolumeEffect = (cur.quantity - prev.quantity) * prev.price;
    const revenuePriceEffect = (cur.price - prev.price) * cur.quantity;

    const incomeDelta = cur.income - prev.income;
    const incomeVolumeEffect = (cur.quantity - prev.quantity) * prev.markup;
    const incomeMarkupEffect = (cur.markup - prev.markup) * cur.quantity;

    result.push({
      period: cur.period,
      revenueDelta,
      revenueVolumeEffect,
      revenuePriceEffect,
      incomeDelta,
      incomeVolumeEffect,
      incomeMarkupEffect
    });
  }
  return result;
}

function renderInputTable() {
  const table = document.getElementById('inputTable');
  const head = `
    <tr>
      <th>Период</th>
      <th>Объём продаж, шт.</th>
      <th>Выручка, ₽</th>
      <th>Наценка, ₽/шт.</th>
    </tr>`;
  const body = state.map((row, idx) => `
    <tr>
      <td>${row.period}</td>
      <td><input type="number" min="1" step="1" data-index="${idx}" data-field="quantity" value="${row.quantity}"></td>
      <td><input type="number" min="1" step="1" data-index="${idx}" data-field="revenue" value="${row.revenue}"></td>
      <td><input type="number" min="0" step="1" data-index="${idx}" data-field="markup" value="${row.markup}"></td>
    </tr>`).join('');
  table.innerHTML = head + body;

  table.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', (e) => {
      const { index, field } = e.target.dataset;
      state[index][field] = Number(e.target.value);
    });
  });
}

function renderStats(rows, factors) {
  const stats = document.getElementById('stats');
  const totalRevenue = rows.slice(1).reduce((sum, row) => sum + row.revenue, 0);
  const totalIncome = rows.slice(1).reduce((sum, row) => sum + row.income, 0);
  const avgPrice = rows.slice(1).reduce((sum, row) => sum + row.price, 0) / (rows.length - 1);
  const maxAbsFactor = factors.reduce((max, row) => {
    const values = [Math.abs(row.revenueVolumeEffect), Math.abs(row.revenuePriceEffect), Math.abs(row.incomeVolumeEffect), Math.abs(row.incomeMarkupEffect)];
    return Math.max(max, ...values);
  }, 0);

  const items = [
    { value: fmt.format(totalRevenue) + ' ₽', label: 'Суммарная выручка за анализируемые месяцы' },
    { value: fmt.format(totalIncome) + ' ₽', label: 'Суммарный доход за анализируемые месяцы' },
    { value: fmt.format(avgPrice) + ' ₽', label: 'Средняя цена единицы товара' },
    { value: fmt.format(maxAbsFactor) + ' ₽', label: 'Максимальный по модулю факторный вклад' }
  ];

  stats.innerHTML = items.map(item => `
    <div class="stat card">
      <div class="value">${item.value}</div>
      <div class="label">${item.label}</div>
    </div>`).join('');
}

function renderCalcTable(rows) {
  const totalRevenue = rows.slice(1).reduce((sum, row) => sum + row.revenue, 0);
  const table = document.getElementById('calcTable');
  table.innerHTML = `
    <tr>
      <th>Период</th>
      <th>Цена, ₽/шт.</th>
      <th>Себестоимость, ₽/шт.</th>
      <th>Доход, ₽</th>
      <th>Доля выручки</th>
    </tr>
    ${rows.map((row, idx) => {
      const share = idx === 0 ? null : row.revenue / totalRevenue;
      return `
      <tr>
        <td>${row.period}</td>
        <td>${fmt.format(row.price)}</td>
        <td>${fmt.format(row.cost)}</td>
        <td>${fmt.format(row.income)}</td>
        <td>${share == null ? '—' : percentFmt.format(share)}</td>
      </tr>`;
    }).join('')}
  `;
}

function signClass(value) {
  return value >= 0 ? 'pos' : 'neg';
}

function renderFactorTable(factors) {
  const table = document.getElementById('factorTable');
  table.innerHTML = `
    <tr>
      <th>Период</th>
      <th>Δ Выручки</th>
      <th>Эффект объёма</th>
      <th>Эффект цены</th>
      <th>Δ Дохода</th>
      <th>Эффект объёма</th>
      <th>Эффект наценки</th>
    </tr>
    ${factors.map(row => `
      <tr>
        <td>${row.period}</td>
        <td class="${signClass(row.revenueDelta)}">${fmt.format(row.revenueDelta)}</td>
        <td class="${signClass(row.revenueVolumeEffect)}">${fmt.format(row.revenueVolumeEffect)}</td>
        <td class="${signClass(row.revenuePriceEffect)}">${fmt.format(row.revenuePriceEffect)}</td>
        <td class="${signClass(row.incomeDelta)}">${fmt.format(row.incomeDelta)}</td>
        <td class="${signClass(row.incomeVolumeEffect)}">${fmt.format(row.incomeVolumeEffect)}</td>
        <td class="${signClass(row.incomeMarkupEffect)}">${fmt.format(row.incomeMarkupEffect)}</td>
      </tr>`).join('')}
  `;

  const leader = factors.reduce((best, row) => {
    const candidates = [
      { label: `объём (${row.period})`, value: Math.abs(row.revenueVolumeEffect) },
      { label: `цена (${row.period})`, value: Math.abs(row.revenuePriceEffect) },
      { label: `наценка (${row.period})`, value: Math.abs(row.incomeMarkupEffect) }
    ];
    const local = candidates.sort((a, b) => b.value - a.value)[0];
    return !best || local.value > best.value ? local : best;
  }, null);

  document.getElementById('summaryText').textContent =
    `Самый сильный фактор в текущем примере: ${leader.label}, вклад ${fmt.format(leader.value)} ₽.`;
}

function renderChart(rows) {
  const canvas = document.getElementById('revenueChart');
  const ctx = canvas.getContext('2d');
  const values = rows.map(row => row.revenue);
  const labels = rows.map(row => row.period.replace(' 2025', '').replace(' 2024', ''));
  const max = Math.max(...values);
  const min = Math.min(...values);
  const w = canvas.width;
  const h = canvas.height;
  const pad = 42;

  ctx.clearRect(0, 0, w, h);
  ctx.font = '12px Arial';
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;

  for (let i = 0; i < 5; i += 1) {
    const y = pad + ((h - 2 * pad) / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
    ctx.stroke();

    const value = max - ((max - min) / 4) * i;
    ctx.fillText(fmt.format(value), 4, y + 4);
  }

  const points = values.map((value, idx) => {
    const x = pad + ((w - 2 * pad) / (values.length - 1)) * idx;
    const y = h - pad - ((value - min) / (max - min || 1)) * (h - 2 * pad);
    return { x, y, value, label: labels[idx] };
  });

  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  points.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  points.forEach(p => {
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillText(p.label, p.x - 20, h - 18);
  });
}

function recalc() {
  const rows = computeRows(state);
  const factors = computeFactors(rows);
  renderStats(rows, factors);
  renderCalcTable(rows);
  renderFactorTable(factors);
  renderChart(rows);
}

document.getElementById('recalcBtn').addEventListener('click', recalc);
document.getElementById('resetBtn').addEventListener('click', () => {
  state = clone(defaultData);
  renderInputTable();
  recalc();
});

renderInputTable();
recalc();
