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
      document.querySelector('#guide summary').title = 'Calculator guide';
      const tips = document.createElement('section');
      tips.innerHTML =
        '<h2>Window controls</h2><p>Drag the dotted grip to move the calculator. Use the up arrow to keep it above other windows.</p><p>Drag the bottom edge or use Ctrl + and Ctrl − to resize. Press Ctrl 0 to reset the size.</p>';
      document.querySelector('#guide .notes').prepend(tips);

      function control(id, name, path, action) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'control ' + id;
        button.title = name;
        button.setAttribute('aria-label', name);
        button.innerHTML =
          '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
          path +
          '"/></svg>';
        button.addEventListener('click', () => {
          button.blur();
          action();
        });
        bar.append(button);
        return button;
      }

      // At most one native operation in flight. Collapse pointer moves to the latest target.
      const initialWidth = innerWidth;
      let target = initialWidth,
        pending,
        resizing = false;
      async function resize(width, keepRight = true) {
        target = Math.round(width);
        pending = { width: target, keepRight };
        if (resizing) return;
        resizing = true;
        try {
          while (pending) {
            const request = pending;
            pending = null;
            const actual = await window.__TAURI__.core.invoke('resize_calculator', request);
            if (!pending) {
              target = actual;
              try {
                localStorage.setItem('desktop-width', String(actual));
              } catch {}
            }
          }
        } catch (error) {
          target = innerWidth;
          console.error(error);
        } finally {
          resizing = false;
        }
      }
      const zoom = (direction) => resize(target + direction * 24);
      const lens = 'M16.5 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15 15l5.5 5.5M7 10h6';
      control('smaller', 'Zoom out (Ctrl −)', lens, () => zoom(-1));
      control('larger', 'Zoom in (Ctrl +)', lens + 'M10 7v6', () => zoom(1));
      const pin = control('pin', 'Always on top', 'M5 4h14M5 14l7-7 7 7M12 7v14', async () => {
        if (pin.disabled) return;
        const next = pin.getAttribute('aria-pressed') !== 'true';
        pin.disabled = true;
        try {
          await win.setAlwaysOnTop(next);
          pin.setAttribute('aria-pressed', String(next));
          pin.title = next ? 'Stop keeping on top' : 'Always on top';
        } finally {
          pin.disabled = false;
        }
      });
      pin.setAttribute('aria-pressed', 'false');
      control('minimize', 'Minimize', 'M4 12h16', () => win.minimize());
      control('close', 'Close', 'M5 5l14 14M19 5 5 19', () => win.close());
      bar.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || event.target.closest('button, details, .picker')) return;
        event.preventDefault();
        win.startDragging();
      });

      const edge = document.createElement('div');
      edge.className = 'resize-edge';
      edge.title = 'Drag to resize · Double-click to reset';
      document.querySelector('#face').append(edge);
      let origin;
      edge.onpointerdown = (e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        edge.setPointerCapture(e.pointerId);
        origin = { y: e.screenY, width: innerWidth };
      };
      edge.onpointermove = (e) => {
        if (edge.hasPointerCapture(e.pointerId))
          resize(origin.width + (e.screenY - origin.y) * __ASPECT__, false);
      };
      edge.ondblclick = () => resize(initialWidth);
      document.addEventListener('contextmenu', (event) => event.preventDefault());
      document.addEventListener('keydown', (event) => {
        if (event.key === 'F5') event.preventDefault();
        if (!event.ctrlKey || event.altKey || event.metaKey) return;
        const key = event.key.toLowerCase();
        if (!['r', '+', '=', '-', '0'].includes(key)) return;
        event.preventDefault();
        if (key === '0') resize(initialWidth);
        else if (key !== 'r') zoom(key === '-' ? -1 : 1);
      });
      document.addEventListener(
        'wheel',
        (e) => {
          if (!e.ctrlKey || !e.deltaY) return;
          e.preventDefault();
          zoom(-Math.sign(e.deltaY));
        },
        { passive: false },
      );
      window.addEventListener(
        'load',
        async () => {
          let saved;
          try {
            saved = Number(localStorage.getItem('desktop-width'));
          } catch {}
          if (saved > 0 && Number.isFinite(saved)) await resize(saved);
          await win.show();
        },
        { once: true },
      );
    },
    { once: true },
  );
})();
