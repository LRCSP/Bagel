# Audiometria App

Aplicativo de triagem auditiva por audiometria tonal desenvolvido com React e Vite.

## Funcionalidades

- Teste de audiometria tonal pura com frequências de 250 Hz a 8000 Hz
- Teste bilateral (ouvido direito e esquerdo)
- Geração de tons via Web Audio API
- Exibição de audiograma interativo
- Classificação dos limiares auditivos (Normal, Leve, Moderado, Severo, Profundo)
- Cálculo da Média Tonal Pura (PTA)
- Interface completamente em português brasileiro

## Tecnologias

- React 18
- Vite 5
- Recharts (visualização do audiograma)
- Web Audio API (geração de tons puros)

## Como usar

1. Instale as dependências:
```bash
npm install
```

2. Inicie o servidor de desenvolvimento:
```bash
npm run dev
```

3. Para produção:
```bash
npm run build
npm run preview
```

## Aviso

Este aplicativo é apenas para triagem e **não substitui** uma avaliação audiológica completa realizada por profissional habilitado.

## Frequências testadas

| Frequência | Descrição |
|-----------|-----------|
| 250 Hz | Sons graves |
| 500 Hz | Graves médios |
| 1000 Hz | Média (referência) |
| 2000 Hz | Médio-aguda |
| 3000 Hz | Agudo |
| 4000 Hz | Agudo alto |
| 6000 Hz | Muito agudo |
| 8000 Hz | Ultraagudo |

## Classificação da Perda Auditiva

| PTA (dB HL) | Classificação |
|------------|---------------|
| ≤ 25 dB | Normal |
| 26–40 dB | Leve |
| 41–55 dB | Moderada |
| 56–70 dB | Moderadamente severa |
| 71–90 dB | Severa |
| > 90 dB | Profunda |
