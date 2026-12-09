# Inventário de identidade e acesso

Levantamento dos checkouts. Os nomes da coluna domínio, exceto a raiz e os ambientes locais, são subdomínios de neurodynamics.dev. Os nomes de repositório correspondem às pastas do workspace.

| Plataforma e repositório | Domínio | Stack e entrada atual | Marca e favicon atuais | Rodapé | Perfil |
|---|---|---|---|---|---|
| Institucional · website | neurodynamics.dev | HTML/JS, público, edição no SOMA | casca do design system, favicon.png | casca multilíngue | Frente |
| Manual · brand | brand | HTML gerado com Node, público | imagotipo branco e tag Brand, favicon.png | casca do manual | Frente |
| Seleção · selecao | selecao | HTML/JS, inscrição pública, acompanhamento por protocolo e e-mail | cabeçalho do processo seletivo, favicon.png | casca pública | Frente |
| Portal do Membro · membro | membro | HTML/JS, Supabase Auth | imagotipo e marca compacta, favicon.png e ícones PWA | ajuda, conta e rede da equipe | Gestão |
| Studio · studio | studio | Vite/TS, Supabase Auth | imagotipo e marca compacta, favicon.png | sem rodapé global no index | Gestão |
| Broadcaster · broadcast-software | celular na LAN, Electron local | Kotlin/Compose, React/Vite, Electron. PIN do celular, conexão confiável por cabo, conta SOMA opcional para identificar operador | símbolo isolado nas entradas, icon.svg no controle e estúdio | doca de ações no controle | Gestão |
| Projects · projects | projects | React/Vite, Supabase Auth | imagotipo e nome, favicon.png | navegação na lateral | Gestão |
| Docs · docs | local, sem CNAME | React/Vite, API simulada, alternância de pessoa na demonstração | marca na lateral, SVG quadrado | navegação na lateral | Gestão, protótipo |
| Validador · authenticator | auth | HTML/JS, RPC pública doc_validar | imagotipo preto remoto, referência a favicon.png ausente no checkout | institucional | Serviço público retrô |
| Consulta · patrimonio | patrimonio | HTML/JS, RPC pública patrimonio_consultar | imagotipo preto, sem link de favicon no index | institucional | Serviço público retrô |
| OncoLink · oncolink | oncolink | HTML/JS/PWA, demonstração com dados fictícios | marca própria, favicon.ico e SVG | específico do produto | Externo |
| Cintila · cintila | sem CNAME | somente README | sem interface | sem interface | Indeterminado |

O código dos clientes identifica rxzmkyjttzzpwtodqkve como banco compartilhado do SOMA. A lista administrativa de projetos, os nomes nro-pessoal e avisos-abbott e as contas existentes dependem de acesso ao Supabase. O validador de documentos e o patrimônio não participam do login. O PIN do Broadcaster autoriza controle físico local e tem função distinta da identificação de membro.

Base do institucional conferida com refs/heads/main em aa8ee3ac. O site usa os papéis de cor e as famílias Archivo e Instrument Sans de ds/tokens.css. O pacote local versionado mantém a interface disponível no celular do evento, no Electron e nos sites estáticos, inclusive quando o domínio brand está indisponível.
