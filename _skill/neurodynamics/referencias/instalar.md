# Conectar a skill

A skill traz as regras e os modelos. O conector SOMA traz o login, a checagem de membro, as fotos, as peças prontas e a agenda. Sem ele, a skill não cria nada.

Endereço do conector:

```
https://rxzmkyjttzzpwtodqkve.supabase.co/functions/v1/mcp/marca
```

Ao conectar, abre a página do SOMA. A pessoa entra com a conta da NeuroDynamics e escolhe Permitir. A página lista o que o SOMA permite a um conector em geral; neste endereço, as ferramentas são só as de criação, fotos e agenda.

## Claude

1. Em Customize, Connectors, adicione um conector personalizado com o endereço acima e entre no SOMA.
2. Em Customize, Skills, escolha Upload a skill e envie o `neurodynamics.zip`. É preciso ter a execução de código ligada.

Em plano de equipe, quem administra a conta pode ter de liberar o conector antes.

## ChatGPT

1. Nas configurações de aplicativos e conectores, crie um conector com o endereço acima, com OAuth, e entre no SOMA.
2. No menu do perfil, em Skills, crie uma skill nova enviando o `neurodynamics.zip`.

Conector próprio e skills dependem do plano e de quem administra a conta.

## Outras IAs

Com suporte a MCP remoto e OAuth, basta o endereço do conector: ele leva as regras e o guia junto, e gera peças, fotos e agenda. Apresentação, documento e vídeo precisam também da pasta da skill e de um lugar para rodar Python.

Os nomes dos menus mudam. Se algum não bater, procure por "conector personalizado" ou "MCP" e por "skills".

## Parar de usar

Em https://membro.neurodynamics.dev/oauth/consent/ a pessoa vê o que conectou e revoga.
