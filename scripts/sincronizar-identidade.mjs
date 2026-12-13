// Execute em checkouts irmãos. Copia apenas os recursos públicos da identidade v1.
import { copyFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const origem = join(raiz, 'assets/v1');
const destinos = [
  ['.', 'frente'], ['../website', 'frente'], ['../selecao', 'frente'],
  ['../membro', 'gestao'], ['../studio/public', 'gestao'], ['../projects/public', 'gestao'],
  ['../docs/web/public', 'gestao'], ['../broadcast-software/web/public', 'gestao'],
  ['../broadcast-software/web/desktop-public', 'desktop'],
];
const assinaturas = {
  '../membro': 'soma',
  '../studio/public': 'studio',
  '../broadcast-software/web/public': 'broadcaster',
  '../broadcast-software/web/desktop-public': 'broadcaster',
};
const conferir = process.argv.includes('--check');
for (const [pasta, perfil] of destinos) {
  const destino = resolve(raiz, pasta, 'identidade/v1');
  const arquivos = perfil === 'desktop' ? [] : readdirSync(join(origem, perfil)).map(nome => [join(origem, perfil, nome), nome]);
  if (pasta !== '../selecao') {
    for (const nome of ['identity.css', 'logo.svg', 'nro-letra.woff2', 'nro-serif.woff2']) arquivos.push([join(origem, nome), nome]);
  }
  const assinatura = assinaturas[pasta];
  if (assinatura) {
    arquivos.push([join(origem, 'assinaturas.css'), 'assinaturas.css']);
    for (const eixo of ['linha', 'coluna']) {
      const nome = assinatura + '-' + eixo + '-fundo-claro.svg';
      arquivos.push([join(origem, assinatura, nome), nome]);
    }
  }
  if (pasta === '../website') arquivos.push([join(raiz,'assets/logo-imagotipo-white.svg'), 'logo-claro.svg']);
  if (!conferir) mkdirSync(destino, { recursive: true });
  for (const [de, nome] of arquivos) {
    const para = join(destino, nome);
    if (!conferir) copyFileSync(de, para);
    else if (!readFileSync(de).equals(readFileSync(para))) throw new Error('Cópia divergente: ' + para);
  }
}

const android = resolve(raiz, '../broadcast-software/android/app/src/main/res/font/nro_serif.ttf');
const corpo = join(origem, 'nro-serif.ttf');
if (conferir) {
  if (!readFileSync(corpo).equals(readFileSync(android))) throw new Error('Cópia divergente: ' + android);
} else copyFileSync(corpo, android);
