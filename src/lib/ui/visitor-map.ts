const palettes = {
  light: {
    cl: 'f6f6fa',
    co: 'e3e5ed',
    cmo: '78849b',
    cmn: '4c6a92',
    ct: '303234'
  },
  dark: {
    cl: '465263',
    co: '202325',
    cmo: 'a4bad4',
    cmn: 'f3d4a4',
    ct: 'e2e1dd'
  }
};
const palette = () =>
  palettes[
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  ];

class AtlasVisitorMap extends HTMLElement {
  private observer?: MutationObserver;

  connectedCallback() {
    const initial = palette();
    const script = document.createElement('script');
    const params = new URLSearchParams({
      cl: initial.cl,
      w: 'a',
      t: 'n',
      d: 'SzcqKBhYOxcswX8VUvRDsvom-yprDjopW-HDcS5Msx8',
      co: initial.co,
      cmo: initial.cmo,
      cmn: initial.cmn,
      ct: initial.ct
    });
    // The browser executes this dynamic script. Skip a second run during an Astro swap.
    script.dataset.astroExec = '';
    script.id = 'mapmyvisitors';
    script.src = 'https://mapmyvisitors.com/map.js?' + params;

    // Recolor the existing map without registering a new visit on theme changes.
    const updateMap = () => {
      const colors = palette();
      this.querySelectorAll('a').forEach((link) => {
        link.tabIndex = -1;
      });
      const map = this.querySelector<HTMLElement>('.mapmyvisitors-map');
      if (!map) return;
      const background = map.style.backgroundImage.replace(
        /-co_[0-9a-f]+-cl_[0-9a-f]+/i,
        `-co_${colors.co}-cl_${colors.cl}`
      );
      if (map.style.backgroundImage !== background)
        map.style.backgroundImage = background;
      const container = map.closest<HTMLElement>(
        '.mapmyvisitors-map-container'
      );
      if (container) container.style.backgroundColor = '#' + colors.co;
      this.querySelectorAll<HTMLElement>(
        '.mapmyvisitors-visitors, .mapmyvisitors-date'
      ).forEach((label) => {
        label.style.color = '#' + colors.ct;
      });
      map
        .querySelectorAll<SVGElement>('.jvectormap-marker[fill]')
        .forEach((marker) => {
          const fill = marker.getAttribute('fill')?.toLowerCase();
          if (fill === '#' + initial.cmo) marker.style.fill = '#' + colors.cmo;
          if (fill === '#' + initial.cmn) marker.style.fill = '#' + colors.cmn;
        });
    };
    this.observer = new MutationObserver(updateMap);
    this.observer.observe(this, { childList: true, subtree: true });
    this.observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
    this.replaceChildren(script);
  }
  disconnectedCallback() {
    this.observer?.disconnect();
  }
}

if (!customElements.get('atlas-visitor-map')) {
  customElements.define('atlas-visitor-map', AtlasVisitorMap);
}
