(function () {
  const cfg = window.APP_CONFIG;
  const $ = (id) => document.getElementById(id);
  let summary = [];
  let sortBy = 'year';

  function render() {
    const rows = summary.slice().sort((a, b) =>
      sortBy === 'count' ? b.count - a.count || Number(a.year) - Number(b.year) : Number(a.year) - Number(b.year));
    const max = Math.max(...rows.map((r) => r.count));
    const body = $('summaryBody');
    body.replaceChildren();

    rows.forEach((r) => {
      const tr = document.createElement('tr');
      const year = document.createElement('td');
      year.textContent = r.year;
      const barCell = document.createElement('td');
      barCell.className = 'bar-col';
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.width = `${Math.max(4, (r.count / max) * 100)}%`;
      barCell.appendChild(bar);
      const count = document.createElement('td');
      count.className = 'num';
      count.textContent = r.count;
      tr.append(year, barCell, count);
      body.appendChild(tr);
    });
  }

  async function load() {
    if (!cfg.APPS_SCRIPT_URL) {
      $('status').textContent = 'Summary unavailable.';
      return;
    }
    try {
      const res = await fetch(`${cfg.APPS_SCRIPT_URL}?action=attendees`);
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      summary = data.summary || [];

      $('totalCount').textContent = data.total;
      $('footTotal').textContent = data.total;
      $('batchCount').textContent = summary.length;
      if (summary.length) {
        const top = summary.reduce((a, b) => (b.count > a.count ? b : a));
        $('topBatch').textContent = top.year;
      }
      $('stats').hidden = false;

      if (!summary.length) {
        $('status').textContent = 'No registrations yet. Be the first!';
        return;
      }
      $('status').hidden = true;
      $('toolbar').hidden = false;
      $('summaryTable').hidden = false;
      render();
    } catch (err) {
      $('status').textContent = 'Could not load the summary. Please refresh the page.';
    }
  }

  document.querySelectorAll('[data-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sortBy = btn.dataset.sort;
      document.querySelectorAll('[data-sort]').forEach((b) => b.classList.toggle('active', b === btn));
      render();
    });
  });

  load();
})();
