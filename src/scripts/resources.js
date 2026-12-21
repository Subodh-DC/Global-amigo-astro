// Accessible progressive enhancement: all cards and links work without JavaScript.
document.querySelectorAll('[data-resource-list]').forEach(root => {
  const filters = [...root.querySelectorAll('[data-category-filter]')];
  const cards = [...root.querySelectorAll('[data-resource-card]')];
  const search = root.querySelector('[data-resource-search]');
  const count = root.querySelector('[data-resource-count]');
  const empty = root.querySelector('[data-resource-empty]');
  let category = 'All';
  function update() {
    const query = (search?.value || '').trim().toLowerCase();
    let visible = 0;
    cards.forEach(card => {
      const matches = (category === 'All' || card.dataset.category === category) &&
        (!query || (card.dataset.search || card.textContent).toLowerCase().includes(query));
      card.hidden = !matches;
      if (matches) visible++;
    });
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.categoryFilter === category)));
    if (count) count.textContent = `${visible} ${visible === 1 ? 'brochure' : 'brochures'} available`;
    if (empty) empty.hidden = visible !== 0;
  }
  filters.forEach(button => button.addEventListener('click', () => { category = button.dataset.categoryFilter; update(); }));
  search?.addEventListener('input', update);
});
const dialog = document.querySelector('#gallery-lightbox');
if (dialog && typeof dialog.showModal === 'function') {
  let previous;
  document.querySelectorAll('[data-lightbox]').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    previous = link;
    const image = dialog.querySelector('[data-lightbox-image]');
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    dialog.querySelector('#gallery-dialog-title').textContent = link.dataset.title;
    dialog.querySelector('[data-lightbox-caption]').textContent = link.dataset.caption;
    dialog.showModal();
  }));
  dialog.querySelector('[data-close-lightbox]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => previous?.focus());
}
