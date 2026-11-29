import { test, expect } from '@playwright/test';
import { loginAsDefaultUser } from './helpers/auth';

test.beforeEach(async ({ page }) => {
  await loginAsDefaultUser(page);
});

test('exibe indicadores e tarefas urgentes na dashboard', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByText('Tarefas pendentes (hoje)')).toBeVisible();
  await expect(page.getByText('Tarefas pendentes (semana)')).toBeVisible();
  await expect(page.getByText('Horas trabalhadas no mês')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tarefas urgentes' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tarefas por mês' })).toBeVisible();
});

test('navega para tarefas, clientes e projetos pelo menu lateral', async ({ page }) => {
  await page.getByRole('link', { name: 'Tarefas' }).click();
  await expect(page.getByRole('heading', { name: 'Tarefas', exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Clientes' }).click();
  await expect(page.getByRole('heading', { name: 'Clientes' })).toBeVisible();

  await page.getByRole('link', { name: 'Projetos' }).click();
  await expect(page.getByRole('heading', { name: 'Projetos' })).toBeVisible();
});
