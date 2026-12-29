// Adaptador exterior da API histórica em Kz. Os motores podem executar isoladamente.
const payroll2027 = (() => {
  'use strict';
  function compare(input, result) {
    const { status = 'normal', exemption = 'ordinary' } = input;
    const values = { status, exemption };
    for (const key of irps2027.fields) {
      values[key] = Object.hasOwn(input, key) ? mathCore.toCents(input[key]) : 0;
    }
    const { MAX_AMOUNT } = mathCore;
    const row = { irps: Math.round(result.irps * 100), net: Math.round(result.net * 100),
      employerCost: Math.round(result.employerCost * 100) };
    // O motor histórico não simula isenções pessoais nem prestações sociais genéricas.
    // Comparar apenas quando a mesma composição é representável nesse motor.
    if (values.exemption !== 'ordinary' || values.socialBenefits !== 0) return { ...result, comparison: null };
    // Validar os limites da API de 2026 por prestação, antes de agregar Natal em outros.
    const input2026 = {
      base: result.base, meal: values.meal / 100, transport: values.transport / 100,
      other: (values.other + values.christmas) / 100, vacation: values.vacation / 100,
      family: values.family / 100, deductions: result.deductions, status: values.status
    };
    if (input2026.other > MAX_AMOUNT) return { ...result, comparison: null };
    const prior = payroll2026.calculate(input2026);
    return {
      ...result,
      comparison: {
        year: 2026, regime: 'IRT', tax: prior.irt, net: prior.net, employerCost: prior.employerCost,
        taxDifference: (row.irps - Math.round(prior.irt * 100)) / 100,
        netDifference: (row.net - Math.round(prior.net * 100)) / 100,
        employerCostDifference: (row.employerCost - Math.round(prior.employerCost * 100)) / 100
      }
    };
  }

  return Object.freeze({
    ...irps2027,
    calculate: input => compare(input, irps2027.calculate(input)),
    solveInverse: input => compare(input, irps2027.solveInverse(input))
  });
})();
