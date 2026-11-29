export const E2E_LOGIN_EMAIL = process.env.E2E_LOGIN_EMAIL ?? 'teste@faisca.com';
export const E2E_LOGIN_PASSWORD = process.env.E2E_LOGIN_PASSWORD ?? '123456';
export const E2E_API_BASE_URL = process.env.E2E_API_BASE_URL ?? process.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api';

const AUTH_STORAGE_KEY = 'faisca.auth.session';

export async function getDefaultSession(request) {
  const response = await request.post(`${E2E_API_BASE_URL}/auth/login`, {
    data: {
      email: E2E_LOGIN_EMAIL,
      senha: E2E_LOGIN_PASSWORD,
    },
  });

  if (!response.ok()) {
    throw new Error(`Falha ao autenticar no backend para os testes E2E (status ${response.status()}).`);
  }

  return response.json();
}

export async function loginAsDefaultUser(page) {
  const session = await getDefaultSession(page.request);

  await page.addInitScript(
    ({ key, value }) => {
      window.localStorage.setItem(key, JSON.stringify(value));
    },
    { key: AUTH_STORAGE_KEY, value: session },
  );

  await page.goto('/dashboard');
}
