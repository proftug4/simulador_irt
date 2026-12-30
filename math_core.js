// Operações técnicas sem tabelas, taxas ou políticas fiscais.
const mathCore = (() => {
  'use strict';
  const MAX_AMOUNT = 1_000_000_000;
  const CENTS = 100;
  const RATE_SCALE = 10000;

  function integer(value) {
    if (!Number.isSafeInteger(value) || value < 0 || value > MAX_AMOUNT * CENTS)
      throw new RangeError('Esperavam-se cêntimos inteiros dentro do domínio técnico.');
    return value;
  }

  // Entrada estrita para novos consumidores. A API histórica recebe números em Kz.
  function cents(value) {
    if (Number.isSafeInteger(value)) return integer(value * CENTS);
    if (typeof value !== 'string' || !/^[0-9]+(?:\.[0-9]{1,2})?$/.test(value))
      throw new RangeError('Indica um inteiro ou uma cadeia decimal em Kz.');
    const [whole, part = ''] = value.split('.');
    return integer(Number(whole) * CENTS + Number(part.padEnd(2, '0')));
  }

  function toCents(value, label = 'O montante') {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_AMOUNT)
      throw new RangeError(label + ' deve estar entre 0 e 1 000 000 000 Kz.');
    const result = Math.round(value * CENTS);
    if (result / CENTS !== value) throw new RangeError(label + ' admite até duas casas decimais.');
    return result;
  }

  function quantize(numerator, denominator, [quantum, method]) {
    const n = BigInt(numerator);
    const unit = BigInt(denominator) * BigInt(quantum);
    if (n < 0n || denominator <= 0 || quantum <= 0) throw new RangeError('Fracção ou unidade inválida.');
    let count;
    if (method === 'half_up') count = (2n * n + unit) / (2n * unit);
    else if (method === 'ceil') count = (n + unit - 1n) / unit;
    else if (method === 'floor') count = n / unit;
    else throw new RangeError('Arredondamento desconhecido.');
    const result = Number(count * BigInt(quantum));
    if (!Number.isSafeInteger(result)) throw new RangeError('Resultado fora da precisão suportada.');
    return result;
  }

  function fraction(numerator, denominator) {
    const n = BigInt(numerator), d = BigInt(denominator);
    if (d <= 0n) throw new RangeError('Denominador inválido.');
    let a = n < 0n ? -n : n, b = d;
    while (b) [a, b] = [b, a % b];
    const result = { numerator: Number(n / a), denominator: Number(d / a) };
    if (!Object.values(result).every(Number.isSafeInteger)) throw new RangeError('Fracção fora da precisão suportada.');
    return result;
  }

  function lowerBound(low, end, predicate) {
    while (low < end) {
      const middle = low + Math.floor((end - low) / 2);
      if (predicate(middle)) end = middle;
      else low = middle + 1;
    }
    return low;
  }

  function freeze(value) {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  }

  function dateInRange(value, start, end) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value) ||
        value < start || value > end || !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value)
      throw new RangeError('Data fora do intervalo ou inválida.');
    return value;
  }

  function fields(input, keys, optional) {
    if (!input || typeof input !== 'object' || Array.isArray(input) || !Object.hasOwn(input, keys[0]))
      throw new TypeError('Dados incompletos.');
    // Não aceitar opções herdadas, acessores nem campos omitidos por serialização.
    for (const key of optional) {
      if (key in input && !Object.hasOwn(input, key)) throw new TypeError('Opção herdada.');
    }
    for (const key of Reflect.ownKeys(input)) {
      const descriptor = Object.getOwnPropertyDescriptor(input, key);
      if (!descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) throw new TypeError('Campo inválido.');
      if ((!keys.includes(key) && !optional.includes(key)) || input[key] === undefined)
        throw new TypeError('Campo desconhecido ou indefinido.');
    }
    return Object.fromEntries(keys.map(k => [k, Object.hasOwn(input, k) ? integer(input[k]) : 0]));
  }

  return Object.freeze({ MAX_AMOUNT, CENTS, RATE_SCALE, integer, cents, toCents, quantize,
    fraction, lowerBound, freeze, dateInRange, fields });
})();
