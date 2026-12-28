(() => {
  const css = String.raw`/* desktop-css */`;
  document.addEventListener(
    'DOMContentLoaded',
    () => {
      const win = window.__TAURI__.window.getCurrentWindow();
      const style = document.createElement('style');
      style.textContent = css;
      document.head.append(style);
      const bar = document.querySelector('.editions');
      const grip = document.createElement('div');
      grip.className = 'grip';
      grip.title = 'Drag to move';
      bar.prepend(grip);
      const help = document.querySelector('#guide summary');
      help.title = 'CAS Guide';
      help.setAttribute('aria-label', 'CAS Guide');
      help.textContent = '?';
      function control(id, name, action) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'control ' + id;
        button.title = name;
        button.setAttribute('aria-label', name);
        button.addEventListener('click', () => {
          button.blur();
          action();
        });
        bar.append(button);
      }
      control('minimize', 'Minimize', () => win.minimize());
      control('close', 'Close', () => win.close());
      bar.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || event.target.closest('button, details, .picker')) return;
        event.preventDefault();
        win.startDragging();
      });
      document.addEventListener('contextmenu', (event) => event.preventDefault());
      document.addEventListener('keydown', (event) => {
        if (
          event.key === 'F5' ||
          (event.ctrlKey && ['r', '+', '=', '-', '0'].includes(event.key.toLowerCase()))
        )
          event.preventDefault();
      });
      window.addEventListener('load', () => win.show(), { once: true });
    },
    { once: true },
  );
})();
