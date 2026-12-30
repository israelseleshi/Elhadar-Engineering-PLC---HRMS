<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EmployeeSalary;

class PayrollCalculationService
{
    private const PENSION_EMPLOYEE_RATE = 0.07;

    private const PENSION_EMPLOYER_RATE = 0.11;

    /**
     * Ethiopian monthly employment income tax brackets per Proclamation 979/2016.
     *
     * Each bracket defines the upper taxable income bound (null = unbounded),
     * the marginal rate, and the deductible offset for the bracket formula.
     *
     * @var array<int, array{upper: float|null, rate: float, deduction: float}>
     */
    private const TAX_BRACKETS = [
        ['upper' => 600.0, 'rate' => 0.0, 'deduction' => 0.0],
        ['upper' => 1650.0, 'rate' => 0.10, 'deduction' => 60.0],
        ['upper' => 3200.0, 'rate' => 0.15, 'deduction' => 142.50],
        ['upper' => 5250.0, 'rate' => 0.20, 'deduction' => 302.50],
        ['upper' => 7800.0, 'rate' => 0.25, 'deduction' => 565.0],
        ['upper' => 10900.0, 'rate' => 0.30, 'deduction' => 955.0],
        ['upper' => null, 'rate' => 0.35, 'deduction' => 1500.0],
    ];

    /**
     * Compute the full statutory payroll breakdown for a monthly salary.
     *
     * @return array{taxable_salary: float, income_tax: float, pension_employee: float, pension_company: float, total_deductions: float, net_salary: float}
     */
    public function calculate(float $grossSalary, float $basicSalary): array
    {
        $gross = max(0.0, $grossSalary);
        $basic = max(0.0, $basicSalary);

        $pensionEmployee = round($basic * self::PENSION_EMPLOYEE_RATE, 2);
        $pensionCompany = round($basic * self::PENSION_EMPLOYER_RATE, 2);

        // Employee pension contributions are deductible before employment income tax.
        $taxableSalary = round(max(0.0, $gross - $pensionEmployee), 2);
        $incomeTax = $this->calculateIncomeTax($taxableSalary);
        $totalDeductions = round($incomeTax + $pensionEmployee, 2);
        $netSalary = round(max(0.0, $gross - $totalDeductions), 2);

        return [
            'taxable_salary' => $taxableSalary,
            'income_tax' => $incomeTax,
            'pension_employee' => $pensionEmployee,
            'pension_company' => $pensionCompany,
            'total_deductions' => $totalDeductions,
            'net_salary' => $netSalary,
        ];
    }

    /**
     * Calculate monthly employment income tax using Ethiopian progressive bands.
     */
    public function calculateIncomeTax(float $taxableIncome): float
    {
        if ($taxableIncome <= 0.0) {
            return 0.0;
        }

        foreach (self::TAX_BRACKETS as $bracket) {
            if ($bracket['upper'] === null || $taxableIncome <= $bracket['upper']) {
                return round(max(0.0, $taxableIncome * $bracket['rate'] - $bracket['deduction']), 2);
            }
        }

        return 0.0;
    }

    /**
     * Hydrate a salary model with the computed statutory fields without persisting.
     */
    public function applyToSalary(EmployeeSalary $salary): EmployeeSalary
    {
        $gross = (float) $salary->total_salary > 0
            ? (float) $salary->total_salary
            : (float) $salary->basic_salary;

        $salary->forceFill($this->calculate($gross, (float) $salary->basic_salary));

        return $salary;
    }
}
