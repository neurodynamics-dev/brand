/* Finge o banco e a conta: os auditores chamam isto antes de abrir cada tela, sem rede e sem produção.
   Só nomes inventados. Exemplos completos: membro/testes/stub-supabase.js e projects/e2e/mock.ts. */
const HOJE = '2026-12-04T12:00:00Z';
const TABELAS = { /* membros: [{ registro: 1, nome: 'Ana Lima' }] */ };
const FUNCOES = { /* meu_perfil: { registro: 1, nome: 'Ana Lima', papel: 'admin' } */ };

export async function preparar(page, { tema }) {
  await page.clock.setFixedTime(new Date(HOJE));
  await page.addInitScript(t => { localStorage.setItem('nd.tema', t); /* a sessão falsa entra aqui, na chave que o sistema lê */ }, tema);
  await page.route(/^https:\/\/[\w-]+\.supabase\.co\//, r => {
    const [, tipo, nome] = r.request().url().match(/\/rest\/v1\/(rpc\/)?(\w+)/) || [];
    return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: (tipo ? FUNCOES[nome] : TABELAS[nome]) ?? (nome && !tipo ? [] : {}) });
  });
}
