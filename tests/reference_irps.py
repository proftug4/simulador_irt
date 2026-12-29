"""Referência Decimal independente do motor. Lei n.º 12/26, Anexo II."""
import json
import sys
from decimal import Decimal as D, ROUND_CEILING, ROUND_HALF_UP

CENT = D('0.01')
TABLE = (
    (150000, 0, '0'), (500000, 0, '.16'), (1500000, 56000, '.19'),
    (2500000, 246000, '.22'), (20000000, 466000, '.25'),
    (D('Infinity'), 4841000, '.30'),
)

def monthly(row):
    def money(key):
        return D(str(row.get(key, 0)))

    salary, food, travel, supplement, holiday, christmas, family, family_limit, benefits, deductions = (
        money(key) for key in ('base', 'meal', 'transport', 'other', 'vacation', 'christmas',
                               'family', 'familyLimit', 'socialBenefits', 'deductions')
    )
    gross = sum((salary, food, travel, supplement, holiday, christmas, family, benefits))
    contributory = salary + food + travel + supplement + christmas
    employee_rate = D('.08') if row.get('status') == 'retired' else D('.03')
    employee = (contributory * employee_rate).quantize(CENT, rounding=ROUND_HALF_UP)
    employer = (contributory * D('.08')).quantize(CENT, rounding=ROUND_HALF_UP)

    meal_exclusion, transport_exclusion, family_exclusion = min(food, 43000), min(travel, 43000), min(family, family_limit)
    non_subject = meal_exclusion + transport_exclusion + family_exclusion + benefits
    collectible = max(D(0), gross - non_subject - employee)
    exemption = collectible if row.get('exemption', 'ordinary') != 'ordinary' else D(0)

    if row.get('exemption', 'ordinary') != 'ordinary':
        autonomous, ordinary = D(0), D(0)
    else:
        autonomous = sum((value for value in (holiday, christmas) if value <= salary), D(0))
        ordinary = max(D(0), collectible - autonomous)
    lower = 0
    for number, (upper, fixed, rate) in enumerate(TABLE, start=1):
        if ordinary <= upper:
            taxable_tax = fixed + (ordinary - lower) * D(rate)
            break
        lower = upper

    autonomous_tax = autonomous / 10
    before_rounding = taxable_tax + autonomous_tax
    tax = before_rounding.to_integral_value(rounding=ROUND_CEILING)
    return dict(
        base=salary, gross=gross, irps=tax, irpsNormal=taxable_tax,
        irpsAutonomous=autonomous_tax, irpsBeforeRounding=before_rounding,
        rounding=tax - before_rounding, netBeforeFiscalRounding=gross - employee - deductions - before_rounding,
        autonomousBase=autonomous, nonSubject=non_subject, exempt=exemption, taxable=ordinary,
        nonSubjectMeal=meal_exclusion, nonSubjectTransport=transport_exclusion,
        nonSubjectFamily=family_exclusion, exemptByTable=min(ordinary, 150000),
        inssBase=contributory, workerInss=employee, employerInss=employer, workerRate=employee_rate,
        net=gross - deductions - employee - tax, employerCost=gross + employer, deductions=deductions,
        bracketNumber=number
    )

def earliest(entry):
    expected = [None] * len(entry['targets'])
    targets = sorted((D(str(value)), idx) for idx, value in enumerate(entry['targets']))
    i = 0
    for cents in range(entry['limit'] + 1):
        row = monthly(dict(entry['inputs'], base=D(cents) / 100))
        while i < len(targets) and row['net'] >= targets[i][0]:
            expected[targets[i][1]] = cents / 100
            i += 1
        if i == len(targets):
            break
    return expected

if __name__ == '__main__':
    req = json.load(sys.stdin)
    print(json.dumps({
        'monthly': [monthly(input) for input in req.get('monthly', [])],
        'inverse': [earliest(input) for input in req.get('inverse', [])],
    }, default=float))
