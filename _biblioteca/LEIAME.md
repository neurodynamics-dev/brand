# NRO UI

Os blocos que montam as plataformas internas da NeuroDynamics: SOMA, Projects e as próximas. Um CSS, um JavaScript, sem dependência e sem build no sistema que usa.

A pasta começa com `_` para o GitHub Pages não a publicar. O site da marca não a mostra; o repositório, sim.

## O que há aqui

| Pasta | O que é |
|---|---|
| `fonte/` | Onde se edita. Seis folhas em ordem de camada, `ui.js` e um par `.css` e `.js` por bloco grande em `blocos/` |
| `icones/` | O conjunto de ícones, com gerador e licença |
| `fontes/`, `marca/` | As letras e as assinaturas |
| `dist/` | O que os sistemas recebem. É gerado: não edite |
| `proposta-marca/` | A mesma lógica aplicada a cartaz, apresentação, crachá, relatório, post e e-mail |
| `guardado/` | O que saiu de uso e não existe em outro lugar |

## Mudar um bloco

1. Edite `fonte/`.
2. Na raiz de `brand`, leve aos sistemas, com `membro/` e `projects/` ao lado:

```bash
node scripts/distribuir-biblioteca.mjs
```

3. Confira a página viva, `#/interface` no SOMA: ela é desenhada pelo próprio código que as telas usam.
4. Passe os auditores (`scripts/auditoria/LEIAME.md`).

`node scripts/distribuir-biblioteca.mjs --check` acusa uma cópia de `ui/` diferente da daqui. Rode antes de juntar.

## Usar num sistema

```html
<link rel="stylesheet" href="ui/nro-ui.css">
<script src="ui/nro-ui.js" defer></script>
```

- `UI.*` devolve HTML: `UI.cab`, `UI.lista`, `UI.linha`, `UI.pares`, `UI.caminho`, `UI.metricas`, `UI.vazio`, `UI.selo`.
- `NRO.*` faz acontecer: `NRO.menu`, `NRO.janela`, `NRO.folha`, `NRO.busca`, `NRO.tema`, `NRO.base`.
- O CSS próprio de uma tela entra na camada `telas` e só arruma o que é daquela tela.

Com React, as classes são as mesmas. O componente devolve o mesmo HTML.

## As regras em uma página

1. **Três planos.** `--fundo` é a mesa, `--superficie` é um assunto, `--miolo` é um grupo dentro dele. Nunca superfície dentro de superfície.
2. **Um espaço.** `--vao` (12 px) entre superfícies. Na mesma fileira, mesma altura.
3. **Cor por função.** `--marca` (Cortex) age, `--acento` (Axon) aponta, `--destaque` (Synapse) chama ou confirma.
4. **Cor por assunto.** `UI.quadro(icone)` já traz a família certa: Íon na agenda, Retina em atividades, Nexo em acessos.
5. **Uma `.luz` por tela**, na pergunta principal. Lista e formulário passam sem ela.
6. **Cheio aconteceu, hachurado falta.** Em etapa, gráfico e reserva.
7. **Todo estado diz com quem está** e desde quando.
8. **Todo fim tem próximo passo.** Vazio, erro e sucesso.

9. **Quatro cantos.** 14, 10, 8 e 5 px (`--raio-g`, `--raio-m`, `--raio`, `--raio-p`). Pílula só em `UI.escolhas({ varias:true })`, como grupos de acesso.
10. **A onda é uma conta.** `UI.onda` enche até a proporção certa e a conta vai escrita ao lado. Sem total, não há onda. É a linha de onda da marca com um serviço.

## Ligação com a marca

As cores são as do manual, sem tom novo nas famílias. O que a biblioteca acrescenta é a função de cada uma e o campo de cor com luz e pontos, mostrado em `proposta-marca/`. Se a proposta for aceita, estas partes do manual mudam:

- o Synapse deixa de ser o botão principal da interface e passa ao que chama e confirma;
- os cantos passam a quatro medidas: 14 px na superfície, 10 no recorte, 8 no que se aperta e 5 na etiqueta. A pílula fica só na escolha entre várias opções;
- rótulos em caixa alta com espaço aberto saem da interface;
- a grade e as linhas de onda dos cartazes e do crachá passam a pontos.
