import { expect } from '@playwright/test';

export async function selectFirstAvailableOption(select) {
  await expect.poll(async () => select.evaluate((element) => {
    const option = [...element.options].find((item) => !item.disabled && item.value !== '');
    return option?.value ?? '';
  }), { timeout: 10000 }).not.toBe('');

  const value = await select.evaluate((element) => {
    const option = [...element.options].find((item) => !item.disabled && item.value !== '');
    return option?.value ?? '';
  });

  if (!value) {
    throw new Error('Nenhuma opcao disponivel para selecao.');
  }

  await select.selectOption(value);
  return value;
}

const randomDigits = (size) =>
  Array.from({ length: size }, () => Math.floor(Math.random() * 10)).join('');

export function generateValidCpf() {
  const base = randomDigits(9);

  const calc = (digits, factor) => {
    const total = digits
      .split('')
      .reduce((sum, digit) => sum + Number(digit) * factor--, 0);
    const mod = (total * 10) % 11;
    return mod === 10 ? 0 : mod;
  };

  const d1 = calc(base, 10);
  const d2 = calc(`${base}${d1}`, 11);
  const digits = `${base}${d1}${d2}`;

  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function generateValidCnpj() {
  const base = randomDigits(12);

  const calc = (digits, factors) => {
    const total = digits
      .split('')
      .reduce((sum, digit, index) => sum + Number(digit) * factors[index], 0);
    const rest = total % 11;
    return rest < 2 ? 0 : 11 - rest;
  };

  const d1 = calc(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calc(`${base}${d1}`, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const digits = `${base}${d1}${d2}`;

  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}
