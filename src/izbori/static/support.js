// Without scripts all three payment images and the manual order remain visible.
(() => {
  const options = document.querySelector('.give-options');
  const buttons = [...options.querySelectorAll('button')];
  function pick(id) {
    const chosen = buttons.find(b => b.getAttribute('aria-controls') === id) || buttons[0];
    for (const b of buttons) {
      b.setAttribute('aria-pressed', String(b === chosen));
      document.getElementById(b.getAttribute('aria-controls')).hidden = b !== chosen;
    }
  }
  function fromLink() {
    pick(location.hash.slice(1));
    if (/^#din-\d+$/.test(location.hash)) document.getElementById('ips').scrollIntoView();
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const id = button.getAttribute('aria-controls');
      pick(id);
      history.replaceState(history.state, '', '#' + id);
    });
  }
  options.hidden = false;
  fromLink();
  window.addEventListener('hashchange', fromLink);

  if (navigator.clipboard?.writeText) {
    const copy = document.querySelector('.give-copy');
    const result = document.querySelector('#nalog [role=status]');
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(document.querySelector('.acct').textContent.trim());
        result.textContent = result.dataset.ok;
        document.dispatchEvent(new Event('accountcopied'));
      } catch {
        result.textContent = result.dataset.fail;
      }
    });
  }
})();
