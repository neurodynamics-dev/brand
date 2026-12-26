# Arquitetura proposta

Proposta para a Fase 2 validar com protótipo. Nada aqui está implementado.

## O problema a resolver

O portal é HTML e JavaScript sem build. O Projects é React. Hoje os dois recebem o mesmo CSS e escrevem o comportamento cada um à sua maneira: há duas janelas modais, dois avisos, dois seletores e dois conjuntos de ícones.

## Camadas

```
tokens          valores        --cortex-dark, --s4
  papéis        intenção       --texto, --superficie, --linha
    primitivos  uma função     Botão, Campo, Ícone, Marca de estado
      compostos primitivos     Barra de filtros, Cartão de tarefa, Janela
        padrões compostos      Lista, Objeto, Fluxo, Painel
          telas                Quadro de pessoal, Cronograma
```

Cada camada usa só a de baixo. Uma tela nunca lê um valor bruto. Um primitivo nunca conhece um composto.

## Orientação a objetos, na prática

| Conceito | Regra | Exemplo |
|---|---|---|
| Classe | Uma família, um arquivo, um nome | `Botao` |
| Encapsulamento | O que não está na ficha é interno. Tela não reestiliza | Nada de `.minha-tela .btn` |
| Atributos | Variação é valor de uma lista fechada, não classe nova | `variante="principal"`, `tamanho="compacto"` |
| Composição antes de herança | Elemento complexo é montado com outros prontos | A Janela recebe Botões |
| Herança | Só para comportamento comum | Tudo que flutua herda abrir, fechar e devolver o foco |
| Polimorfismo | Mesma interface, conteúdos diferentes | Estado usa a mesma marca em tarefa, risco e pedido |
| Aberto e fechado | Precisa de algo novo? Propõe variante, não copia | Ciclo em [qualidade](qualidade.md) |

## Forma de entrega

**Recomendação: CSS em camadas (`@layer`) com elementos customizados, sem shadow DOM.**

- O visual é CSS puro. Funciona antes do JavaScript e serve aos sites estáticos.
- O comportamento é escrito uma vez, em elementos como `<nro-janela>`, sobre `<dialog>` e popover nativos.
- O portal usa a tag direto. O React 19 também aceita elementos customizados, e uma camada fina de tipos cobre o Projects.

| Alternativa | Por que não |
|---|---|
| Biblioteca React | O portal teria de ser reescrito antes de receber o visual |
| Só CSS, como hoje | O comportamento continua duplicado, e é nele que está boa parte das falhas de acessibilidade |
| Web Components com shadow DOM | Complica o estilo, os formulários e os testes que já existem |

**O que o protótipo precisa provar:** janela, seletor e campo funcionando no portal e no Projects com o mesmo arquivo, sem quebrar os testes atuais.

## Migração sem parar os sistemas

1. A versão nova convive com a atual, numa camada própria.
2. As classes atuais (`.btn`, `.fld`, `.pill`) viram apelidos. São mais de mil usos só de `.btn`.
3. Troca tela a tela, começando pelas piloto. Cada PR mostra antes e depois e a medida do inventário.
4. O apelido sai quando o uso chega a zero.

## Versão e distribuição

Versionamento semântico, com registro de mudanças. A distribuição por `distribuir.mjs` continua, e a conferência passa a rodar no CI: hoje a cópia do portal está em 3.0.0 e as do site e do Projects, em 3.0.1, sem que nada avise.

## Acesso restrito

O pedido é uma biblioteca visível no site só com login. O GitHub Pages não tem controle de acesso e este repositório é público. Um login em JavaScript esconderia a página, mas não os arquivos.

| Opção | Como fica |
|---|---|
| **A. Repositório privado publicado atrás do login do SOMA (recomendada)** | Protege de fato. O código da biblioteca e a documentação ficam no privado; `brand` guarda só o manual público |
| B. Só a documentação restrita | Exemplos, telas e regras internas atrás do login. O código segue público, como o CSS de qualquer site |
| C. Login só na página | Não protege. Descartada |

Em qualquer opção, o CSS e o JavaScript que chegam ao navegador nos sites públicos podem ser lidos por quem visita.
