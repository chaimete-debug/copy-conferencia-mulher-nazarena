# Dashboard HTML - 3ª Conferência Mulher Nazarena

Projecto estático pronto para publicar no **Vercel via GitHub**.

## Ficheiros
- `index.html`
- `styles.css`
- `script.js`
- `data.js`

## Como publicar no GitHub + Vercel

### 1. Criar repositório
Crie um repositório no GitHub e envie estes ficheiros.

### 2. Publicar no Vercel
No Vercel:
- clique em **Add New Project**
- seleccione o repositório
- framework preset: **Other**
- build command: deixe vazio
- output directory: deixe vazio

Como é um site estático, o Vercel publica directamente.

## Como actualizar os dados
Os dados estão actualmente embutidos no ficheiro `data.js`, gerados a partir do Excel enviado.

Quando quiser actualizar:
- substitua o `data.js` por um novo export
- ou peça uma nova versão ligada a Google Sheets / JSON externo

## Funcionalidades
- filtros dinâmicos
- KPIs
- gráficos
- tabela detalhada
- exportação CSV filtrada
- layout responsivo para mobile e desktop
