import { test, expect } from '@playwright/test';
import { loginAsDefaultUser } from './helpers/auth';
import { selectFirstAvailableOption } from './helpers/form';
import { ensureProjectExists } from './helpers/seeds';

async function createTaskWithStatus(page, taskName, status) {
  await page.getByRole('button', { name: '+ Adicionar Tarefa' }).click();
  await selectFirstAvailableOption(page.getByRole('combobox', { name: 'Responsável' }));
  await page.getByRole('textbox', { name: 'Nome' }).fill(taskName);
  await selectFirstAvailableOption(page.getByRole('combobox', { name: 'Projeto' }));
  await selectFirstAvailableOption(page.getByRole('combobox', { name: 'Categoria' }));
  await selectFirstAvailableOption(page.getByRole('combobox', { name: 'Fase' }));
  await page.getByRole('combobox', { name: 'Status' }).selectOption(status);
  await selectFirstAvailableOption(page.getByRole('combobox', { name: 'Prioridade' }));
  await page.getByRole('textbox', { name: 'Data de início' }).fill('2026-12-05');
  await page.getByRole('textbox', { name: 'Data do fim' }).fill('2026-12-10');
  await page.getByRole('button', { name: 'Salvar tarefa' }).click();
}

test.beforeEach(async ({ page }) => {
  await ensureProjectExists(page);
  await loginAsDefaultUser(page);
  await page.getByRole('link', { name: 'Tarefas' }).click();
});

test('acessa a tela de tarefas', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Tarefas', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Mensal' })).toBeVisible();
});

test('abre o cadastro e exibe os campos da tarefa', async ({ page }) => {
  await page.getByRole('button', { name: '+ Adicionar Tarefa' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nova Tarefa' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('combobox', { name: 'Responsável' })).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Nome' })).toBeVisible();
  await expect(dialog.getByRole('combobox', { name: 'Projeto' })).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Data de início' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Salvar tarefa' })).toBeEnabled();
});

test('fecha o cadastro de tarefa sem salvar', async ({ page }) => {
  await page.getByRole('button', { name: '+ Adicionar Tarefa' }).click();
  await page.getByRole('button', { name: 'Cancelar' }).click();

  await expect(page.getByRole('dialog', { name: 'Nova Tarefa' })).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tarefas' })).toBeVisible();
});

test('valida o nome obrigatório ao salvar uma tarefa vazia', async ({ page }) => {
  await page.getByRole('button', { name: '+ Adicionar Tarefa' }).click();
  await selectFirstAvailableOption(page.getByRole('combobox', { name: 'Responsável' }));
  await page.getByRole('button', { name: 'Salvar tarefa' }).click();

  await expect(page.getByText('Preencha o nome da tarefa para continuar.')).toBeVisible();
});

test('cadastra uma tarefa e a exibe na listagem', async ({ page }) => {
  const taskName = `E2E Tarefa ${Date.now()}`;

  await createTaskWithStatus(page, taskName, 'Pendente');

  await expect(page.getByRole('heading', { name: taskName })).toBeVisible();
});

test('filtra tarefas pelo status', async ({ page }) => {
  const doneTaskName = `E2E Concluida ${Date.now()}`;
  const pendingTaskName = `E2E Pendente ${Date.now()}`;

  await createTaskWithStatus(page, doneTaskName, 'Concluído');
  await createTaskWithStatus(page, pendingTaskName, 'Pendente');

  await page.getByRole('button', { name: 'Filtrar tarefas' }).click();
  await page.getByRole('button', { name: /Status/i }).click();
  await page.getByLabel('(Selecionar tudo)').click();
  await page.getByLabel('Concluído').click();

  await expect(page.getByRole('heading', { name: doneTaskName })).toBeVisible();
  await expect(page.getByRole('heading', { name: pendingTaskName })).not.toBeVisible();
});
