// Worker clássico, local e sem persistência. Um pedido activo e uma página de cada vez.
'use strict';
importScripts('math_core.js', 'irps.js', 'annual.js', 'optimiser.js');
let active = null, saved = null;

function advance() {
  const job = active;
  try {
    const step = job.iterator.next(job.cancel);
    if (step.done) {
      saved = { id: job.id, result: step.value };
      active = null;
      postMessage({ id: job.id, type: 'done', metadata: step.value.metadata,
        elapsed: performance.now() - job.start });
    } else {
      postMessage({ id: job.id, type: 'progress', progress: step.value });
      setTimeout(advance, 0);
    }
  } catch (error) {
    active = null;
    postMessage({ id: job.id, type: 'error', message: error.message });
  }
}

self.onmessage = ({ data }) => {
  const { id, type } = data || {};
  try {
    if (!Number.isSafeInteger(id)) throw new Error('Identificador inválido.');
    if (type === 'start' && !active) {
      saved = null;
      active = { id, start: performance.now(), iterator: optimiser2027.search(data.request), cancel: false };
      advance();
    } else if (type === 'cancel' && active?.id === id) {
      active.cancel = true;
    } else if (type === 'page' && saved?.id === id) {
      const { group = 'frontier', offset = 0, size = 50 } = data;
      if (!['rows', 'best', 'frontier'].includes(group) || !Number.isSafeInteger(offset) || offset < 0 ||
          !Number.isInteger(size) || size < 1 || size > 200) throw new Error('Página inválida.');
      const list = saved.result[group];
      postMessage({ id, type, group, offset, total: list.length,
        rows: list.slice(offset, offset + size).map(saved.result.report) });
    } else if (type === 'clear' && saved?.id === id) {
      saved = null;
      postMessage({ id, type: 'cleared' });
    } else throw new Error('Pedido incompatível com o estado do Worker.');
  } catch (error) {
    postMessage({ id, type: 'error', message: error.message });
  }
};
