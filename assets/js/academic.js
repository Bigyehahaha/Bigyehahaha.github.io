(() => {
  const root = document.documentElement;
  const title = document.title;
  const language = document.querySelector('#language-switch');
  const menu = document.querySelector('.menu-button');
  const nav = document.querySelector('#navigation');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const figureImages = document.querySelectorAll('[data-alt-zh]');
  const isChinese = () => root.lang === 'zh-Hans';
  const bilingual = (en, zh) => isChinese() ? zh : en;

  root.classList.add('js');
  figureImages.forEach(img => { img.dataset.altEn = img.alt; });

  function updateLanguage() {
    const zh = new URLSearchParams(location.search).get('lang') === 'zh';
    root.lang = zh ? 'zh-Hans' : 'en';
    nav.setAttribute('aria-label', bilingual('Main', '主页导航'));
    document.title = bilingual(title, 'Ye Zhang | 医学图像分析与计算机视觉');
    figureImages.forEach(img => { img.alt = zh ? img.dataset.altZh : img.dataset.altEn; });
    updateNavigation();
  }
  language.addEventListener('click', () => {
    const url = new URL(location.href);
    if (isChinese()) url.searchParams.delete('lang');
    else url.searchParams.set('lang', 'zh');
    history.replaceState(null, '', url);
    updateLanguage();
  });
  window.addEventListener('popstate', updateLanguage);

  function toggleMenu(show) {
    menu.setAttribute('aria-expanded', String(show));
    nav.classList.toggle('open', show);
  }
  menu.addEventListener('click', () => {
    const show = !nav.classList.contains('open');
    toggleMenu(show);
    if (show) (nav.querySelector('[aria-current]') || links[0]).focus();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) toggleMenu(false);
  });

  function updateNavigation() {
    const threshold = document.querySelector('.mast').offsetHeight + 42;
    let current = 0;
    const bottom = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    if (bottom && window.scrollY > 0) {
      // On wide screens several CV anchors share the bottom viewport.
      const selected = links.findIndex(link => link.hash === location.hash);
      current = selected >= 0 && sections[selected].getBoundingClientRect().top >= threshold - 50
        ? selected : links.length - 1;
    } else {
      sections.forEach((section, i) => {
        if (section && section.getBoundingClientRect().top <= threshold) current = i;
      });
    }
    if (links[current].hasAttribute('aria-current')) return;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  ['scroll', 'resize', 'hashchange', 'load'].forEach(event => {
    window.addEventListener(event, updateNavigation, {passive: true});
  });
  updateLanguage();

  for (const opener of document.querySelectorAll('[data-dialog]')) {
    const dialog = document.getElementById(opener.dataset.dialog);
    const zoom = dialog.querySelector('.magnify');
    if (zoom) {
      const region = dialog.querySelector('.ha-scroll-region');
      const cue = dialog.querySelector('.ha-scroll-cue');
      const magnify = enabled => {
        zoom.setAttribute('aria-pressed', String(enabled));
        dialog.classList.toggle('zoomed', enabled);
        region.tabIndex = enabled ? 0 : -1;
        if (enabled) region.setAttribute('aria-describedby', cue.id);
        else region.removeAttribute('aria-describedby');
        region.scrollTo(0, 0);
      };
      zoom.addEventListener('click', () => magnify(!dialog.classList.contains('zoomed')));
      opener.addEventListener('click', () => magnify(window.innerWidth < 600));
    }
    opener.addEventListener('click', () => dialog.showModal());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
  }

  for (const dialog of document.querySelectorAll('.cite-dialog')) {
    const pre = dialog.querySelector('pre');
    const status = dialog.querySelector('.copy-status');
    const citation = pre.textContent.trim() + '\n';
    dialog.querySelector('[download]').href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(citation);
    dialog.addEventListener('close', () => { status.textContent = ''; });
    dialog.querySelector('.copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(citation);
        status.textContent = bilingual('Citation copied.', '已复制引用。');
      } catch {
        // An offline file may lack clipboard permission. Keep the text selectable.
        const range = document.createRange();
        range.selectNodeContents(pre);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = bilingual('Text selected. Press ⌘C or Ctrl+C to copy.', '已选中文字。请按 ⌘C 或 Ctrl+C 复制。');
      }
    });
  }
})();
