const catalogForCurrentRoute = () =>
  document.querySelector('[data-publication-catalog]');

const recordsFor = (catalog) =>
  catalog ? [...catalog.querySelectorAll('[data-publication-record]')] : [];

const groupsFor = (catalog) =>
  catalog ? [...catalog.querySelectorAll('[data-publication-category]')] : [];

const updateDetailReturnLinks = () => {
  const catalog = catalogForCurrentRoute();
  if (!catalog) return;
  const returnQuery = window.location.search.slice(1);
  const detailLinks = [
    ...catalog.querySelectorAll('a[data-publication-title]')
  ].filter((link) => {
    const url = new URL(link.href, window.location.origin);
    return (
      url.origin === window.location.origin &&
      /^\/publications\/[^/]+\/$/.test(url.pathname)
    );
  });
  for (const link of detailLinks) {
    const pathname =
      link.dataset.publicationDetailPath ??
      new URL(link.href, window.location.origin).pathname;
    link.dataset.publicationDetailPath = pathname;
    const destination = new URL(pathname, window.location.origin);
    if (returnQuery) destination.searchParams.set('return', returnQuery);
    link.setAttribute('href', `${destination.pathname}${destination.search}`);
  }
};

const applyExplorerState = (event) => {
  const detail = event.detail;
  const catalog = catalogForCurrentRoute();
  if (!detail || !catalog) return;
  const noResults = catalog.querySelector('[data-publication-no-results]');
  const position = new Map(detail.ids.map((id, index) => [id, index]));
  const order = (record) =>
    position.get(record.dataset.publicationId) ?? position.size;
  for (const group of groupsFor(catalog)) {
    const list = group.querySelector('[data-publication-category-records]');
    const records = recordsFor(group).sort((a, b) => order(a) - order(b));
    let count = 0;
    for (const [index, record] of records.entries()) {
      record.hidden = !position.has(record.dataset.publicationId);
      if (!record.hidden) count++;
      if (list.children[index] !== record)
        list.insertBefore(record, list.children[index]);
    }
    group.hidden = count === 0;
    const label = group.querySelector('[data-publication-group-count]');
    if (label) label.textContent = count + (count === 1 ? ' paper' : ' papers');
  }
  if (detail.ids.length === 0) noResults?.removeAttribute('hidden');
  else noResults?.setAttribute('hidden', '');
  updateDetailReturnLinks();
};

const selectHashtag = (event) => {
  const target = event.target.closest('[data-publication-hashtag]');
  if (!target) return;
  window.dispatchEvent(
    new CustomEvent('publicationexplorerhashtag', {
      detail: { hashtag: target.dataset.publicationHashtag }
    })
  );
};

if (!document.documentElement.dataset.publicationCatalogLifecycle) {
  document.documentElement.dataset.publicationCatalogLifecycle = 'bound';
  window.addEventListener('publicationexplorerstatechange', applyExplorerState);
  document.addEventListener('click', selectHashtag);
  document.addEventListener('astro:after-swap', updateDetailReturnLinks);
}

updateDetailReturnLinks();
