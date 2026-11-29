import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TasksProvider } from '@/entities/task';
import * as collaboratorApi from '@/shared/api/collaborator';
import * as priorityApi from '@/shared/api/priority';
import * as projectApi from '@/shared/api/project';
import * as recordApi from '@/shared/api/record';
import * as taskApi from '@/shared/api/task';
import { RecordsPage } from './RecordsPage';

vi.mock('@/shared/api/auth', () => ({
  getAuthToken: () => 'token-de-teste',
  getAuthSession: () => ({ usuario: { id: 10 } }),
}));

vi.mock('@/entities/project', () => ({
  useProjects: () => ({
    items: [
      { id: 1, code: 'RES-024' },
      { id: 2, code: 'COM-011' },
    ],
  }),
}));

vi.mock('@/shared/api/task', () => ({
  listTaskCategories: vi.fn(),
  listTasks: vi.fn(),
  listTaskPhases: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  updateTaskStatus: vi.fn(),
  deleteTask: vi.fn(),
  createSubtask: vi.fn(),
  toggleSubtaskCheck: vi.fn(),
  deleteSubtask: vi.fn(),
  assignTaskCollaborator: vi.fn(),
  unassignTaskCollaborator: vi.fn(),
  createTaskCategory: vi.fn(),
  listTaskPhaseAssociations: vi.fn(),
  createTaskPhaseAssociation: vi.fn(),
  deleteTaskPhaseAssociation: vi.fn(),
}));

vi.mock('@/shared/api/priority', () => ({
  listPriorities: vi.fn(),
  createPriority: vi.fn(),
}));

vi.mock('@/shared/api/project', () => ({
  listProjects: vi.fn(),
}));

vi.mock('@/shared/api/record', () => ({
  listRecords: vi.fn(),
  createRecord: vi.fn(),
  updateRecord: vi.fn(),
  deleteRecord: vi.fn(),
}));

vi.mock('@/shared/api/collaborator', () => ({
  listCollaborators: vi.fn(),
}));

const BASE_TASKS = [
  {
    id: 100,
    nome: 'Revisar planta elétrica',
    projetoId: 1,
    categoriaId: 1,
    fkTarefaFase: 1,
    colaboradorId: 10,
    status: 'Em andamento',
    prioridade: 'Alta',
    dataInicioPrev: '2026-11-01T00:00:00',
    dataFimPrev: '2026-11-10T00:00:00',
  },
  {
    id: 101,
    nome: 'Orçamento executivo',
    projetoId: 2,
    categoriaId: 1,
    fkTarefaFase: 1,
    colaboradorId: 10,
    status: 'Pendente',
    prioridade: 'Média',
    dataInicioPrev: '2026-11-02T00:00:00',
    dataFimPrev: '2026-11-12T00:00:00',
  },
];

const renderPage = () =>
  render(
    <MemoryRouter>
      <TasksProvider>
        <RecordsPage />
      </TasksProvider>
    </MemoryRouter>,
  );

describe('RecordsPage — botão Recarregar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    taskApi.listTaskCategories.mockResolvedValue([{ id: 1, nome: 'Projeto' }]);
    taskApi.listTaskPhases.mockResolvedValue([{ id: 1, nome: 'Executivo' }]);
    priorityApi.listPriorities.mockResolvedValue([{ id: 1, nome: 'Alta' }]);
    projectApi.listProjects.mockResolvedValue([
      { id: 1, codigo: 'RES-024' },
      { id: 2, codigo: 'COM-011' },
    ]);
    collaboratorApi.listCollaborators.mockResolvedValue([
      { id: 10, nome: 'Beatriz', sobrenome: 'Martins' },
    ]);
    taskApi.listTasks.mockResolvedValue(BASE_TASKS);
  });

  it('exibe o botão Recarregar no cabeçalho no padrão das demais abas e atualiza os registros', async () => {
    recordApi.listRecords
      .mockResolvedValueOnce([
        {
          id: 1,
          tarefaId: 100,
          colaboradorId: 10,
          colaboradorNome: 'Beatriz Martins',
          inicio: '2026-11-10T09:00:00',
          fim: '2026-11-10T11:30:00',
          descricao: 'Revisão inicial',
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 1,
          tarefaId: 100,
          colaboradorId: 10,
          colaboradorNome: 'Beatriz Martins',
          inicio: '2026-11-10T09:00:00',
          fim: '2026-11-10T11:30:00',
          descricao: 'Revisão inicial',
        },
        {
          id: 2,
          tarefaId: 101,
          colaboradorId: 10,
          colaboradorNome: 'Beatriz Martins',
          inicio: '2026-11-11T14:00:00',
          fim: '2026-11-11T16:00:00',
          descricao: 'Planilha revisada',
        },
      ]);

    renderPage();

    expect(await screen.findByText('Revisar planta elétrica')).toBeInTheDocument();

    const header = document.querySelector('.page-header');
    const reloadButton = within(header).getByRole('button', { name: 'Recarregar' });
    expect(reloadButton).toHaveClass('btn', 'btn-ghost');
    expect(within(header).getByRole('button', { name: '+ Adicionar Registro' })).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: 'Filtrar' })).toBeInTheDocument();

    fireEvent.click(reloadButton);

    expect(await screen.findByText('Orçamento executivo')).toBeInTheDocument();
    expect(recordApi.listRecords).toHaveBeenCalledTimes(2);
    expect(taskApi.listTasks).toHaveBeenCalledTimes(2);
  });

  it('preserva busca, filtro e card expandido ao recarregar e inclui projetos novos no filtro', async () => {
    projectApi.listProjects
      .mockResolvedValueOnce([
        { id: 1, codigo: 'RES-024' },
        { id: 2, codigo: 'COM-011' },
      ])
      .mockResolvedValueOnce([
        { id: 1, codigo: 'RES-024' },
        { id: 2, codigo: 'COM-011' },
        { id: 3, codigo: 'INT-099' },
      ]);
    taskApi.listTasks
      .mockResolvedValueOnce(BASE_TASKS)
      .mockResolvedValueOnce([
        ...BASE_TASKS,
        {
          id: 102,
          nome: 'Detalhamento marcenaria',
          projetoId: 3,
          categoriaId: 1,
          fkTarefaFase: 1,
          colaboradorId: 10,
          status: 'Em andamento',
          prioridade: 'Alta',
          dataInicioPrev: '2026-11-05T00:00:00',
          dataFimPrev: '2026-11-15T00:00:00',
        },
      ]);
    recordApi.listRecords
      .mockResolvedValueOnce([
        {
          id: 1,
          tarefaId: 100,
          colaboradorId: 10,
          colaboradorNome: 'Beatriz Martins',
          inicio: '2026-11-10T09:00:00',
          fim: '2026-11-10T11:00:00',
          descricao: 'Descrição v1',
        },
        {
          id: 2,
          tarefaId: 101,
          colaboradorId: 10,
          colaboradorNome: 'Beatriz Martins',
          inicio: '2026-11-11T10:00:00',
          fim: '2026-11-11T12:00:00',
          descricao: 'Outro registro',
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 1,
          tarefaId: 100,
          colaboradorId: 10,
          colaboradorNome: 'Beatriz Martins',
          inicio: '2026-11-10T09:00:00',
          fim: '2026-11-10T11:00:00',
          descricao: 'Descrição v2',
        },
        {
          id: 3,
          tarefaId: 102,
          colaboradorId: 10,
          colaboradorNome: 'Beatriz Martins',
          inicio: '2026-11-12T10:00:00',
          fim: '2026-11-12T11:00:00',
          descricao: 'Novo projeto',
        },
      ]);

    renderPage();
    expect(await screen.findByText('Revisar planta elétrica')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Filtrar' }));
    fireEvent.change(screen.getByPlaceholderText('Buscar em registros'), {
      target: { value: 'planta' },
    });

    expect(screen.getByText('Revisar planta elétrica')).toBeInTheDocument();
    expect(screen.queryByText('Orçamento executivo')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Ver mais/i }));
    expect(screen.getByText('Descrição v1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Recarregar' }));

    expect(await screen.findByText('Descrição v2')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Buscar em registros')).toHaveValue('planta');

    // Novo código de projeto presente nos registros recarregados aparece no filtro de Projeto
    fireEvent.click(screen.getByRole('button', { name: /^Projeto / }));
    const group = screen.getByRole('group', { name: 'Projeto' });
    expect(within(group).getByRole('checkbox', { name: 'INT-099' })).toBeInTheDocument();
  });

  it('evita chamadas duplicadas quando Recarregar é clicado múltiplas vezes durante uma requisição', async () => {
    let resolveRecords;
    recordApi.listRecords
      .mockResolvedValueOnce([
        {
          id: 1,
          tarefaId: 100,
          colaboradorId: 10,
          colaboradorNome: 'Beatriz Martins',
          inicio: '2026-11-10T09:00:00',
          fim: '2026-11-10T11:00:00',
          descricao: 'Inicial',
        },
      ])
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveRecords = resolve;
          }),
      );

    renderPage();
    expect(await screen.findByText('Revisar planta elétrica')).toBeInTheDocument();

    const reloadButton = screen.getByRole('button', { name: 'Recarregar' });
    fireEvent.click(reloadButton);
    fireEvent.click(reloadButton);
    fireEvent.click(reloadButton);

    await waitFor(() => expect(recordApi.listRecords).toHaveBeenCalledTimes(2));

    resolveRecords([
      {
        id: 2,
        tarefaId: 101,
        colaboradorId: 10,
        colaboradorNome: 'Beatriz Martins',
        inicio: '2026-11-11T14:00:00',
        fim: '2026-11-11T16:00:00',
        descricao: 'Atualizado',
      },
    ]);

    expect(await screen.findByText('Orçamento executivo')).toBeInTheDocument();
    expect(recordApi.listRecords).toHaveBeenCalledTimes(2);
  });

  it('mantém fluxo de criação no modal funcionando e trata erro/estado vazio corretamente', async () => {
    recordApi.listRecords.mockResolvedValue([]);
    recordApi.createRecord.mockResolvedValue({
      id: 99,
      tarefaId: 100,
      colaboradorId: 10,
      colaboradorNome: 'Beatriz Martins',
      inicio: '2026-11-15T09:00:00',
      fim: '2026-11-15T10:30:00',
      descricao: 'Levantamento',
    });

    renderPage();
    expect(await screen.findByText('Nenhum registro de tempo encontrado.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Adicionar Registro' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Tarefa'), { target: { value: '100' } });
    fireEvent.change(within(dialog).getByLabelText('Início'), {
      target: { value: '2026-11-15T09:00' },
    });
    fireEvent.change(within(dialog).getByLabelText('Fim'), {
      target: { value: '2026-11-15T10:30' },
    });
    fireEvent.change(within(dialog).getByLabelText('Descrição'), {
      target: { value: 'Levantamento' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar registro' }));

    expect(await screen.findByText('Revisar planta elétrica')).toBeInTheDocument();
    expect(screen.getByText('1,5 h')).toBeInTheDocument();
  });

  it('exibe mensagem de erro quando falha sem registros e preserva registros carregados se recarregamento posterior falhar', async () => {
    taskApi.listTaskCategories
      .mockRejectedValueOnce(new Error('Servidor indisponível'))
      .mockResolvedValue([{ id: 1, nome: 'Projeto' }]);
    recordApi.listRecords
      .mockResolvedValueOnce([
        {
          id: 1,
          tarefaId: 100,
          colaboradorId: 10,
          colaboradorNome: 'Beatriz Martins',
          inicio: '2026-11-10T09:00:00',
          fim: '2026-11-10T11:00:00',
          descricao: 'Salvo',
        },
      ])
      .mockRejectedValueOnce(new Error('Timeout'));

    renderPage();
    expect(
      await screen.findByText(/Não foi possível carregar dados de tarefas: Servidor indisponível/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Recarregar' }));
    expect(await screen.findByText('Revisar planta elétrica')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Recarregar' }));
    await waitFor(() => expect(recordApi.listRecords).toHaveBeenCalledTimes(2));
    expect(screen.getByText('Revisar planta elétrica')).toBeInTheDocument();
  });
});
