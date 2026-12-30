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
    if (type === 'ping') {
      postMessage({ id, type: 'ready' });
    } else if (type === 'start' && !active) {
      saved = null;
      active = { id, start: performance.now(), iterator: optimiser2027.search(data.request), cancel: false };
      advance();
    } else if (type === 'cancel') {
      if (active?.id === id) active.cancel = true;
    } else if (type === 'page' && saved?.id === id) {
      const { group = 'frontier', offset = 0, size = 50 } = data;
      if (!['rows', 'best', 'frontier'].includes(group) || !Number.isSafeInteger(offset) || offset < 0 ||
          !Number.isInteger(size) || size < 1 || size > 200) throw new Error('Página inválida.');
      let list = saved.result[group];
      const { order, peers, token } = data;
      if (peers) {
        const dimensions = saved.result.metadata.dimensions;
        list = list.filter(row => dimensions.every(key => row[key] === peers[key]));
      }
      if (order) {
        if (!['net_month', 'net_year', 'cost_month', 'cost_year', 'b', 'o', 'min_ordinary'].includes(order))
          throw new Error('Ordenação inválida.');
        const sign = order.startsWith('cost') ? 1 : -1;
        list = [...list].sort((a, b) => sign * (a[order] - b[order]));
      }
      postMessage({ id, type, group, offset, token, total: list.length,
        rows: list.slice(offset, offset + size).map(saved.result.report) });
    } else if (type === 'clear') {
      if (saved?.id === id) {
        saved = null;
        postMessage({ id, type: 'cleared' });
      }
    } else throw new Error('Pedido incompatível com o estado do Worker.');
  } catch (error) {
    postMessage({ id, type: 'error', message: error.message });
  }
};
