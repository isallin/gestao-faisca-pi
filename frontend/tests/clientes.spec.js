import { test, expect } from '@playwright/test';
import { loginAsDefaultUser } from './helpers/auth';
import { generateValidCnpj, generateValidCpf } from './helpers/form';
import { createClientSeed, mockViaCep } from './helpers/seeds';

test.beforeEach(async ({ page }) => {
  await mockViaCep(page);
  await loginAsDefaultUser(page);
  await page.getByRole('link', { name: 'Clientes' }).click();
});

test('acessa a tela de clientes', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Clientes' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Lista de Clientes' })).toBeVisible();
});

test('abre o cadastro e exibe campos para pessoa física e jurídica', async ({ page }) => {
  await page.getByRole('button', { name: '+ Adicionar Cliente' }).click();

  const dialog = page.getByRole('dialog', { name: 'Novo Cliente' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('tab', { name: 'Pessoa Física' })).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Nome', exact: true })).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Sobrenome' })).toBeVisible();

  await dialog.getByRole('tab', { name: 'Pessoa Jurídica' }).click();
  await expect(dialog.getByRole('textbox', { name: 'Razão Social' })).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'CNPJ' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Salvar cliente' })).toBeEnabled();
});

test('valida o nome obrigatório ao salvar um cliente vazio', async ({ page }) => {
  await page.getByRole('button', { name: '+ Adicionar Cliente' }).click();
  await page.getByRole('button', { name: 'Salvar cliente' }).click();

  await expect(page.getByText('Informe o nome do cliente para continuar.')).toBeVisible();
});

test('cadastra uma pessoa física e mostra o cliente na listagem', async ({ page }) => {
  const firstName = `E2E-${Date.now()}`;
  const lastName = 'Pessoa Fisica';
  const fullName = `${firstName} ${lastName}`;

  await page.getByRole('button', { name: '+ Adicionar Cliente' }).click();
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill(firstName);
  await page.getByRole('textbox', { name: 'Sobrenome' }).fill(lastName);
  await page.getByRole('textbox', { name: 'CPF' }).fill(generateValidCpf());
  await page.getByRole('textbox', { name: 'Telefone' }).fill('(11) 91234-5678');
  await page.getByRole('textbox', { name: 'E-mail' }).fill(`pf-${Date.now()}@faisca.com`);
  await page.getByRole('textbox', { name: 'CEP' }).fill('01311-000');
  await page.getByRole('textbox', { name: 'Número' }).fill('100');
  await page.getByRole('textbox', { name: 'Complemento' }).fill('Conjunto 12');
  await expect(page.getByRole('textbox', { name: 'Logradouro' })).toHaveValue('Avenida Paulista');
  await expect(page.getByRole('textbox', { name: 'Bairro' })).toHaveValue('Bela Vista');
  await expect(page.getByRole('textbox', { name: 'Cidade' })).toHaveValue('Sao Paulo');
  await expect(page.getByRole('textbox', { name: 'Estado' })).toHaveValue('SP');
  await page.getByRole('button', { name: 'Salvar cliente' }).click();

  await expect(page.getByRole('region', { name: 'Lista de Clientes' }).getByText(fullName)).toBeVisible();
});

test('cadastra uma pessoa jurídica e mostra a empresa na listagem', async ({ page }) => {
  const companyName = `E2E Empresa ${Date.now()}`;

  await page.getByRole('button', { name: '+ Adicionar Cliente' }).click();
  await page.getByRole('tab', { name: 'Pessoa Jurídica' }).click();
  await page.getByRole('textbox', { name: 'Razão Social' }).fill(companyName);
  await page.getByRole('textbox', { name: 'CNPJ' }).fill(generateValidCnpj());
  await page.getByRole('textbox', { name: 'Telefone Comercial' }).fill('(11) 3344-5566');
  await page.getByRole('textbox', { name: 'E-mail Corporativo' }).fill(`pj-${Date.now()}@faisca.com`);
  await page.getByRole('textbox', { name: 'CEP' }).fill('01311-000');
  await page.getByRole('textbox', { name: 'Número' }).fill('200');
  await page.getByRole('textbox', { name: 'Complemento' }).fill('Sala 8');
  await expect(page.getByRole('textbox', { name: 'Logradouro' })).toHaveValue('Avenida Paulista');
  await expect(page.getByRole('textbox', { name: 'Bairro' })).toHaveValue('Bela Vista');
  await expect(page.getByRole('textbox', { name: 'Cidade' })).toHaveValue('Sao Paulo');
  await expect(page.getByRole('textbox', { name: 'Estado' })).toHaveValue('SP');
  await page.getByRole('button', { name: 'Salvar cliente' }).click();

  await expect(page.getByRole('region', { name: 'Lista de Clientes' }).getByText(companyName)).toBeVisible();
});

test('pesquisa clientes pelo nome', async ({ page }) => {
  const visibleClient = await createClientSeed(page, 'Filtro Cliente Visivel');
  const hiddenClient = await createClientSeed(page, 'Filtro Cliente Oculto');
  const visibleName = String(visibleClient.name ?? visibleClient.nome ?? visibleClient.nomeFantasia ?? '');
  const hiddenName = String(hiddenClient.name ?? hiddenClient.nome ?? hiddenClient.nomeFantasia ?? '');
  await page.getByRole('button', { name: 'Recarregar' }).click();

  await page.getByRole('button', { name: 'Filtrar' }).click();
  await page.getByPlaceholder('Buscar em clientes').fill(visibleName);

  const clientList = page.getByRole('region', { name: 'Lista de Clientes' });
  await expect(clientList.getByText(visibleName)).toBeVisible();
  await expect(clientList.getByText(hiddenName)).not.toBeVisible();
});
