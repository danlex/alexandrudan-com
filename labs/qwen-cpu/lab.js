'use strict';

// [control, candidate, percent change]. Compute from elapsed seconds before rounding.
const comparisons = [
  {
    labels: ['One stream', 'Four streams'],
    rates: [[22.98, 31.44, 36.80], [9.69, 13.05, 34.58]],
    note: 'Same 16 questions and 10.5 GiB expert cache. Fixed groups of four produced exactly the same outputs as one stream.'
  },
  {
    labels: ['Shared graph', 'Shared vocabulary scan'],
    rates: [[34.79, 36.20, 4.05], [14.07, 14.34, 1.93]],
    note: 'Four-way scoring improved generation in both orders. Performance-core speed differed by 12.37% in the first pair, which limits confidence in the size of the gain.'
  },
  {
    labels: ['Original pool', 'Two queues per stream'],
    rates: [[31.31, 32.68, 4.38], [12.29, 12.75, 3.75]],
    note: 'The first complete comparison gave opposite results by order. Generation gained 10.50% in the first pair and lost 2.27% in the second.'
  },
  {
    labels: ['Original pool', 'Two queues per stream'],
    rates: [[35.55, 36.96, 3.98], [14.17, 14.60, 3.02]],
    note: 'With cooling between runs, the same two programs averaged 3.12 to 3.24 GHz during generation. The four-stream queue finished in 67.67 seconds with two read queues per stream.'
  }
];
const byId = id => document.getElementById(id);
const buttons = document.querySelectorAll('[data-pair]');
let current = 0;

function compare() {
  const selection = comparisons[current];
  const clock = Number(byId('metric').value);
  const rates = selection.rates[clock];
  buttons.forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.pair) === current));
  ['A', 'B'].forEach((letter, i) => {
    byId(letter.toLowerCase()).textContent = selection.labels[i];
    byId('rate' + letter).textContent = rates[i].toFixed(2) + ' t/s';
    byId('bar' + letter).style.width = 100 * rates[i] / (clock ? 16 : 40) + '%';
  });
  byId('effect').textContent = '+' + rates[2].toFixed(2) + '%';
  byId('context').textContent = selection.note;
}
buttons.forEach(button => button.addEventListener('click', () => {
  current = Number(button.dataset.pair);
  compare();
}));
byId('metric').addEventListener('change', compare);

// The public data file contains one CSV record per line, including quoted commas.
function readRecord(line) {
  const fields = [];
  let quoted = false;
  let value = '';
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') {
      if (quoted && line[i+1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (line[i] === ',' && !quoted) {
      fields.push(value);
      value = '';
    } else value += line[i];
  }
  fields.push(value);
  if (quoted || fields.length !== 6) throw new Error('Invalid experiment row');
  return fields;
}
function node(tag, label) {
  const element = document.createElement(tag);
  element.textContent = label;
  return element;
}
function showLog(rows) {
  const family = byId('family');
  const decision = byId('decision');
  const search = byId('search');
  const more = byId('more');
  for (const [select, column] of [[family, 0], [decision, 2]]) {
    for (const label of new Set(rows.map(row => row[column]))) select.add(new Option(label, label));
  }
  let limit = 6;
  function paint() {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    const matches = rows.filter(row =>
      (!family.value || family.value === row[0]) &&
      (!decision.value || decision.value === row[2]) &&
      words.every(word => row.join(' ').toLowerCase().includes(word)));
    const visible = matches.slice(0, limit);
    const cards = visible.map(([group, title, outcome, generation, overall, detail]) => {
      const card = document.createElement('article');
      const stats = document.createElement('div');
      stats.className = 'stats';
      if (generation !== '—') stats.append(node('span', 'Generation  ' + generation));
      if (overall !== '—') stats.append(node('span', 'With prompts  ' + overall));
      card.append(node('small', group + '   /   ' + outcome), node('h3', title), node('p', detail));
      if (stats.childNodes.length) card.append(stats);
      return card;
    });
    byId('entries').replaceChildren(...cards);
    byId('count').textContent = matches.length
      ? 'Showing ' + visible.length + ' of ' + matches.length + ' entries · tokens/s unless marked'
      : 'No matches. Reset to see all entries.';
    more.hidden = limit >= matches.length;
  }
  function filter() { limit = 6; paint(); }
  for (const item of [family, decision, search]) item.addEventListener('input', filter);
  byId('reset').addEventListener('click', () => { family.value = decision.value = search.value = ''; filter(); });
  more.addEventListener('click', () => { limit += 10; paint(); });
  paint();
  document.querySelector('.filters').hidden = false;
}
fetch('data/experiments.csv')
  .then(response => { if (!response.ok) throw new Error('Experiment log unavailable'); return response.text(); })
  .then(csv => showLog(csv.trim().split(/\r?\n/).slice(1).map(readRecord)))
  .catch(() => { /* Keep the direct CSV link visible when offline. */ });
