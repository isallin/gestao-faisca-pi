import { E2E_API_BASE_URL, getDefaultSession } from './auth';
import { generateValidCpf } from './form';

async function apiRequest(page, method, path, data) {
  const session = await getDefaultSession(page.request);
  const response = await page.request.fetch(`${E2E_API_BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${session.token}`,
      'Content-Type': 'application/json',
    },
    data,
  });

  if (!response.ok()) {
    throw new Error(`Falha na chamada ${method} ${path} (status ${response.status()}).`);
  }

  return response.json();
}

export async function createClientSeed(page, namePrefix = 'E2E Cliente Projeto') {
  const suffix = Date.now();
  return apiRequest(page, 'POST', '/clientes', {
    tipo: 'PF',
    nome: `${namePrefix} ${suffix}`,
    cpf: generateValidCpf(),
    email: `seed-cliente-${suffix}@faisca.com`,
    telefone: '(11) 97777-6655',
    observacao: '',
    cep: '01311-000',
    logradouro: 'Avenida Paulista',
    numero: '100',
    complemento: 'Conjunto 12',
    bairro: 'Bela Vista',
    cidade: 'Sao Paulo',
    estado: 'SP',
    pais: 'Brasil',
  });
}

export async function ensureClientExists(page) {
  const clients = await apiRequest(page, 'GET', '/clientes');
  if (Array.isArray(clients) && clients.length > 0) return clients[0];
  return createClientSeed(page);
}

export async function ensureProjectExists(page) {
  const projects = await apiRequest(page, 'GET', '/projetos');
  if (Array.isArray(projects) && projects.length > 0) return projects[0];

  return createProjectSeed(page);
}

export async function createProjectSeed(page, namePrefix = 'Projeto Seed') {

  const client = await ensureClientExists(page);
  const phases = await apiRequest(page, 'GET', '/fases');
  const phaseId = phases?.[0]?.id;
  if (!phaseId) {
    throw new Error('Nenhuma fase encontrada para criar projeto de apoio dos testes.');
  }

  const suffix = Date.now();
  return apiRequest(page, 'POST', '/projetos', {
    clienteId: client.id,
    codigo: `E2E-SEED-${suffix}`,
    relacaoProprietario: '',
    nome: `${namePrefix} ${suffix}`,
    tipoImovel: 'Residencial',
    areaM2: 90,
    unidadeNumero: '1',
    numero: '1',
    condominio: '',
    matricula: '',
    cep: '01311-000',
    logradouro: 'Avenida Paulista',
    complemento: 'Casa 1',
    bairro: 'Bela Vista',
    cidade: 'Sao Paulo',
    estado: 'SP',
    pais: 'Brasil',
    dataInicio: '2026-12-01T00:00:00',
    dataFim: '2026-12-10T00:00:00',
    observacao: '',
    fkTarefaFase: phaseId,
  });
}

export async function mockViaCep(page) {
  await page.route('**/viacep.com.br/ws/*/json/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        cep: '01311-000',
        logradouro: 'Avenida Paulista',
        bairro: 'Bela Vista',
        localidade: 'Sao Paulo',
        uf: 'SP',
      }),
    });
  });
}
