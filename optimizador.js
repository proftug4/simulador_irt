(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const rules = irps2027.profiles.R1;
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const names = 'Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro'.split(' ');
  const labels = { b: 'Vencimento base', a: 'Alimentação', t: 'Transporte', o: 'Outros complementos' };
  const targets = { net_month: 'Mês normal', min_ordinary: 'Mínimo ordinário', min_effective: 'Mínimo efectivo', net_year: 'Líquido anual' };
  const money = { ...labels, f: 'Férias', n: 'Natal', gross_month: 'Bruto normal', month_ss: 'INSS trabalhador · normal',
    month_emp: 'INSS patronal · normal', month_irps: 'IRPS normal', net_month: 'Líquido normal', cost_month: 'Custo normal',
    min_ordinary: 'Mínimo ordinário', min_effective: 'Mínimo efectivo', min_excluding_bonus: 'Mínimo sem gratificação',
    g: 'Bruto anual', bi: 'Base INSS anual', ss: 'INSS trabalhador · ano', emp: 'INSS patronal · ano',
    irps: 'IRPS retido · ano', net_year: 'Líquido anual', cost_year: 'Custo anual', ea: 'Alimentação excluída · ano', et: 'Transporte excluído · ano' };
  const decimal = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const count = value => BigInt(value).toLocaleString('pt-PT');
  const wholeKz = new Intl.NumberFormat('pt-PT');
  const centsPerKz = BigInt(mathCore.CENTS);
  function fmt(value) {
    const cents = BigInt(value);
    const magnitude = cents < 0n ? -cents : cents;
    const fraction = String(magnitude % centsPerKz).padStart(2, '0');
    return (cents < 0n ? '-' : '') + wholeKz.format(magnitude / centsPerKz) + ',' + fraction;
  }
  function roundedMeanCents(total, periods) {
    const sum = BigInt(total), divisor = BigInt(periods);
    const magnitude = sum < 0n ? -sum : sum;
    const rounded = magnitude / divisor + (magnitude % divisor * 2n >= divisor ? 1n : 0n);
    return sum < 0n ? -rounded : rounded;
  }
  const kz = value => fmt(value) + ' Kz';
  const pct = value => value === null ? 'n/a' : decimal.format(value.numerator / value.denominator) + '%';
  const bp = value => decimal.format(value * 100 / mathCore.RATE_SCALE) + '%';
  const show = (id, on) => { $(id).hidden = !on; };
  const text = (id, value) => { $(id).textContent = value; };
  const set = (id, value) => { $(id).value = String(value); };
  const val = id => $(id).value;
  const mode = () => $('setup').elements.mode.value;
  const existing = () => val('contract') === 'existing';
  const units = value => String(value / mathCore.CENTS);
  function el(tag, value, cls) {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    if (cls) node.className = cls;
    return node;
  }
  function field(parent, id, name, value, choices) {
    const label = el('label', name);
    const input = el(choices ? 'select' : 'input');
    input.id = id;
    if (choices) for (const [key, caption] of choices) input.add(new Option(caption, key));
    input.value = value;
    label.append(input);
    parent.append(label);
  }
  function pair(parent, key, value) {
    const line = el('div', undefined, 'line');
    line.append(el('span', key), el('strong', value));
    parent.append(line);
  }
  const sample = { b: 300000, a: 0, t: 0, o: 0 };
  for (const [key, label] of Object.entries(labels)) {
    field($('refFields'), 'ref' + key, label, sample[key]);
    field($('altFields'), 'alt' + key, label, sample[key]);
  }
  const floor = units(rules.generalMinimumPay);
  const limits = { b: [floor, '300000'], a: [0, units(rules.mealMonth)], t: [0, units(rules.transportMonth)] };
  for (const [key, [min, max]] of Object.entries(limits)) {
    const group = el('fieldset'), grid = el('div', undefined, 'axesGrid');
    group.append(el('legend', labels[key]), grid);
    $('axes').append(group);
    field(grid, key + 'Min', 'Mínimo', min);
    field(grid, key + 'Max', 'Máximo', max);
    field(grid, key + 'Step', 'Passo', units(optimiser2027.stepDefault));
    field(grid, key + 'Anchor', 'Âncora', min);
  }
  const choices = months.map(m => [m, names[m - 1]]);
  for (const [key, label] of [['meal', 'Alimentação'], ['transport', 'Transporte']]) {
    field($('dates'), key, label, 0, [[0, '12 meses'], ...choices.map(([m, name]) => [m, '11 · sem ' + name])]);
  }
  const defaultPercent = String(rules.defaultBonus * 100 / mathCore.RATE_SCALE);
  for (const [key, label, m] of [['F', 'Férias', 7], ['N', 'Natal', 11]]) {
    field($('dates'), key, label + ' (%)', defaultPercent);
    field($('dates'), key + 'Month', 'Pagamento · ' + label, m, choices);
    set('alt' + key, defaultPercent);
  }
  for (const [key, name] of Object.entries(targets)) field($('guarantees'), 'g' + key, name, '');
  const profileNames = { R1: 'R1 · provisório', R2_EMPIRICAL: 'R2 · observação empírica',
    ALT_NATAL_SS: 'INSS do Natal autónomo', ALT_EXCESS_ONLY: 'Apenas excesso ordinário',
    ALT_SEPARATE_ROUND: 'Arredondamento separado' };
  for (const key of Object.keys(irps2027.profiles)) $('profile').add(new Option(profileNames[key], key));
  for (const input of document.querySelectorAll('input:not([type])')) {
    input.inputMode ||= 'decimal';
    input.autocomplete = 'off';
  }
  set('minimum', floor);
  set('limit', optimiser2027.bounds.evaluations);
  $('fact').min = payroll2026.RULES.start;
  $('fact').max = payroll2026.RULES.end;
  text('floorHelp', 'Piso geral de ' + kz(rules.generalMinimumPay) + ' por mês sem gratificações. O mínimo do base é uma escolha distinta. A/T acima de ' +
    kz(rules.mealMonth) + ' / ' + kz(rules.transportMonth) + ' só na comparação isolada. O mínimo de base por defeito é prudencial.');
  text('validity', rules.version + ' · vigência de ' + rules.start + ' a ' + rules.end + '.');
  text('policy', rules.version + ' · ' + rules.notice + '.');
  const defaults = Array.from(document.querySelectorAll('input, select'), input => [input, input.value, input.checked]);
  function invalid(id, message) {
    const input = $(id);
    input.setAttribute('aria-invalid', 'true');
    const error = new Error(message);
    error.field = input;
    throw error;
  }
  function aggregateCents(value) {
    if (!/^[0-9]+(?:\.[0-9]{1,2})?$/.test(value)) throw new RangeError('Precisão inválida.');
    const [whole, decimalPart = ''] = value.split('.');
    const cents = BigInt(whole) * BigInt(mathCore.CENTS) + BigInt(decimalPart.padEnd(2, '0'));
    if (cents > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('Montante acima do limite técnico.');
    return Number(cents);
  }
  function number(id, aggregate = false) {
    const value = val(id).replace(',', '.');
    try { return aggregate ? aggregateCents(value) : mathCore.cents(value); }
    catch {
      const name = $(id).labels[0].firstChild.textContent;
      const group = $(id).closest('fieldset')?.querySelector('legend')?.textContent;
      invalid(id, (group ? group + ' · ' : '') + name + ' — indique um valor não negativo sem separadores de milhares, com até duas casas decimais e dentro do limite técnico.');
    }
  }
  function composition(prefix) {
    return Object.fromEntries(Object.keys(labels).map(key => [key, number(prefix + key)]));
  }
  function calendar(id) { return months.filter(m => m !== Number(val(id))); }
  function fixed(prefix = '') {
    return { meal_calendar: calendar('meal'), transport_calendar: calendar('transport'), status: val('status'),
      pf_bp: number(prefix + 'F'), pn_bp: number(prefix + 'N'),
      f_month: Number(val('FMonth')), n_month: Number(val('NMonth')) };
  }
  function buildRequest(reference) {
    const scenario = { ...fixed(), contract: val('contract'), o: number('other') };
    if (existing()) scenario.rights = { ...reference, min_f: number('minF'), min_n: number('minN'),
      min_gross_year: number('minGross', true), restructure_confirmed: $('restructure').checked };
    const domain = {};
    for (const key of Object.keys(limits)) {
      const min = number(key + 'Min'), max = number(key + 'Max'), step = number(key + 'Step');
      if (min > max) invalid(key + 'Max', labels[key] + ' — o máximo deve atingir o mínimo.');
      if (!step) invalid(key + 'Step', labels[key] + ' — indique um passo positivo.');
      domain[key] = { min, max, step, anchor: number(key + 'Anchor') };
    }
    const guarantees = {};
    for (const k of Object.keys(targets)) if (val('g' + k) !== '') guarantees[k] = number('g' + k, true);
    if (!/^[0-9]+$/.test(val('limit')) || !Number(val('limit')) || Number(val('limit')) > optimiser2027.bounds.evaluations)
      invalid('limit', 'Indique um número inteiro de avaliações entre 1 e ' + count(optimiser2027.bounds.evaluations) + '.');
    const q = { mode: mode(), scenario, domain, reference, minimum_pay: number('minimum'), targets: guarantees,
      limits: { evaluations: Number(val('limit')) }, confirmed: $('confirm').checked };
    if (existing()) {
      q.preserve = val('preserve');
      q.contract_schedule_confirmed = $('contractSchedule').checked;
    }
    if (q.mode === 'M1') q.fixed_gross = number('gross', true);
    if (q.mode === 'M2') {
      const k = val('metric');
      guarantees[k] = Math.max(number('target', true), guarantees[k] ?? 0);
      q.cost = val('cost');
    }
    if (q.mode === 'M3') q.budget_year = number('budget', true);
    if (val('fifth')) q.fifth = val('fifth');
    if ($('refine').checked) q.refine = { step: number('fine'), radius: number('radius') };
    return q;
  }

  function describe(year) {
    const paid = list => list.length === 12 ? '12 meses' : '11, sem ' + names[months.find(m => !list.includes(m)) - 1];
    return 'Alimentação ' + paid(year.meal_calendar) + ' · Transporte ' + paid(year.transport_calendar) +
      ' · Férias ' + bp(year.pf_bp) + ' em ' + names[year.f_month - 1] + ' · Natal ' + bp(year.pn_bp) +
      ' em ' + names[year.n_month - 1] + ' · ' + (year.status === 'retired' ? 'Reformado' : 'Normal');
  }
  let refYear, current, meta, activeId = 0, runningId = null, savedId = null, ready = false, pageToken = 0;
  let offset = 0, peers = null, selected = null, selectedReport = null;
  const worker = new Worker('optimiser-worker.js');
  const size = 6;
  function referenceView(year) {
    $('referenceSummary').replaceChildren();
    $('refDetail').replaceChildren();
    text('netRef', year ? kz(year.net_month) : '—');
    show('bar', year && year.normal.g > 0);
    if (!year) return;
    const normal = year.normal;
    $('legend').replaceChildren();
    for (const [id, k, name] of [['netBar', 'net', 'Líquido'], ['taxBar', 'irps', 'IRPS'], ['ssBar', 'ss', 'INSS']]) {
      $(id).style.width = (normal.g ? normal[k] * 100 / normal.g : 0) + '%';
      $('legend').append(el('span', name + ' ' + fmt(normal[k])));
    }
    pair($('referenceSummary'), 'Bruto normal', kz(normal.g));
    pair($('referenceSummary'), 'Líquido anual', kz(year.net));
    pair($('referenceSummary'), 'Custo anual', kz(year.cost));
    const data = optimiser2027.summary(year);
    $('refDetail').append(el('p', describe(year)));
    for (const [key, name] of Object.entries(money)) pair($('refDetail'), name, kz(data[key]));
    if (year.a > rules.mealMonth || year.t > rules.transportMonth)
      $('refDetail').append(el('p', 'Referência acima do limite mensal de exclusão. Tratamento condicionado.'));
  }
  function sync() {
    for (const m of ['M1', 'M2', 'M3']) show(m.toLowerCase(), mode() === m);
    show('existing', existing());
    show('preset', !existing());
    show('presetNote', !existing());
    show('refineFields', $('refine').checked);
    text('objective', { M1: 'Maximizar o líquido do mês normal para um bruto definido.',
      M2: 'Minimizar o custo patronal atingindo pelo menos o líquido indicado.',
      M3: 'Maximizar o líquido anual sem ultrapassar o orçamento.' }[mode()]);
  }
  function preflight(focus = false) {
    sync();
    $('setup').querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
    show('warning', false);
    show('error', false);
    text('estimate', 'Por calcular');
    text('coverage', '');
    refYear = null;
    try {
      const reference = composition('ref');
      const { o, ...parts } = reference;
      const options = fixed();
      for (const [key, rate] of [['F', options.pf_bp], ['N', options.pn_bp]]) {
        if (rate < rules.legalBonusMin || rate > rules.regularBonusMax)
          invalid(key, 'Indique entre ' + bp(rules.legalBonusMin) + ' e ' + bp(rules.regularBonusMax) +
            ' em Calendário e gratificações. Para excessos use a comparação isolada.');
      }
      if (existing() && !$('contractSchedule').checked)
        invalid('contractSchedule', 'Confirme as condições vigentes para pesquisar. Use a comparação isolada se forem diferentes ou desconhecidas.');
      refYear = annual2027.calculate(parts, { ...options, o });
      referenceView(refYear);
      const request = buildRequest(reference);
      const plan = optimiser2027.estimate(request);
      const beyond = BigInt(plan.estimate) > BigInt(plan.budget.evaluations);
      text('estimate', count(plan.estimate) + (mode() === 'M1' ? ' pares de alimentação e transporte' : ' posições iniciais'));
      text('coverage', (plan.complete ? 'Grelha ao cêntimo.' : 'Grelha aproximada com extremos.' +
        (request.refine ? ' Refinamento selectivo adicional.' : '')) + ' Até ' + count(plan.budget.evaluations) +
        ' avaliações, ' + count(plan.budget.visits) + ' visitas e ' + count(plan.budget.comparisons) +
        ' comparações. O limite pode interromper a pesquisa.');
      if (beyond) {
        show('warning', true);
        text('warning', 'A grelha excede o orçamento. A pesquisa pode parar antes de chegar a bases mais altas. Ajuste os limites, passos ou âncoras sem reduzir direitos.' +
          (mode() === 'M2' && !existing() ? ' Pode testar o exemplo focalizado de 250 000 Kz.' : ''));
      }
      return request;
    } catch (e) {
      if (!refYear) referenceView(null);
      text('error', e.message);
      show('error', true);
      if (focus) {
        const field = e.field || $('error');
        const details = field.closest('details');
        if (details) details.open = true;
        field.tabIndex = e.field ? 0 : -1;
        field.focus();
      }
      return null;
    }
  }

  function table(headers, body) {
    const box = el('div', undefined, 'tablebox'), grid = el('table');
    box.tabIndex = 0;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', headers[0] + ' · tabela em Kz com deslocamento horizontal');
    for (const [type, lines] of [['thead', [headers]], ['tbody', body]]) {
      const part = el(type);
      for (const values of lines) {
        const tr = el('tr');
        values.forEach((v, i) => {
          const cell = el(type === 'thead' || i === 0 ? 'th' : 'td', v);
          if (cell.tagName === 'TH') cell.scope = type === 'thead' ? 'col' : 'row';
          tr.append(cell);
        });
        part.append(tr);
      }
      grid.append(part);
    }
    box.append(grid);
    return box;
  }
  function details(parent, year, reference, deltas) {
    const row = optimiser2027.summary(year);
    const ref = optimiser2027.summary(reference);
    const changes = deltas || optimiser2027.deltas(row, ref);
    const cards = el('div', undefined, 'metrics');
    for (const k of ['net_month', 'net_year', 'cost_month', 'cost_year']) {
      const block = el('div', money[k]);
      block.append(el('strong', kz(row[k])), el('small', 'Ref. ' + fmt(ref[k]) + ' · Δ ' + fmt(changes[k].absolute)));
      cards.append(block);
    }
    parent.append(cards, el('p', describe(year)), el('p', 'Média mensal de líquido ' + kz(roundedMeanCents(year.net_year, year.month_rows.length)) +
      ' (arredondada ao cêntimo para apresentação, com meios cêntimos afastados de zero). O mínimo ordinário retira as gratificações de cada mês. O efectivo inclui os pagamentos agendados.'));
    parent.append(table(['Indicador · Kz', 'Referência', 'Selecção', 'Diferença', 'Variação'],
      Object.entries(money).map(([k, name]) => [name, fmt(ref[k]), fmt(row[k]), fmt(changes[k].absolute), pct(changes[k].percent)])));
    const monthly = el('details');
    monthly.append(el('summary', 'Ver os 12 meses'), table(['Mês', 'Bruto', 'INSS trabalhador', 'INSS patronal', 'IRPS', 'Líquido ordinário', 'Líquido efectivo', 'Custo'],
      year.month_rows.map((m, i) => [names[i], ...[m.g, m.ss, m.emp, m.irps, year.ordinary_month_net[i], m.net, m.cost].map(fmt)])));
    parent.append(monthly);
  }
  function select(report, button, focus) {
    selected = report.values;
    selectedReport = report;
    show('export', true);
    const { b, a, t } = selected;
    const year = annual2027.calculate({ b, a, t }, current.scenario);
    for (const item of $('list').children) item.setAttribute('aria-pressed', String(item === button));
    const panel = $('detail');
    panel.replaceChildren(el('h3', 'Composição seleccionada · ' + (report.pareto ? 'na fronteira' : 'dominada')));
    const rights = current.scenario.rights;
    if (rights) {
      panel.append(el('p', 'Base protegido ' + kz(rights.b) + (current.preserve === 'exact' ? ' (exacto)' : ' (piso)') +
        ' · Férias ≥ ' + kz(rights.min_f) + ' · Natal ≥ ' + kz(rights.min_n) + ' · Bruto anual ≥ ' + kz(rights.min_gross_year) +
        (rights.restructure_confirmed ? ' · Reestruturação confirmada apenas para simulação.' : ' · Rubricas originais protegidas.')));
    }
    for (const [key, value] of Object.entries(report.slack))
      pair(panel, 'Folga · ' + targets[key] + ' ≥ ' + kz(current.targets[key]), kz(value));
    if (report.remaining !== null) pair(panel, 'Saldo do orçamento', kz(report.remaining));
    details(panel, year, refYear, report.deltas);
    show('peers', !!peers || report.equal_vector_count > 1);
    text('peers', peers ? 'Retirar filtro de equivalência' : 'Ver ' + report.equal_vector_count + ' composições equivalentes');
    if (focus) panel.focus();
  }
  function page(start) {
    if (!meta || savedId === null) return;
    offset = start;
    show('peers', false);
    $('list').replaceChildren();
    $('detail').replaceChildren();
    selectedReport = null;
    show('export', false);
    $('prev').disabled = $('next').disabled = true;
    worker.postMessage({ type: 'page', id: savedId, group: peers ? 'frontier' : val('group'),
      order: val('order'), offset, size, peers, token: ++pageToken });
  }
  function renderPage(data) {
    if (data.token !== pageToken) return;
    const firstPage = selected === null;
    text('page', (offset + 1) + '–' + (offset + data.rows.length) + ' de ' + count(data.total));
    $('prev').disabled = offset === 0;
    $('next').disabled = offset + data.rows.length >= data.total;
    data.rows.forEach((report, i) => {
      const r = report.values;
      const button = el('button');
      button.append(el('strong', (offset + i + 1) + ' · ' + kz(r[meta.objective])),
        el('span', money[meta.objective]), el('span', 'Base ' + fmt(r.b) + ' · A ' + fmt(r.a) + ' · T ' + fmt(r.t)));
      button.onclick = () => select(report, button, true);
      $('list').append(button);
      if (!i) select(report, button, false);
    });
    if (firstPage) $('results').scrollIntoView({ block: 'start' });
  }
  function finish(data) {
    meta = data.metadata;
    const reasons = { visits: 'limite de visitas', evaluations: 'limite de avaliações',
      comparisons: 'limite de comparações', cancelled: 'cancelamento' };
    const scope = { cent: 'Domínio declarado percorrido ao cêntimo.',
      grid: 'Grelha completa. Os pontos entre passos não foram todos avaliados.',
      sample: 'Amostra refinada. A fronteira é exacta apenas no conjunto avaliado.',
      partial: 'Pesquisa parcial por ' + reasons[meta.stop] + '. A fronteira abrange apenas o prefixo concluído.' };
    text('resultTitle', { optimal: 'Óptimo matemático certificado no domínio declarado, condicionado à R1 e aos pressupostos', infeasible: 'Inviável no domínio declarado ao cêntimo',
      best_observed: 'Melhor resultado observado', none_observed: 'Nenhuma proposta encontrada no conjunto avaliado' }[meta.status]);
    text('resultStatus', scope[meta.coverage] + (!meta.certified ? ' Sem garantia global.' : '') +
      ' ' + count(meta.evaluations) + ' avaliações · ' + count(meta.feasible) + ' admissíveis · ' +
      count(meta.bestCount) + ' melhores · ' + count(meta.frontierCount) + ' na fronteira · ' + decimal.format(data.elapsed / 1000) + ' s.');
    text('context', 'Referência de ' + kz(meta.reference.net_month) + ' líquidos por mês normal' +
      (meta.referenceDominated ? ', dominada por uma proposta avaliada.' : ', sem dominância observada.') +
      ' ' + 'R1 · ' + meta.scenario.notice + '. ' + (meta.feasible ? 'A = alimentação. T = transporte.' :
        ' Reveja a grelha, o passo e as garantias, mantendo os direitos.'));
    show('results', true);
    show('selection', meta.feasible > 0);
    set('group', 'best');
    set('order', '');
    peers = null;
    if (meta.feasible) page(0);
    $('results').focus();
    if (!meta.feasible) $('results').scrollIntoView({ block: 'start' });
  }
  function availability() {
    $('run').disabled = !ready || runningId !== null;
    show('run', runningId === null);
    show('running', runningId !== null);
  }
  worker.onmessage = ({ data }) => {
    if (data.type === 'ready') {
      ready = true;
      text('connection', 'Recursos locais prontos. Pode trabalhar sem rede nesta página.');
      availability();
      return;
    }
    if (data.type === 'done' || data.type === 'error') {
      if (runningId === data.id) runningId = null;
      availability();
    }
    if (data.id !== activeId) {
      if (data.type === 'done') worker.postMessage({ type: 'clear', id: data.id });
      return;
    }
    if (data.type === 'error') {
      show('error', true);
      text('error', data.message);
      show('results', false);
    } else if (data.type === 'progress') {
      const p = data.progress;
      $('progress').max = p.stage === 'grid' ? Math.min(Number(p.estimate), current.limits.evaluations) : current.limits.evaluations;
      $('progress').value = p.stage === 'grid' ? Math.min(p.visits, $('progress').max) : p.evaluations;
      text('progressText', (p.stage === 'grid' ? 'Grelha' : 'Refinamento') + ' · ' + count(p.evaluations) +
        ' avaliações · ' + count(p.feasible) + ' admissíveis');
    } else if (data.type === 'done') {
      savedId = data.id;
      finish(data);
    } else if (data.type === 'page') renderPage(data);
  };
  worker.onerror = () => {
    ready = false;
    runningId = null;
    availability();
    text('connection', 'Não foi possível iniciar a pesquisa local. Reabra a página por HTTP ou HTTPS.');
  };
  function invalidate() {
    activeId++;
    if (runningId !== null) {
      worker.postMessage({ type: 'cancel', id: runningId });
      text('progressText', 'A cancelar a pesquisa anterior…');
    }
    if (savedId !== null) worker.postMessage({ type: 'clear', id: savedId });
    savedId = meta = current = selected = peers = null;
    show('results', false);
    $('list').replaceChildren();
    $('detail').replaceChildren();
    selectedReport = null;
    show('export', false);
  }
  function clearAlternative() {
    $('altOutput').replaceChildren();
    show('altError', false);
  }
  function changed(event) {
    if (event?.target.matches('#contract, #refFields input, #meal, #transport, #F, #N, #FMonth, #NMonth, #status'))
      $('contractSchedule').checked = false;
    invalidate();
    clearAlternative();
    if (event?.target !== $('confirm')) $('confirm').checked = false;
    preflight();
  }
  $('setup').oninput = changed;
  $('setup').onsubmit = event => {
    event.preventDefault();
    if (!ready || runningId !== null) return;
    invalidate();
    const q = preflight(true);
    if (!q) return;
    if (!q.confirmed) {
      show('error', true);
      text('error', 'Confirme os pressupostos antes de pesquisar.');
      $('confirm').focus();
      return;
    }
    current = q;
    runningId = activeId;
    $('cancel').disabled = false;
    text('progressText', 'A iniciar a pesquisa…');
    $('progress').removeAttribute('value');
    availability();
    worker.postMessage({ id: activeId, type: 'start', request: q });
  };
  $('cancel').onclick = () => {
    $('cancel').disabled = true;
    worker.postMessage({ id: runningId, type: 'cancel' });
  };
  $('export').onclick = () => {
    if (!selectedReport || !meta) return;
    const { values, deltas, pareto, equal_vector_count, slack, remaining } = selectedReport;
    const { objective, dimensions, refinement, budget, stop, stage, estimate, visits, evaluations,
      feasible, comparisons, initialCount, initialFrontier, frontierCount, bestCount, centres } = meta;
    const snapshot = { scope: 'Apenas a selecção e a referência. A fronteira completa fica fora deste ficheiro.',
      request: current, objective, dimensions, refinement, budget, stop, stage, estimate, visits, feasible,
      comparisons, initialCount, initialFrontier, frontierCount, bestCount, centres, currency: 'AOA', unit: 'cêntimos inteiros', mode: current.mode,
      scenario: meta.scenario, rights: current.scenario.rights ?? null,
      domain: current.domain, targets: current.targets, minimum_pay: current.minimum_pay,
      fixed_gross: current.fixed_gross, budget_year: current.budget_year, cost: current.cost,
      coverage: meta.coverage, certified: meta.certified, status: meta.status,
      evaluations, reference: meta.reference, selection: values,
      differences: deltas, pareto, equal_vector_count, slack, remaining };
    const download = el('a');
    const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }));
    download.href = url;
    download.download = 'simulacao-remuneratoria.json';
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $('prev').onclick = () => page(Math.max(0, offset - size));
  $('next').onclick = () => page(offset + size);
  $('group').onchange = () => { peers = null; page(0); };
  $('order').onchange = () => page(0);
  $('peers').onclick = () => { peers = peers ? null : selected; page(0); };

  function restore() {
    for (const [input, value, checked] of defaults) {
      input.value = value;
      if (checked !== undefined) input.checked = checked;
    }
    for (const id of ['compare', 'advanced', 'schedule']) $(id).open = false;
    $('setup').querySelector('.editor details').open = true;
  }
  $('reset').onclick = () => { restore(); changed(); };
  $('preset').onclick = () => {
    restore();
    $('setup').elements.mode.value = 'M2';
    for (const [k, min, max] of [['b', 170000, 200000], ['a', 40000, limits.a[1]], ['t', 40000, limits.t[1]]]) {
      set(k + 'Min', min);
      set(k + 'Anchor', min);
      set(k + 'Max', max);
    }
    changed();
  };
  $('coarse').onclick = () => {
    for (const key of Object.keys(limits)) set(key + 'Step', 5000);
    changed();
  };
  $('protect').onclick = () => {
    for (const key of Object.keys(limits)) {
      set(key + 'Min', val('ref' + key));
      set(key + 'Anchor', val('ref' + key));
      if (key === 'b' && val('preserve') === 'exact') set('bMax', val('refb'));
    }
    set('other', val('refo'));
    changed();
  };
  $('csjb').onclick = () => { set('meal', 0); set('transport', 0); $('contractSchedule').checked = false; changed(); };
  $('compareLink').onclick = () => { $('compare').open = true; };
  $('compare').oninput = clearAlternative;
  $('copy').onclick = () => {
    for (const key of Object.keys(labels)) set('alt' + key, val('ref' + key));
    for (const key of ['F', 'N']) set('alt' + key, val(key));
    clearAlternative();
  };
  $('compareRun').onclick = () => {
    clearAlternative();
    $('compare').querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
    try {
      const { b, a, t, o } = composition('alt');
      const year = annual2027.calculate({ b, a, t }, { ...fixed('alt'), o,
        exceptional: $('exception').checked, profile: val('profile') });
      const { o: refO, ...parts } = composition('ref');
      const reference = annual2027.calculate(parts, { ...fixed(), o: refO });
      const out = $('altOutput');
      out.append(el('h3', 'Hipótese isolada · ' + profileNames[year.profile]),
        el('p', year.notices.join(' ') + (b < parts.b ? ' Redução contrafactual do base.' : '') +
        ' Sem validação de direitos. Diferenças entre hipóteses declaradas, com referência R1. O contrato real pode ter outras condições.', 'alert'));
      if (val('fact')) {
        const history = payroll2026.monthly({ b, a, t, o, status: year.status, fact_date: val('fact') });
        out.append(el('p', 'IRT 2026 · política ' + history.profile + ' · ' + history.notice +
          '. A observação empírica de arredondamento à unidade mais próxima em algumas folhas de 2026 permanece uma variante sem confirmação oficial. IRPS 2027 na hipótese usa ' + profileNames[year.profile] + '.'));
        pair(out, 'IRT 2026 · mês normal em ' + val('fact'), kz(history.irt));
        pair(out, 'Líquido normal de 2026', kz(history.net));
        pair(out, 'Diferença líquida 2027 − 2026', kz(year.net_month - history.net));
      }
      out.append(el('h4', 'Alimentação e transporte · exclusão e excesso sujeito'),
        el('p', 'Exclusão fiscal condicionada ao perfil e aos limites mensal e acumulado anual. O excesso entra no rendimento sujeito do mês. Os limites de exclusão fiscal não proíbem o pagamento.'),
        table(['Mês', 'A excluída', 'A sujeita', 'T excluído', 'T sujeito'],
          year.month_rows.map((row, i) => [names[i], ...[row.ea, row.a - row.ea, row.et, row.t - row.et].map(fmt)])));
      details(out, year, reference);
      out.focus();
    } catch (e) {
      $('altOutput').replaceChildren();
      text('altError', e.message);
      show('altError', true);
      e.field?.focus();
    }
  };
  worker.postMessage({ id: 0, type: 'ping' });
  preflight();
})();
