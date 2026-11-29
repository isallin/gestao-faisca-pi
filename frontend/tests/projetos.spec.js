import { test, expect } from '@playwright/test';
import { loginAsDefaultUser } from './helpers/auth';
import { selectFirstAvailableOption } from './helpers/form';
import { createProjectSeed, ensureClientExists, mockViaCep } from './helpers/seeds';

test.beforeEach(async ({ page }) => {
  await ensureClientExists(page);
  await mockViaCep(page);
  await loginAsDefaultUser(page);
  await page.getByRole('link', { name: 'Projetos' }).click();
});

test('acessa a tela de projetos', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Projetos' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Lista de Projetos' })).toBeVisible();
});

test('abre o cadastro e exibe os campos do projeto', async ({ page }) => {
  await page.getByRole('button', { name: '+ Adicionar Projeto' }).click();

  const dialog = page.getByRole('dialog', { name: 'Novo Projeto' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Nome', exact: true })).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Sigla/Código' })).toBeVisible();
  await expect(dialog.getByRole('combobox', { name: 'Cliente' })).toBeVisible();
  await expect(dialog.getByRole('combobox', { name: 'Fase' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Salvar projeto' })).toBeEnabled();
});

test('impede salvar projeto sem os campos obrigatórios', async ({ page }) => {
  await page.getByRole('button', { name: '+ Adicionar Projeto' }).click();
  await page.getByRole('button', { name: 'Salvar projeto' }).click();

  await expect(page).toHaveURL(/\/add-projeto$/);
});

test('cadastra um projeto e mostra o registro na listagem', async ({ page }) => {
  const projectName = `E2E Projeto ${Date.now()}`;
  const projectCode = `E2E-${Date.now()}`;

  await page.getByRole('button', { name: '+ Adicionar Projeto' }).click();
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill(projectName);
  await page.getByRole('textbox', { name: 'Sigla/Código' }).fill(projectCode);
  await selectFirstAvailableOption(page.getByRole('combobox', { name: 'Cliente' }));
  await page.getByRole('combobox', { name: 'Tipo de imóvel' }).selectOption('Residencial');
  await page.getByRole('textbox', { name: 'Metragem (m²)' }).fill('180');
  await page.getByRole('textbox', { name: 'CEP' }).fill('01311-000');
  await page.getByRole('textbox', { name: 'Número' }).fill('45');
  await page.getByRole('textbox', { name: 'Complemento' }).fill('Casa 1');
  await expect(page.getByRole('textbox', { name: 'Logradouro' })).toHaveValue('Avenida Paulista');
  await expect(page.getByRole('textbox', { name: 'Bairro' })).toHaveValue('Bela Vista');
  await expect(page.getByRole('textbox', { name: 'Cidade' })).toHaveValue('Sao Paulo');
  await expect(page.getByRole('textbox', { name: 'Estado' })).toHaveValue('SP');
  await page.getByRole('textbox', { name: 'País' }).fill('Brasil');
  await selectFirstAvailableOption(page.getByRole('combobox', { name: 'Fase' }));
  await page.getByRole('textbox', { name: 'Data de início' }).fill('2026-12-01');
  await page.getByRole('textbox', { name: 'Data do fim' }).fill('2026-12-20');
  await page.getByRole('button', { name: 'Salvar projeto' }).click();

  await expect(page.getByRole('region', { name: 'Lista de Projetos' }).getByText(projectName)).toBeVisible();
});

test('pesquisa projetos pelo nome', async ({ page }) => {
  const visibleProject = await createProjectSeed(page, 'Filtro Projeto Visivel');
  const hiddenProject = await createProjectSeed(page, 'Filtro Projeto Oculto');
  const visibleName = String(visibleProject.name ?? visibleProject.nome ?? '');
  const hiddenName = String(hiddenProject.name ?? hiddenProject.nome ?? '');

  await page.getByRole('button', { name: 'Recarregar' }).click();
  await page.getByRole('button', { name: 'Filtrar' }).click();
  await page.getByPlaceholder('Buscar em projetos').fill(visibleName);

  const projectList = page.getByRole('region', { name: 'Lista de Projetos' });
  await expect(projectList.getByText(visibleName)).toBeVisible();
  await expect(projectList.getByText(hiddenName)).not.toBeVisible();
});
