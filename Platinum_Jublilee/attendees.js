(function () {
  const cfg = window.APP_CONFIG;
  const $ = (id) => document.getElementById(id);
  const statusEl = $('status');
  const container = $('batches');
  let batches = [];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function render(filter) {
    const q = (filter || '').trim().toLowerCase();
    container.replaceChildren();
    let shown = 0;

    batches.forEach((batch) => {
      const people = q
        ? batch.people.filter((p) =>
            [p.name, p.nickName, p.section, batch.year].join(' ').toLowerCase().includes(q))
        : batch.people;
      if (!people.length) return;
      shown += people.length;

      const details = el('details', 'batch');
      details.open = !!q || batches.length <= 3;
      const summary = el('summary');
      summary.append(el('span', 'batch-year', `Batch of ${batch.year}`), el('span', 'pill', String(people.length)));
      details.appendChild(summary);

      const list = el('ul', 'people');
      people.forEach((p) => {
        const li = el('li');
        li.appendChild(el('span', 'person-name', p.name));
        if (p.nickName) li.appendChild(el('span', 'nick', `“${p.nickName}”`));
        if (p.section) li.appendChild(el('span', 'section', `Sec ${p.section}`));
        list.appendChild(li);
      });
      details.appendChild(list);
      container.appendChild(details);
    });

    statusEl.hidden = shown > 0;
    if (!shown) statusEl.textContent = q ? 'No matches found.' : 'No registrations yet. Be the first!';
  }

  async function load() {
    if (!cfg.APPS_SCRIPT_URL) {
      statusEl.textContent = 'List unavailable.';
      return;
    }
    try {
      const res = await fetch(`${cfg.APPS_SCRIPT_URL}?action=attendees`);
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      batches = data.batches;
      $('totalCount').textContent = data.total;
      $('batchCount').textContent = (data.summary || data.batches).length;
      $('stats').hidden = false;
      render();
    } catch (err) {
      statusEl.textContent = 'Could not load the list. Please refresh the page.';
    }
  }

  $('search').addEventListener('input', (e) => render(e.target.value));
  load();
})();
