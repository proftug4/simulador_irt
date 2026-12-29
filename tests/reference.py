"""Referência independente, com Decimal, transcrita das fontes indicadas em AUDITORIA.md."""
from decimal import Decimal as D, ROUND_CEILING, ROUND_HALF_UP
import json
import sys

# Anexo I do OGE. Limites superiores, parcelas fixas e taxas percentuais.
TABLE = (
    (150000, 0, '0'), (200000, 12500, '16'), (300000, 31250, '18'),
    (500000, 49250, '19'), (1000000, 87250, '20'), (1500000, 187250, '21'),
    (2000000, 292250, '22'), (2500000, 402250, '23'), (5000000, 517250, '24'),
    (10000000, 1117250, '24.5'), (D('Infinity'), 2342250, '25'),
)


def tax_at(taxable):
    previous = 0
    for index, (upper, fixed, rate) in enumerate(TABLE):
        if taxable <= upper:
            raw = fixed + (taxable - previous) * D(rate) / 100
            return raw.to_integral_value(rounding=ROUND_CEILING), index + 1
        previous = upper


def payroll(record):
    values = {key: D(str(record.get(key, 0)))
              for key in ('base', 'meal', 'transport', 'other', 'vacation', 'family', 'deductions')}
    gross = sum(value for key, value in values.items() if key != 'deductions')
    contributory = gross - values['vacation'] - values['family']
    worker_rate = D('.08') if record.get('status') == 'retired' else D('.03')
    worker = (contributory * worker_rate).quantize(D('.01'), rounding=ROUND_HALF_UP)
    employer = (contributory * D('.08')).quantize(D('.01'), rounding=ROUND_HALF_UP)
    excluded_meal = min(D(30000), values['meal'])
    excluded_transport = min(D(30000), values['transport'])
    excluded_family = min(values['family'], values['base'] / 20)
    before_inss = gross - excluded_meal - excluded_transport - excluded_family
    taxable = max(D(0), before_inss - worker)
    tax, bracket = tax_at(taxable)
    return dict(
        gross=gross, inssBase=contributory, workerInss=worker, employerInss=employer,
        taxableMeal=values['meal'] - excluded_meal,
        taxableTransport=values['transport'] - excluded_transport,
        taxableFamily=values['family'] - excluded_family,
        taxBeforeInss=before_inss, taxable=taxable, bracket=bracket, irt=tax,
        net=gross - worker - tax - values['deductions'], employerCost=gross + employer,
        workerRate=worker_rate,
    )


def inverse(inputs, targets, upper):
    # Enumeração crescente. Um alvo só é preenchido na primeira passagem acima dele.
    pending = sorted((D(str(target)), index) for index, target in enumerate(targets))
    results = [None] * len(targets)
    reached = 0
    for base in range(upper + 1):
        net = payroll(dict(inputs, base=base))['net']
        while reached < len(pending) and net >= pending[reached][0]:
            results[pending[reached][1]] = base
            reached += 1
        if reached == len(pending):
            break
    return results


def service(amounts):
    results = []
    for amount in amounts:
        gross = D(str(amount))
        tax = (gross * D('.065')).quantize(D('.01'), rounding=ROUND_HALF_UP)
        results.append(dict(gross=gross, irt=tax, net=gross - tax))
    return results


if __name__ == '__main__':
    request = json.load(sys.stdin)
    output = {
        'payroll': [payroll(item) for item in request.get('payroll', [])],
        'inverse': [inverse(**item) for item in request.get('inverse', [])],
        'service': service(request.get('service', [])),
    }
    print(json.dumps(output, default=float))
