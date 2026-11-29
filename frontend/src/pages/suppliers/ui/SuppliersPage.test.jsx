import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SuppliersProvider } from '@/entities/supplier';
import * as supplierApi from '@/shared/api/supplier';
import { SuppliersPage } from './SuppliersPage';

vi.mock('@/shared/api/auth', () => ({ getAuthToken: () => 'token-de-teste' }));
vi.mock('@/shared/api/supplier', () => ({
  listSuppliers: vi.fn(),
  listSupplierCategories: vi.fn(),
  getSupplier: vi.fn(),
  createSupplier: vi.fn(),
  updateSupplier: vi.fn(),
  deleteSupplier: vi.fn(),
  createSupplierCategory: vi.fn(),
  updateSupplierCategory: vi.fn(),
  deleteSupplierCategory: vi.fn(),
  listSupplierContacts: vi.fn(),
  createSupplierContact: vi.fn(),
  updateSupplierContact: vi.fn(),
  deleteSupplierContact: vi.fn(),
  listSupplierProjects: vi.fn(),
  linkSupplierProject: vi.fn(),
  updateSupplierProject: vi.fn(),
  unlinkSupplierProject: vi.fn(),
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <SuppliersProvider>
        <SuppliersPage />
      </SuppliersProvider>
    </MemoryRouter>,
  );

describe('SuppliersPage — botão Recarregar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supplierApi.listSupplierCategories.mockResolvedValue([
      { id: 1, nome: 'Marcenaria' },
      { id: 2, nome: 'Iluminação' },
    ]);
  });

  it('exibe o botão Recarregar no cabeçalho no mesmo padrão visual e recarrega fornecedores', async () => {
    supplierApi.listSuppliers
      .mockResolvedValueOnce([
        {
          id: 1,
          nome: 'Madeira Viva',
          category: 'Marcenaria',
          cidade: 'São Paulo',
          phone: '(11) 99999-0001',
          email: 'contato@madeiraviva.com.br',
          projects: 'RES-024',
          observacao: 'Entrega rápida',
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 1,
          nome: 'Madeira Viva',
          category: 'Marcenaria',
          cidade: 'São Paulo',
          phone: '(11) 99999-0001',
          email: 'contato@madeiraviva.com.br',
          projects: 'RES-024',
          observacao: 'Entrega rápida',
        },
        {
          id: 2,
          nome: 'Lume Iluminação',
          category: 'Iluminação',
          cidade: 'Campinas',
          phone: '(19) 98888-0002',
          email: 'vendas@lume.com.br',
          projects: 'COM-011',
          observacao: '',
        },
      ]);

    renderPage();

    expect(await screen.findByText('Madeira Viva')).toBeInTheDocument();

    const header = document.querySelector('.page-header');
    const reloadButton = within(header).getByRole('button', { name: 'Recarregar' });
    expect(reloadButton).toHaveClass('btn', 'btn-ghost');
    expect(within(header).getByRole('button', { name: '+ Adicionar Fornecedor' })).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: 'Filtrar' })).toBeInTheDocument();

    fireEvent.click(reloadButton);

    expect(await screen.findByText('Lume Iluminação')).toBeInTheDocument();
    expect(supplierApi.listSuppliers).toHaveBeenCalledTimes(2);
    expect(supplierApi.listSupplierCategories).toHaveBeenCalledTimes(2);
  });

  it('preserva busca, filtros ativos e item expandido ao recarregar', async () => {
    const initial = [
      {
        id: 1,
        nome: 'Madeira Viva',
        category: 'Marcenaria',
        cidade: 'São Paulo',
        phone: '(11) 99999-0001',
        email: 'contato@madeiraviva.com.br',
        projects: 'RES-024',
        observacao: 'Obs inicial',
      },
      {
        id: 2,
        nome: 'Lume Iluminação',
        category: 'Iluminação',
        cidade: 'Campinas',
        phone: '(19) 98888-0002',
        email: 'vendas@lume.com.br',
        projects: 'COM-011',
        observacao: 'Obs lume',
      },
    ];
    const updated = [
      { ...initial[0], observacao: 'Obs atualizada' },
      initial[1],
    ];

    supplierApi.listSuppliers.mockResolvedValueOnce(initial).mockResolvedValueOnce(updated);

    renderPage();
    expect(await screen.findByText('Madeira Viva')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Filtrar' }));
    fireEvent.change(screen.getByPlaceholderText('Buscar em fornecedores'), {
      target: { value: 'Madeira' },
    });

    expect(screen.getByText('Madeira Viva')).toBeInTheDocument();
    expect(screen.queryByText('Lume Iluminação')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Ver mais/i }));
    expect(screen.getByText('Obs inicial')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Recarregar' }));

    expect(await screen.findByText('Obs atualizada')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Buscar em fornecedores')).toHaveValue('Madeira');
    expect(screen.queryByText('Lume Iluminação')).toBeNull();
  });

  it('evita requisições duplicadas em cliques consecutivos enquanto um recarregamento está em andamento', async () => {
    let resolveReload;
    supplierApi.listSuppliers
      .mockResolvedValueOnce([
        {
          id: 1,
          nome: 'Madeira Viva',
          category: 'Marcenaria',
          cidade: 'São Paulo',
          phone: '(11) 99999-0001',
          email: 'contato@madeiraviva.com.br',
          projects: '',
          observacao: '',
        },
      ])
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveReload = resolve;
          }),
      );

    renderPage();
    expect(await screen.findByText('Madeira Viva')).toBeInTheDocument();

    const reloadButton = screen.getByRole('button', { name: 'Recarregar' });
    fireEvent.click(reloadButton);
    fireEvent.click(reloadButton);
    fireEvent.click(reloadButton);

    expect(supplierApi.listSuppliers).toHaveBeenCalledTimes(2);

    resolveReload([
      {
        id: 1,
        nome: 'Madeira Viva Atualizada',
        category: 'Marcenaria',
        cidade: 'São Paulo',
        phone: '(11) 99999-0001',
        email: 'contato@madeiraviva.com.br',
        projects: '',
        observacao: '',
      },
    ]);

    expect(await screen.findByText('Madeira Viva Atualizada')).toBeInTheDocument();
  });

  it('exibe mensagem de erro quando falha sem itens e preserva lista carregada se recarregamento posterior falhar', async () => {
    supplierApi.listSuppliers
      .mockRejectedValueOnce(new Error('Falha de rede'))
      .mockResolvedValueOnce([
        {
          id: 1,
          nome: 'Madeira Viva',
          category: 'Marcenaria',
          cidade: 'São Paulo',
          phone: '(11) 99999-0001',
          email: 'contato@madeiraviva.com.br',
          projects: '',
          observacao: '',
        },
      ])
      .mockRejectedValueOnce(new Error('Erro temporário'));

    renderPage();
    expect(await screen.findByText('Não foi possível carregar os fornecedores.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Recarregar' }));
    expect(await screen.findByText('Madeira Viva')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Recarregar' }));
    await waitFor(() => expect(supplierApi.listSuppliers).toHaveBeenCalledTimes(3));
    expect(screen.getByText('Madeira Viva')).toBeInTheDocument();
  });
});
