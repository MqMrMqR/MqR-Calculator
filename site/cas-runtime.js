'use strict';
// This worker has a private in-memory file table. No network or server is
// required, including for file:// launches on computers without Python.
function casWorker() {
  const files = new Map();
  async function unpack(entry) {
    const binary = atob(entry[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
    if (!entry[0]) return bytes;
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function boot({ assets, source }) {
    for (const [name, data] of Object.entries(assets)) files.set(name, await unpack(data));
    const loadLocal = (name) => {
      const url = URL.createObjectURL(new Blob([files.get(name)], { type: 'application/javascript' }));
      try {
        importScripts(url);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    self.fetch = async (request) => {
      const name = String(request.url || request)
        .split('/')
        .pop();
      if (!files.has(name)) throw Error('Missing offline resource: ' + name);
      const mime = name.endsWith('.wasm')
        ? 'application/wasm'
        : name.endsWith('.json')
          ? 'application/json'
          : 'application/octet-stream';
      return new Response(files.get(name), { headers: { 'Content-Type': mime } });
    };
    loadLocal('pyodide.js');
    loadLocal('pyodide.asm.js');
    const py = await self.loadPyodide({ indexURL: 'https://mqr.invalid/runtime/' });
    await py.loadPackage(['mpmath', 'sympy']);
    files.clear();
    py.runPython(source);
    const calculate = py.globals.get('run_cas');
    self.onmessage = ({ data }) => {
      try {
        self.postMessage({ value: JSON.parse(calculate(JSON.stringify(data))) });
      } catch (err) {
        self.postMessage({ error: 'Math ERROR', detail: String(err) });
      }
    };
    self.postMessage({ ready: true });
  }
  self.onmessage = ({ data }) =>
    boot(data).catch((err) => self.postMessage({ error: 'CAS load ERROR', detail: String(err) }));
}
const symbolicEngine = (() => {
  let loading, worker, starting, active, bootTimer;
  function load() {
    if (!loading)
      loading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'vendor/cas-data.js';
        script.onload = () => resolve(window.mqrAssets);
        script.onerror = () => {
          loading = null;
          reject(Error('CAS load ERROR'));
        };
        document.head.append(script);
      });
    return loading;
  }
  function stop(message = 'Canceled') {
    clearTimeout(bootTimer);
    worker?.terminate();
    worker = starting = null;
    if (active) {
      clearTimeout(active.timer);
      active.reject(Error(message));
      active = null;
    }
  }
  function prepare() {
    if (starting) return starting;
    starting = load().then(
      (assets) =>
        new Promise((resolve, reject) => {
          const url = URL.createObjectURL(
            new Blob(['(' + casWorker.toString() + ')()'], { type: 'application/javascript' }),
          );
          const current = (worker = new Worker(url));
          URL.revokeObjectURL(url);
          bootTimer = setTimeout(() => {
            if (current !== worker) return;
            reject(Error('CAS load ERROR'));
            stop('CAS load ERROR');
          }, 45000);
          current.onerror = (err) => {
            if (current === worker) {
              console.error(err.message);
              reject(Error('CAS load ERROR'));
              stop('CAS load ERROR');
            }
          };
          current.onmessage = ({ data }) => {
            if (current !== worker) return;
            if (data.ready) {
              clearTimeout(bootTimer);
              resolve();
              return;
            }
            if (data.detail) console.warn(data.detail);
            if (!active) {
              reject(Error(data.error));
              stop(data.error);
              return;
            }
            const task = active;
            active = null;
            clearTimeout(task.timer);
            if (data.error) task.reject(Error(data.error));
            else task.resolve(data.value);
          };
          current.postMessage({ assets, source: casKernel });
        }),
    );
    starting.catch(() => {
      starting = null;
    });
    return starting;
  }
  async function run(request) {
    await prepare();
    if (active) throw Error('Busy');
    return new Promise((resolve, reject) => {
      active = { resolve, reject, timer: setTimeout(() => stop('Time Out'), 16000) };
      worker.postMessage(request);
    });
  }
  return {
    prepare,
    run,
    cancel() {
      if (active) stop();
    },
  };
})();
