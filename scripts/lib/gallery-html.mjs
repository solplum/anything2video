export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

export function worldFilter(worlds) {
  const buttons = [{id: 'all', name: '全部'}, ...worlds].map(({id, name}) =>
    `<button type="button" data-world-filter="${escapeHtml(id)}" aria-pressed="${id === 'all'}">${escapeHtml(name)}</button>`
  );
  return `<nav class="filters" aria-label="视觉世界">${buttons.join('')}</nav>`;
}

export const filterScript = `<script>
  const filters = document.querySelector('.filters');
  const buttons = filters.querySelectorAll('[data-world-filter]');
  const cards = document.querySelectorAll('.card[data-world]');
  const empty = document.querySelector('#empty');
  filters.addEventListener('click', (event) => {
    const selected = event.target.closest('button[data-world-filter]');
    if (!selected) return;
    const {worldFilter} = selected.dataset;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button === selected));
    let visible = 0;
    for (const card of cards) {
      card.hidden = worldFilter !== 'all' && card.dataset.world !== worldFilter;
      if (card.hidden) card.querySelector('video')?.pause();
      else visible++;
    }
    empty.hidden = visible > 0;
  });
</script>`;

export const galleryCss = `
    body { margin: 0 auto; max-width: 1520px; padding: clamp(16px, 4vw, 40px); font-family: -apple-system, BlinkMacSystemFont, "Noto Sans SC", sans-serif; background: #0d1017; color: #eef2f7; }
    h1 { margin: 0 0 8px; font-size: clamp(24px, 3vw, 36px); }
    .sub { color: #a9b4c8; margin: 0 0 22px; font-size: 14px; }
    .filters, .badges, .links { display: flex; flex-wrap: wrap; gap: 8px; }
    .filters { margin: 22px 0; }
    .filters button { cursor: pointer; font: inherit; font-size: 13px; border: 1px solid #38465e; border-radius: 999px; padding: 7px 12px; background: #141a26; color: #eef2f7; }
    .filters button[aria-pressed="true"] { background: #5ce6cf; border-color: #5ce6cf; color: #0d1017; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: 18px; }
    .card { background: #141a26; border: 1px solid #263044; border-radius: 12px; padding: 14px; min-width: 0; }
    .head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; margin: 10px 0 6px; }
    .head h2 { font-size: 17px; margin: 0; }
    .badge { font-size: 12px; padding: 3px 7px; border-radius: 6px; background: #263044; color: #dbe7f9; }
    code, a { color: #5ce6cf; }
    code, .links { font-size: 13px; }
    :focus-visible { outline: 2px solid #fbbf24; outline-offset: 3px; }
`;
