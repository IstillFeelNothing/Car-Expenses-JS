import { ValueTransformer } from 'typeorm';

/**
 * SQLite повертає decimal як число з плаваючою комою або рядок.
 * Трансформер приводить значення до числа з рівно двома знаками після коми.
 */
export const decimalTransformer: ValueTransformer = {
  to: (value: number | null | undefined) =>
    value === null || value === undefined ? value : Number(value).toFixed(2),
  from: (value: string | number | null) =>
    value === null ? null : Math.round(Number(value) * 100) / 100,
};
