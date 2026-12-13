# Primeira rodada de navegação

O recorte desta rodada cobre o início do SOMA, a navegação e a busca do Studio e o estúdio do computador do Broadcaster. A seleção de tarefas vem dos menus, rotas e controles existentes. A frequência de uso pela equipe ainda não foi medida.

| Plataforma | Percursos levantados | Dificuldade encontrada e mudança |
|---|---|---|
| SOMA | Abrir agenda, conferir presença, acompanhar pedidos, achar certificados, ver avisos, consultar pendências, ver a semana e abrir tarefas | A agenda e três destinos internos agora ficam no início, antes dos avisos. A lista de pendências, o calendário e as tarefas continuam abaixo. A conta restrita tem um início próprio. |
| Studio | Abrir quadro, calendário, ideias, criação, modelos, prévia do feed, publicados, avaliação de imagens e integrações | A busca reconhecia as telas principais. Passou a oferecer também os destinos dos submenus, com o nome da seção para distinguir os resultados. O menu separa planejamento, criação e resultados. Voltar à página atualiza o título, e fechar a busca devolve o foco. |
| Broadcaster | Monitorar programa, escolher cena, abrir controle manual, mudar tela de espera, ajustar áudio, consultar live, ver participantes e configurar celular | Os painéis formavam uma página longa. Direção reúne cenas e controles da imagem. Transmissão reúne áudio e live. Equipamento reúne celular, participantes e arquivos. Cada área tem endereço próprio. Os painéis continuam montados durante a troca para preservar as prévias e as edições em curso. |

## Percursos e verificações

- **SOMA.** Partindo do início no desktop com o menu expandido e o submenu fechado, o caminho pelo menu para Presença, Meus pedidos ou Meus certificados exige abrir o submenu e escolher o item (2 ações). Os novos links levam direto (1). A agenda continua a 1 ação no desktop e também fica a 1 toque no início do celular. O teste percorreu os quatro destinos e usou Voltar. No início a 320 px, o excesso horizontal medido caiu de 28 px para zero.
- **Studio.** Configurações → Integrações continua disponível. A busca antes oferecia apenas Configurações entre esses dois destinos; agora permite digitar “Integrações” e abrir diretamente com Enter. A mesma indexação cobre Avaliação, Galeria e os demais subitens. Quadro, calendário e criação mantêm seu acesso de um clique pelo menu aberto.
- **Broadcaster.** Em 1440 × 830, Áudio e Live e OBS começavam a 2.318 px do topo da janela. Um clique em Transmissão coloca ambos a 241 px do topo, na mesma linha do monitor. Antes, exigiam rolagem, sem clique. No celular os controles são empilhados. O teste abriu as três áreas pelo teclado, voltou pelo histórico e recarregou a área escolhida.
- **Auth.** A Janela ganhou uma superfície mais clara nos campos. A Bancada ganhou um contorno mais escuro. O contraste entre borda e preenchimento é 6,63:1 na Janela e 9,17:1 na Bancada. E-mail, senha, mostrar senha e envio de demonstração foram exercitados nas duas propostas.

Os cenários de membro e Studio usaram as bases simuladas dos próprios repositórios. O Broadcaster usou o simulador local. A interface de controle em um aparelho físico e a operação em transmissão real ainda precisam de validação. As três interfaces foram conferidas em 320, 390, 1440 e 1920 px. A NRO Letra aprovada foi sincronizada também nas cópias do site, Projects e Docs. A decisão sobre o desenho das páginas dessas plataformas fica para a rodada correspondente.

## Tipografia, cantos e medidores de áudio

A NRO Serif substitui a Instrument Sans no texto das interfaces desta rodada. Os contornos originais cobrem 293 caracteres e os pesos de 400 a 700. A prova permite digitar uma frase e variar o peso. A conferência no navegador verificou a fonte efetivamente renderizada no site, Brand, proposta de Auth, SOMA, Studio, Broadcaster, Projects e Docs, incluindo a largura de 320 px. O Android recebeu o arquivo TrueType. A compilação nativa ficou pendente porque o download do Gradle não estava disponível. [Abrir a prova](propostas/serif/index.html)

O raio compartilhado de 4 px vem dos campos do login e se aplica a imagens, contornos e painéis. No Broadcaster, os medidores de áudio usam traços e mantêm o indicador de pico separado. A verificação com áudio simulado cobriu silêncio e níveis distintos nos canais esquerdo e direito.

## PRs em rascunho

[Auth e ativos compartilhados](https://github.com/neurodynamics-dev/brand/pull/36) · [SOMA](https://github.com/neurodynamics-dev/membro/pull/83) · [Studio](https://github.com/matheusmarcondes1/studio/pull/3) · [Broadcaster](https://github.com/matheusmarcondes1/broadcast-software/pull/4) · [Site](https://github.com/neurodynamics-dev/website/pull/19) · [Projects](https://github.com/neurodynamics-dev/projects/pull/3) · [Docs](https://github.com/neurodynamics-dev/docs/pull/2).
