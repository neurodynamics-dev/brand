/* NRO · Ícones. Gerado por _biblioteca/icones/gerar.mjs a partir de svg/. Não edite aqui.
   175 ícones de 24 e 10 marcas de estado de 16 e 20. Parte do traço vem do Lucide (ISC) e do Feather (MIT): LICENCA.md.
     ic('caixa')   ic('caixa', { tamanho:24, titulo:'Caixa', classe:'g' })   ic('caixa', 'g')
     estadoIcone('aprovado')   estadoIcone('espera', { tamanho:20, titulo:'Em espera' }) */
(function (raiz) {
  'use strict';
  var I = {
    inicio:'<path d="M9 19.8H4.2V10.2L12 3.6l7.8 6.6v9.6H15v-6"/>',
    caixa:'<path d="M9 4.2H6.6L3 13.8v6h18v-6L17.4 4.2H15M3 13.8h4.8l1.8 2.4h4.8l1.8-2.4H21"/>',
    agenda:'<path d="M9 2.4v3H4.2v14.4h15.6V5.4H15v-3M4.2 10.2h15.6M15.15 15.15h.9v.9h-.9z"/>',
    atividades:'<path d="M19.8 12.6v7.2H4.2V4.2h10.2M8.4 10.8l3.6 3.6 9-9"/>',
    pedidos:'<path d="M18.6 8.4V3H5.4v17.4l3.3-2.4 3.3 2.4 3.3-2.4 3.3 2.4v-7.2M9 7.8h6M9 12.6h6"/>',
    pessoas:'<circle cx="9" cy="7.8" r="3.6"/><path d="M3 19.8v-.6c0-3.3 2.7-5.4 6-5.4s6 2.1 6 5.4v.6M15 4.5a3.6 3.6 0 0 1 0 6.6M17.4 14.4c2.2.8 3.6 2.6 3.6 4.8v.6"/>',
    acessos:'<path d="M11.8 12.2 20.4 3.6M15 9l3.6 3.6M18 6l2.4 2.4M11.8 12.2a5.2 5.2 0 1 0 1.5 3"/>',
    recursos:'<path d="M4.2 4.2h6v6h-6zM13.8 4.2h6v6h-6zM4.2 13.8h6v6h-6zM19.8 16.8a3 3 0 1 0-3 3"/>',
    projetos:'<path d="M16.2 5.4 12 3 4.2 7.5v9L12 21l7.8-4.5v-9L12 12v9M4.2 7.5 12 12"/>',
    gestao:'<path d="M5.64 19.56a9 9 0 1 1 12.72 0M11.4 13.8l5.4-5.4"/>',
    afastar:'<circle cx="10.2" cy="10.2" r="7.2"/><path d="M15.3 15.3l5.7 5.7M7.2 10.2h6"/>',
    agente:'<path d="M6.6 3h10.8v8.4H6.6zM10.2 6v2.4M13.8 6v2.4M4.2 20.4c0-4 3.1-6 7.8-6s7.8 2 7.8 6"/>',
    ajuda:'<circle cx="12" cy="12" r="9"/><path d="M9.3 9.6a2.7 2.7 0 1 1 4.2 2.2c-1 .7-1.5 1.1-1.5 2.2M11.55 16.35h.9v.9h-.9z"/>',
    ajustes:'<path d="M3 7.8h9M18 7.8h3M3 16.2h3M12 16.2h9"/><circle cx="15" cy="7.8" r="3"/><circle cx="9" cy="16.2" r="3"/>',
    alerta:'<path d="M12 3.6 21.3 19.8H2.7zM12 9v4.8M11.55 16.35h.9v.9h-.9z"/>',
    alvo:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.8"/><path d="M11.55 11.55h.9v.9h-.9z"/>',
    anexo:'<path d="M15.6 6.6l-7.7 7.8a2 2 0 0 0 2.8 2.8l7.7-7.8a3.9 3.9 0 1 0-5.5-5.5L5.2 11.7a5.8 5.8 0 1 0 8.2 8.2l6.6-6.8"/>',
    aparelhos:'<path d="M12 16.2H3v-12h15.6v4.2M7.2 19.8H12M15 11.4h6V21h-6z"/>',
    aparencia:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 7.8h7.8M12 12h9M12 16.2h7.8"/>',
    aproximar:'<circle cx="10.2" cy="10.2" r="7.2"/><path d="M15.3 15.3l5.7 5.7M10.2 7.2v6M7.2 10.2h6"/>',
    arquivar:'<path d="M3 4.2h18V9H3zM4.2 9v10.8h15.6V9M9.6 13.8h4.8"/>',
    arrastar:'<path d="M7.95 5.55h.9v.9h-.9zM15.15 5.55h.9v.9h-.9zM7.95 11.55h.9v.9h-.9zM15.15 11.55h.9v.9h-.9zM7.95 17.55h.9v.9h-.9zM15.15 17.55h.9v.9h-.9z"/>',
    assinatura:'<path d="M3 21h18M3.6 15c3.4-1.4 6.6-5 6.6-8.4 0-1.6-.8-2.4-1.8-2.4-1.8 0-2.6 3-2.6 5.7 0 3.3 1 5.1 2.6 5.1 2.4 0 2.6-3.6 4.4-3.6 1.6 0 .9 3 2.6 3 1.2 0 1.6-1.2 3-1.2H21"/>',
    atendimento:'<path d="M4.2 12h3.6v6H4.2zM16.2 12h3.6v6h-3.6zM4.2 12v-1.2a7.8 7.8 0 0 1 15.6 0V12M18 18v3h-4.8"/>',
    atualizar:'<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8.4M21 3v5.4h-5.4"/>',
    avancar:'<path d="M3 4.2h18M12.6 9H21M12.6 13.8H21M3 18.6h18M4.2 7.8l3.6 3.6L4.2 15"/>',
    baixar:'<path d="M12 3v12M6.6 9.6 12 15l5.4-5.4M4.2 19.8h15.6"/>',
    baixo:'<path d="M5.4 8.4 12 15l6.6-6.6"/>',
    bancada:'<path d="M3 13.8h18M5.4 13.8V21M18.6 13.8V21M5.4 13.8V4.2h13.2v9.6M7.8 9h2.4l1.2-2.4 1.8 4.8L14.4 9h1.8"/>',
    bandeira:'<path d="M5.4 21V4.2h13.8l-3 4.8 3 4.8H5.4"/>',
    biometria:'<path d="M12 11.4c0 3.6-.6 6.8-1.8 9.6M6.6 18.6c1.2-2.2 1.8-4.6 1.8-7.2a3.6 3.6 0 0 1 7.2 0c0 3.2-.5 6.2-1.4 9M4.2 14.7c.4-1 .6-2.1.6-3.3a7.2 7.2 0 0 1 14.4 0c0 2.4-.2 4.6-.6 6.6"/>',
    bug:'<path d="M7.2 10.2h9.6v4.8a4.8 4.8 0 0 1-9.6 0zM8.4 10.2V8.4a3.6 3.6 0 0 1 7.2 0v1.8M7.2 13.8H3M21 13.8h-4.2M7.8 17.4 4.2 21M16.2 17.4l3.6 3.6M7.2 10.2 4.2 7.2M16.8 10.2l3-3"/>',
    buscar:'<circle cx="10.2" cy="10.2" r="7.2"/><path d="M15.3 15.3l5.7 5.7"/>',
    'cadeado-aberto':'<path d="M5.4 10.2h13.2V21H5.4zM7.8 10.2V7.2a4.2 4.2 0 0 1 8.1-1.5M11.55 15.15h.9v.9h-.9z"/>',
    cadeado:'<path d="M5.4 10.2h13.2V21H5.4zM7.8 10.2V7.2a4.2 4.2 0 0 1 8.4 0v3M11.55 15.15h.9v.9h-.9z"/>',
    calendario:'<path d="M4.2 5.4h15.6v14.4H4.2zM4.2 10.2h15.6M7.8 3v4.8M16.2 3v4.8"/>',
    camadas:'<path d="M12 3l9 4.8-9 4.8-9-4.8zM3 12l9 4.8 9-4.8M3 16.2 12 21l9-4.8"/>',
    camera:'<path d="M3 7.2h4.2L9 4.2h6l1.8 3H21v12.6H3z"/><circle cx="12" cy="13.2" r="3.6"/>',
    capelo:'<path d="M12 4.2 21 9l-9 4.8L3 9zM6.6 11.4v5.4c1.2 1.4 3 2.1 5.4 2.1s4.2-.7 5.4-2.1v-5.4M21 9v6.6"/>',
    carga:'<path d="M4.2 20.4v-8.4M9 20.4V4.8M13.8 20.4v-6M18.6 20.4V9"/>',
    carimbo:'<path d="M10.2 13.8V9.9a3.6 3.6 0 1 1 3.6 0v3.9M4.2 13.8h15.6v3.6H4.2zM4.2 21h15.6"/>',
    celular:'<path d="M6.6 3h10.8v18H6.6zM10.2 17.4h3.6"/>',
    cerquilha:'<path d="M4.2 9H21M3 15h16.8M9.9 3 8.1 21M15.9 3l-1.8 18"/>',
    certificado:'<circle cx="12" cy="9" r="6"/><path d="M8.4 14.1 7.2 21l4.8-2.4 4.8 2.4-1.2-6.9M9.6 9l1.8 1.8 3-3.3"/>',
    chave:'<circle cx="8.4" cy="15.6" r="5.1"/><path d="M12 12l8.4-8.4M15 9l3.6 3.6M18 6l2.4 2.4"/>',
    checklist:'<path d="M3 6.6 5.4 9l4.2-4.2M3 16.2l2.4 2.4 4.2-4.2M13.2 6.6H21M13.2 16.2H21"/>',
    chuva:'<path d="M6 15.9a6.6 6.6 0 1 1 9.4-8.1h1.9a4.2 4.2 0 0 1 1.5 8.1M7.8 14.4v5.4M11.4 16.8v5.4M15 14.4v5.4"/>',
    cima:'<path d="M5.4 15.6 12 9l6.6 6.6"/>',
    citacao:'<path d="M9 12.6H4.2v-6H9v6c0 2.8-1.2 4.4-3.6 5.4M19.8 12.6H15v-6h4.8v6c0 2.8-1.2 4.4-3.6 5.4"/>',
    codigo:'<path d="M7.8 7.2 3 12l4.8 4.8M16.2 7.2 21 12l-4.8 4.8M13.8 4.2l-3.6 15.6"/>',
    cofre:'<path d="M4.2 4.2h15.6v14.4H4.2zM7.2 18.6V21M16.8 18.6V21M16.2 9v4.8"/><circle cx="10.2" cy="11.4" r="2.7"/>',
    compartilhar:'<path d="M12 14.4V3.6M7.8 7.8 12 3.6l4.2 4.2M8.4 11.4H5.4V21h13.2v-9.6h-3"/>',
    computador:'<path d="M3 4.2h18v12H3zM12 16.2v3.6M7.8 19.8h8.4"/>',
    configuracoes:'<path d="M10.39 5.29L10.71 2.79L13.29 2.79L13.61 5.29L15.61 6.12L17.6 4.57L19.43 6.4L17.88 8.39L18.71 10.39L21.21 10.71L21.21 13.29L18.71 13.61L17.88 15.61L19.43 17.6L17.6 19.43L15.61 17.88L13.61 18.71L13.29 21.21L10.71 21.21L10.39 18.71L8.39 17.88L6.4 19.43L4.57 17.6L6.12 15.61L5.29 13.61L2.79 13.29L2.79 10.71L5.29 10.39L6.12 8.39L4.57 6.4L6.4 4.57L8.39 6.12z"/><circle cx="12" cy="12" r="3"/>',
    conta:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="9.6" r="3"/><path d="M5.9 18.6c1.1-2.4 3.2-3.6 6.1-3.6s5 1.2 6.1 3.6"/>',
    conversa:'<path d="M4.2 3h15.6v12.6h-9L6.6 19.8v-4.2H4.2z"/>',
    copiar:'<path d="M9 9h10.8v10.8H9zM6 15H4.2V4.2H15V6"/>',
    cracha:'<path d="M5.4 6.6h13.2V21H5.4zM9.6 6.6V3h4.8v3.6"/><circle cx="12" cy="12" r="2.1"/><path d="M8.4 18.6c.4-1.7 1.6-2.4 3.6-2.4s3.2.7 3.6 2.4"/>',
    cronograma:'<path d="M3 3v18h18M7.2 6.6h6.6M10.8 11.4h6.6M14.4 16.2H21"/>',
    dado:'<path d="M4.2 4.2h15.6v15.6H4.2zM7.95 7.95h.9v.9h-.9zM15.15 7.95h.9v.9h-.9zM11.55 11.55h.9v.9h-.9zM7.95 15.15h.9v.9h-.9zM15.15 15.15h.9v.9h-.9z"/>',
    desfazer:'<path d="M9 4.2 4.2 9 9 13.8M4.2 9h10.2a5.4 5.4 0 0 1 0 10.8H9"/>',
    dinheiro:'<path d="M17.4 8.4C16.8 6.2 14.8 5 12 5 9 5 7 6.3 7 8.4c0 4.8 10.4 2.4 10.4 7.2 0 2.1-2.2 3.4-5.4 3.4-2.9 0-5-1.2-5.6-3.4M12 2.4v19.2"/>',
    direita:'<path d="M8.4 5.4 15 12l-6.6 6.6"/>',
    documento:'<path d="M5.4 3h8.4l4.8 4.8V21H5.4zM13.8 3v4.8h4.8M8.4 12.6h7.2M8.4 16.2h7.2"/>',
    documentos:'<path d="M9 3h6l4.8 4.8v8.4H9zM15 3v4.8h4.8M4.2 7.2V21H15"/>',
    editar:'<path d="M15.6 4.2l4.2 4.2L8.4 19.8H4.2v-4.2zM13.2 6.6l4.2 4.2"/>',
    eeg:'<circle cx="12" cy="13.2" r="7.8"/><path d="M9.6 5.8 12 2.4l2.4 3.4M6.6 13.2H9l1.8-3.6 2.4 7.2 1.8-3.6h2.4"/>',
    eletrodo:'<circle cx="9" cy="15" r="6"/><circle cx="9" cy="15" r="1.8"/><path d="M13.2 10.8l2.1-2.1c1.7-1.7.4-4.5 5.7-4.5"/>',
    email:'<path d="M3 5.4h18v13.2H3zM3.6 6.6 12 13.2l8.4-6.6"/>',
    enquadrar:'<path d="M8.4 4.2H4.2v4.2M15.6 4.2h4.2v4.2M19.8 15.6v4.2h-4.2M8.4 19.8H4.2v-4.2"/>',
    entrar:'<path d="M14.4 4.2h5.4v15.6h-5.4M3 12h11.4M9.6 7.2l4.8 4.8-4.8 4.8"/>',
    enviar:'<path d="M10.2 13.8 3 10.2l17.4-6.6L13.8 21zM10.2 13.8l4.2-4.2"/>',
    escrever:'<path d="M19.8 13.2v6.6H4.2V4.2h6.6M18.6 3l2.4 2.4-9.6 9.6H9v-2.4z"/>',
    escudo:'<path d="M12 3 4.2 5.4v6c0 4.8 3 7.9 7.8 9.6 4.8-1.7 7.8-4.8 7.8-9.6v-6zM8.4 11.4l2.6 2.6 4.6-4.6"/>',
    esquerda:'<path d="M15.6 5.4 9 12l6.6 6.6"/>',
    estrela:'<path d="M12 3.3L14.41 9.58L21.13 9.93L15.9 14.17L17.64 20.67L12 17L6.36 20.67L8.1 14.17L2.87 9.93L9.59 9.58z"/>',
    etiqueta:'<path d="M4.2 4.2H12l8.4 8.4-7.8 7.8L4.2 12zM7.95 7.95h.9v.9h-.9z"/>',
    evento:'<path d="M3 6.6h18v3.3a2.1 2.1 0 0 0 0 4.2v3.3H3v-3.3a2.1 2.1 0 0 0 0-4.2zM13.8 8.7v1.8M13.8 11.1v1.8M13.8 13.5v1.8"/>',
    excluir:'<path d="M4.2 6.6h15.6M9 6.6V3h6v3.6M6 6.6 7.2 21h9.6L18 6.6M10.2 10.8v6M13.8 10.8v6"/>',
    expandir:'<path d="M3 4.2h18v15.6H3zM9 4.2v15.6M13.2 8.4l3.6 3.6-3.6 3.6"/>',
    externo:'<path d="M13.8 4.2h6v6M19.8 4.2l-8.4 8.4M17.4 13.8v6H4.2V6.6h6"/>',
    fechar:'<path d="M5.4 5.4l13.2 13.2M18.6 5.4 5.4 18.6"/>',
    filtrar:'<path d="M3 5.4h18M6.6 11.4h10.8M10.2 17.4h3.6"/>',
    fixar:'<path d="M7.8 3h8.4M9 3v6.6l-3.6 4.2v2.4h13.2v-2.4L15 9.6V3M12 16.2v5.4"/>',
    fluxo:'<circle cx="5.4" cy="5.4" r="2.4"/><circle cx="18.6" cy="18.6" r="2.4"/><path d="M7.8 5.4H15a3.3 3.3 0 0 1 0 6.6H9a3.3 3.3 0 0 0 0 6.6h7.2"/>',
    fogo:'<path d="M12 3q1 4 4 6.5t3 5.5a7 7 0 0 1-14 0 5 5 0 0 1 1-3 2.5 2.5 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4z"/>',
    formulario:'<path d="M9 4.2H5.4V21h13.2V4.2H15M9 3h6v3.6H9zM8.4 11.4h7.2M8.4 15h4.8"/>',
    grade:'<path d="M4.2 4.2h6v6h-6zM13.8 4.2h6v6h-6zM4.2 13.8h6v6h-6zM13.8 13.8h6v6h-6z"/>',
    grafico:'<path d="M3 3v18h18M7.2 15.6l4.2-5.4 3.6 3 6-7.2"/>',
    grupo:'<circle cx="12" cy="8.4" r="3"/><path d="M6.6 19.2v-.6c0-2.7 2.3-4.2 5.4-4.2s5.4 1.5 5.4 4.2v.6M6.6 5.1a3 3 0 0 0 0 5.4M17.4 5.1a3 3 0 0 1 0 5.4M4.8 13.8C3 14.4 2.4 15.6 2.4 17.4M19.2 13.8c1.8.6 2.4 1.8 2.4 3.6"/>',
    historico:'<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8.4M3 3v5.4h5.4M12 7.2V12l3.6 2.4"/>',
    hoje:'<path d="M4.2 5.4h15.6v14.4H4.2zM4.2 10.2h15.6M7.8 3v4.8M16.2 3v4.8M10.2 12.6h3.6v3.6h-3.6z"/>',
    ideia:'<path d="M9 16.2c-.2-1-.7-1.7-1.5-2.5-1-.9-1.5-2.2-1.5-3.5a6 6 0 0 1 12 0c0 1.3-.5 2.6-1.5 3.5-.8.8-1.3 1.5-1.5 2.5zM9 19.8h6"/>',
    imagem:'<path d="M3 4.2h18v15.6H3zM3 17.4l5.4-5.4 4.2 4.2 3-3 5.4 5.4M15.15 7.95h.9v.9h-.9z"/>',
    imprimir:'<path d="M6.6 9V3h10.8v6M6.6 16.2H3V9h18v7.2h-3.6M6.6 13.8h10.8V21H6.6z"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 10.8v6M11.55 7.35h.9v.9h-.9z"/>',
    italico:'<path d="M10.2 4.2H18M6 19.8h7.8M14.4 4.2 9.6 19.8"/>',
    jaleco:'<path d="M9 3H7.2L3 6v9.6h3.6V21h10.8v-5.4H21V6l-4.2-3H15M9 3l3 5.4L15 3M12 8.4V21M6.6 15.6v-6M17.4 15.6v-6"/>',
    labbio:'<path d="M9 3h6M10.2 3v6L4.2 21h15.6l-6-12V3M7.2 15c1.6-1.2 3.2-1.2 4.8 0s3.2 1.2 4.8 0"/>',
    'ler-codigo':'<path d="M8.4 4.2H4.2v4.2M15.6 4.2h4.2v4.2M19.8 15.6v4.2h-4.2M8.4 19.8H4.2v-4.2M3 11.4h18"/>',
    link:'<path d="M9.9 13.2a4.8 4.8 0 0 0 7.2.5l2.9-2.9a4.8 4.8 0 0 0-6.8-6.8l-1.6 1.6M14.1 10.8a4.8 4.8 0 0 0-7.2-.5L4 13.2A4.8 4.8 0 0 0 10.8 20l1.6-1.6"/>',
    'lista-numerada':'<path d="M10.2 5.4H21M10.2 11.4H21M10.2 17.4H21M3 4.2h1.8v5.4M3 14.7c.4-.6 1-.9 1.7-.9 1 0 1.8.6 1.8 1.5 0 1.6-3.3 2.1-3.3 4.2h3.6"/>',
    lista:'<path d="M3 5.4h2.4M3 11.4h2.4M3 17.4h2.4M8.4 5.4H21M8.4 11.4H21M8.4 17.4H21"/>',
    livro:'<path d="M12 6C10 4.6 7.2 4.2 3 4.2v14.4c4.2 0 7 .4 9 1.8 2-1.4 4.8-1.8 9-1.8V4.2c-4.2 0-7 .4-9 1.8zM12 6v14.4"/>',
    local:'<path d="M12 21.6S4.2 15.6 4.2 10.2a7.8 7.8 0 0 1 15.6 0c0 5.4-7.8 11.4-7.8 11.4z"/><circle cx="12" cy="10.2" r="2.7"/>',
    lua:'<path d="M20.4 13.2A8.7 8.7 0 1 1 10.8 3.6a6.9 6.9 0 0 0 9.6 9.6z"/>',
    mais:'<path d="M12 4.2v15.6M4.2 12h15.6"/>',
    marca:'<path d="M12 21a9 9 0 1 1 9-9c0 2.4-1.6 3.9-3.9 3.9h-2.7a1.7 1.7 0 0 0-1.3 2.8c.8 1 .2 2.3-1.1 2.3zM7.95 13.95h.9v.9h-.9zM7.95 9.15h.9v.9h-.9zM11.55 6.75h.9v.9h-.9zM15.15 9.15h.9v.9h-.9z"/>',
    marco:'<path d="M12 3.6l8.4 8.4-8.4 8.4L3.6 12z"/>',
    megafone:'<path d="M3 9.6h3.6L15 4.8v14.4l-8.4-4.8H3zM18.3 8.7a4.5 4.5 0 0 1 0 6.6"/>',
    mencao:'<circle cx="12" cy="12" r="3.9"/><path d="M15.9 8.1v5.1a2.6 2.6 0 0 0 5.1 0V12a9 9 0 1 0-3.6 7.2"/>',
    menos:'<path d="M4.2 12h15.6"/>',
    menu:'<path d="M3 5.4h18M3 11.4h18M3 17.4h10.8"/>',
    microfone:'<path d="M12 3a3 3 0 0 1 3 3v5.4a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.4 11.4a6.6 6.6 0 0 0 13.2 0M12 18v3.6"/>',
    modelo:'<path d="M5.4 6.6V3H9M12 3h1.8l4.8 4.8M18.6 10.8v3M18.6 16.8V21H15M12 21H9M5.4 17.4V21M5.4 9.6v4.8M8.4 12.6h7.2"/>',
    mundo:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/>',
    neblina:'<path d="M6 15.9a6.6 6.6 0 1 1 9.4-8.1h1.9a4.2 4.2 0 0 1 1.5 8.1M6.6 17.4h10.8M9 21h7.2"/>',
    negrito:'<path d="M6.6 4.2h6a3.6 3.6 0 0 1 0 7.2h-6zM6.6 11.4h7.2a4.2 4.2 0 0 1 0 8.4H6.6z"/>',
    nuvem:'<path d="M17.4 18.6H9a6.6 6.6 0 1 1 6.3-8.4h2.1a4.2 4.2 0 0 1 0 8.4z"/>',
    ocultar:'<path d="M3 7.8c2.2 3.6 5.2 5.4 9 5.4s6.8-1.8 9-5.4M12 13.2v4.2M6.6 12l-2.1 3.3M17.4 12l2.1 3.3"/>',
    'opcoes-verticais':'<path d="M11.55 4.35h.9v.9h-.9zM11.55 11.55h.9v.9h-.9zM11.55 18.75h.9v.9h-.9z"/>',
    opcoes:'<path d="M4.35 11.55h.9v.9h-.9zM11.55 11.55h.9v.9h-.9zM18.75 11.55h.9v.9h-.9z"/>',
    ordenar:'<path d="M7.8 20.4v-15M3.6 9l4.2-4.2L12 9M16.2 3.6v15M12 15l4.2 4.2 4.2-4.2"/>',
    organograma:'<path d="M9 3h6v4.8H9zM3 16.2h6V21H3zM15 16.2h6V21h-6zM12 7.8V12M6 16.2V12h12v4.2"/>',
    ortese:'<path d="M5.4 3H12v8.4c0 1.8 1 2.7 2.7 3 2.9.5 4.5 2.1 4.5 5.4H8.4a3 3 0 0 1-3-3zM5.4 6.6h10.2M5.4 10.2h10.2"/>',
    painel:'<path d="M4.2 4.2h6v8.4h-6zM13.8 4.2h6v3.6h-6zM13.8 11.4h6v8.4h-6zM4.2 16.2h6v3.6h-6z"/>',
    pasta:'<path d="M3 4.2h6l2.4 3H21v12.6H3z"/>',
    patrimonio:'<path d="M3 4.2h18v15.6H3zM6.6 7.8V13M12.6 7.8V13M15 7.8V13M17.4 7.8V13M9.15 8.55h.9v3.7h-.9zM6.6 16.2h7.2"/>',
    pausar:'<path d="M9 5.4v13.2M15 5.4v13.2"/>',
    'pessoa-mais':'<circle cx="9.6" cy="7.2" r="4.2"/><path d="M3 20.4c0-4 2.4-6 6.6-6 1.1 0 2.1.1 3 .4"/><path d="M18.6 13.8V21M15 17.4h7.2"/>',
    'pessoa-menos':'<circle cx="9.6" cy="7.2" r="4.2"/><path d="M3 20.4c0-4 2.4-6 6.6-6 1.1 0 2.1.1 3 .4"/><path d="M15 17.4h7.2"/>',
    'pessoa-visto':'<circle cx="9.6" cy="7.2" r="4.2"/><path d="M3 20.4c0-4 2.4-6 6.6-6 1.1 0 2.1.1 3 .4"/><path d="M14.1 17.4l2.7 2.7 4.8-5.4"/>',
    pessoa:'<circle cx="12" cy="7.2" r="4.2"/><path d="M4.2 20.4c0-4 3.1-6 7.8-6s7.8 2 7.8 6"/>',
    porta:'<path d="M3 21h18M6.6 21V3h10.8v18M13.8 10.8v3.6"/>',
    presenca:'<path d="M12 21.6S4.2 15.6 4.2 10.2a7.8 7.8 0 0 1 15.6 0c0 5.4-7.8 11.4-7.8 11.4zM8.4 10.2l2.6 2.6 4.6-4.6"/>',
    publicacao:'<path d="M3 4.2h13.2v15.6H3zM16.2 9H21v10.8h-4.8M6.6 7.8h6M6.6 11.4h6M6.6 15h3.6"/>',
    qr:'<path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 14.4V18M17.4 15h4.2M21 18v3.6M14.4 21H18"/>',
    quadro:'<path d="M4.2 4.2h15.6v15.6H4.2zM7.8 7.8v8.4M12 7.8v3.6M16.2 7.8v6"/>',
    recalcular:'<path d="M18.6 7.8V4.2h-12l6.6 7.8-6.6 7.8h12v-3.6"/>',
    recolher:'<path d="M3 4.2h18v15.6H3zM9 4.2v15.6M16.8 8.4 13.2 12l3.6 3.6"/>',
    recuar:'<path d="M3 4.2h18M12.6 9H21M12.6 13.8H21M3 18.6h18M7.8 7.8 4.2 11.4 7.8 15"/>',
    rede:'<circle cx="12" cy="5.4" r="2.4"/><circle cx="5.4" cy="18" r="2.4"/><circle cx="18.6" cy="18" r="2.4"/><path d="M10.9 7.5 6.5 15.9M13.1 7.5l4.4 8.4M7.8 18h8.4"/>',
    registro:'<path d="M5.4 3h14.4v18H5.4zM3 7.8h4.8M3 16.2h4.8M11.4 9h4.8M11.4 12.6h4.8"/>',
    relatorio:'<path d="M5.4 3h8.4l4.8 4.8V21H5.4zM13.8 3v4.8h4.8M9 17.4v-3.6M12 17.4v-6M15 17.4v-2.4"/>',
    relogio:'<circle cx="12" cy="12" r="9"/><path d="M12 6.6V12l3.6 2.4"/>',
    repetir:'<path d="M16.8 3l3.6 3.6-3.6 3.6M3 11.4V6.6h17.4M7.2 21l-3.6-3.6 3.6-3.6M21 12.6v4.8H3.6"/>',
    reproduzir:'<path d="M6.6 4.2 19.2 12 6.6 19.8z"/>',
    revisao:'<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8.4M21 3v5.4h-5.4M8.4 12l2.6 2.6 4.6-4.6"/>',
    revogar:'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    risco:'<path d="M12 3 4.2 5.4v6c0 4.8 3 7.9 7.8 9.6 4.8-1.7 7.8-4.8 7.8-9.6v-6zM12 7.8v4.8M11.55 15.15h.9v.9h-.9z"/>',
    rosto:'<path d="M8.4 4.2H4.2v4.2M15.6 4.2h4.2v4.2M19.8 15.6v4.2h-4.2M8.4 19.8H4.2v-4.2M8.55 9.15h.9v.9h-.9zM14.55 9.15h.9v.9h-.9zM8.4 14.1c.9 1.2 2.1 1.8 3.6 1.8s2.7-.6 3.6-1.8"/>',
    sair:'<path d="M9.6 4.2H4.2v15.6h5.4M9 12h11.4M15.6 7.2l4.8 4.8-4.8 4.8"/>',
    'sala-limpa':'<path d="M3 3h18v4.8H3zM3 21h18M7.8 10.8v6.6M16.2 10.8v6.6M4.8 14.4l3 3 3-3M13.2 14.4l3 3 3-3"/>',
    selecao:'<circle cx="9.6" cy="7.2" r="4.2"/><path d="M3 20.4c0-4 2.4-6 6.6-6 1.1 0 2.1.1 3 .4"/><circle cx="16.8" cy="16.2" r="3"/><path d="M18.9 18.3l2.7 2.7"/>',
    senha:'<path d="M3 6.6h18v10.8H3zM6.75 11.55h.9v.9h-.9zM11.55 11.55h.9v.9h-.9zM16.35 11.55h.9v.9h-.9z"/>',
    'seta-baixo':'<path d="M12 3.6v16.2M6 13.8l6 6 6-6"/>',
    'seta-cima':'<path d="M12 20.4V4.2M6 10.2l6-6 6 6"/>',
    'seta-direita':'<path d="M3.6 12h16.2M13.8 6l6 6-6 6"/>',
    'seta-esquerda':'<path d="M20.4 12H4.2M10.2 6l-6 6 6 6"/>',
    sinal:'<path d="M3 12h3.6l3-7.8 4.8 15.6 3-7.8H21"/>',
    sino:'<path d="M6.6 17.4V9.6a5.4 5.4 0 0 1 10.8 0v7.8M3.6 17.4h16.8M9.6 21h4.8"/>',
    sistema:'<path d="M3 4.2h18v15.6H3zM3 9h18M5.4 6.6h1.2M8.4 6.6h1.2"/>',
    'sol-nuvem':'<path d="M12 2.4v2.4M5 5l1.7 1.7M19 5l-1.7 1.7M19.2 12h2.4M15.9 12.6a4 4 0 0 0-5.9-4M13.2 21H7.8a4.8 4.8 0 1 1 4.7-6h.7a3 3 0 0 1 0 6z"/>',
    sol:'<circle cx="12" cy="12" r="3.9"/><path d="M12 2.4v2.4M12 19.2v2.4M2.4 12h2.4M19.2 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M5.2 18.8l1.7-1.7M17.1 6.9l1.7-1.7"/>',
    studio:'<path d="M3 16.2h4.8V21H3zM16.2 3H21v4.8h-4.8zM7.8 18.6C16.2 18.6 7.8 5.4 16.2 5.4"/>',
    subir:'<path d="M12 16.2v-12M6.6 9.6 12 4.2l5.4 5.4M4.2 19.8h15.6"/>',
    tabela:'<path d="M3 4.2h18v14.4H3zM3 9h18M3 13.8h18M9 9v9.6"/>',
    tarefa:'<path d="M4.2 4.2h15.6v15.6H4.2zM8.4 12l2.7 2.7 4.8-5.4"/>',
    tempestade:'<path d="M6 15.9a6.6 6.6 0 1 1 9.4-8.1h1.9a4.2 4.2 0 0 1 1.5 8.1M13.2 11.4l-3 4.8h4.2l-3 4.8"/>',
    texto:'<path d="M3 5.4h18M3 10.2h18M3 15h12M3 19.8h7.2"/>',
    trocar:'<path d="M3 7.8h17.4M16.2 3.6l4.2 4.2-4.2 4.2M21 16.2H3.6M7.8 12l-4.2 4.2 4.2 4.2"/>',
    trofeu:'<path d="M7.8 3h8.4v7.2a4.2 4.2 0 0 1-8.4 0zM7.8 5.4H4.2c0 3 1.2 4.9 4 5.5M16.2 5.4h3.6c0 3-1.2 4.9-4 5.5M12 14.4V21M7.8 21h8.4"/>',
    ver:'<path d="M2.4 12C4.7 7.8 7.9 5.4 12 5.4s7.3 2.4 9.6 6.6c-2.3 4.2-5.5 6.6-9.6 6.6S4.7 16.2 2.4 12z"/><circle cx="12" cy="12" r="3"/>',
    video:'<path d="M3 6.6h12v10.8H3zM15 11.4l6-3v7.2l-6-3"/>',
    visto:'<path d="M3.6 12.6 9 18 20.4 6.6"/>'
  };
  var E = {
    rascunho:'<circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.847 2.062" stroke-dashoffset="1.424"/>',
    aberto:'<circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    andamento1:'<circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" stroke="none" d="M8 8V4A4 4 0 0 1 12 8z"/>',
    andamento2:'<circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" stroke="none" d="M8 8V4A4 4 0 0 1 8 12z"/>',
    andamento3:'<circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" stroke="none" d="M8 8V4A4 4 0 1 1 4 8z"/>',
    espera:'<circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" stroke="none" d="M5 5h2v6H5zM9 5h2v6H9z"/>',
    aprovado:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M8 1a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM3.7 8.3 5 7l2.1 2.1L11 4.9l1.3 1.2-5.2 5.6z"/>',
    recusado:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M8 1a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM4 7h8v2H4z"/>',
    cancelado:'<circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.58 12.42l8.84-8.84" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    vencido:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M8 1a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM7 4h2v5H7zM7 10h2v2H7z"/>'
  };
  var G = {
    rascunho:'<circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3.758 2.721" stroke-dashoffset="1.879"/>',
    aberto:'<circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    andamento1:'<circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" stroke="none" d="M10 10V4.5A5.5 5.5 0 0 1 15.5 10z"/>',
    andamento2:'<circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" stroke="none" d="M10 10V4.5A5.5 5.5 0 0 1 10 15.5z"/>',
    andamento3:'<circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" stroke="none" d="M10 10V4.5A5.5 5.5 0 1 1 4.5 10z"/>',
    espera:'<circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" stroke="none" d="M7 6h2v8H7zM11 6h2v8h-2z"/>',
    aprovado:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M10 1a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM4.8 10.3l1.4-1.4 2.7 2.7 4.9-5.4 1.4 1.3-6.3 6.8z"/>',
    recusado:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M10 1a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM5 9h10v2H5z"/>',
    cancelado:'<circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4.17 15.83 15.83 4.17" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    vencido:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M10 1a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM9 5h2v6H9zM9 13h2v2H9z"/>'
  };
  E.andamento = E.andamento2; G.andamento = G.andamento2;
  /* os nomes de antes, cada um no desenho novo */
  var A = {};
  'ir:direita voltar:esquerda abrir-fora:externo aviso:sino pedido:pedidos treinamento:capelo criar:mais acesso:acessos back:esquerda plus:mais pencil:editar x:fechar check:visto key:chave users:pessoas shield:escudo doc:documento servicos:formulario engrenagem:configuracoes chevron:direita projeto:projetos molde:modelo ramo:organograma refazer:atualizar mail:email copy:copiar down:baixar trash:excluir eye:ver chat:conversa cal:calendario lampada:ideia play:reproduzir galeria:grade lupa:buscar selo:certificado olho_fechado:ocultar pino:local mais_zoom:aproximar menos_zoom:afastar votar:seta-cima upload:subir seta:seta-direita olho:ver bandeira2:bandeira partilhar:compartilhar mais_q:mais pontos:opcoes-verticais pontos_h:opcoes ok:visto carteira:painel tarefas:tarefa horas:relogio plano:cronograma soma:externo busca:buscar lixo:excluir ligar:link filtro:filtrar calcular:recalcular riscos:risco status:relatorio visao:grafico zoomMais:aproximar zoomMenos:afastar listaNum:lista-numerada arroba:mencao'
    .split(' ').forEach(function (p) { p = p.split(':'); A[p[0]] = p[1]; I[p[0]] = I[p[1]]; });

  var faltou = {}, tem = function (o, n) { return Object.prototype.hasOwnProperty.call(o, n); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function miolo(o, nome) {
    if (tem(o, nome)) return o[nome];
    if (nome && !faltou[nome] && raiz.console) { faltou[nome] = 1; console.warn('Ícone sem desenho: ' + nome); }
    return '';
  }
  /* sem tamanho, vale o do CSS da página (e o do atributo, se não houver CSS) */
  function svg(d, lado, padrao, classe, traco, op) {
    var t = Number(op.tamanho) || 0, l = t || padrao;
    return '<svg class="' + classe + (op.classe ? ' ' + esc(op.classe) : '') + '" width="' + l + '" height="' + l + '"' + (t ? ' style="width:' + t + 'px;height:' + t + 'px"' : '') +
      ' viewBox="0 0 ' + lado + ' ' + lado + '"' + traco + (op.titulo ? ' role="img"><title>' + esc(op.titulo) + '</title>' : ' aria-hidden="true" focusable="false">') + d + '</svg>';
  }
  function ic(nome, op) {
    op = typeof op === 'string' ? { classe:op } : op || {};
    return svg(miolo(I, nome), 24, 20, 'ic', ' fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt" stroke-linejoin="miter"', op);
  }
  function estadoIcone(nome, op) {
    op = op || {};
    var g = op.tamanho >= 20;
    return svg(miolo(g ? G : E, nome), g ? 20 : 16, 16, 'ic-estado', ' fill="none"', op);
  }
  var api = { NRO_ICONES:I, NRO_ESTADOS:E, NRO_ESTADOS_20:G, NRO_APELIDOS:A, ic:ic, estadoIcone:estadoIcone };
  for (var k in api) raiz[k] = api[k];
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
