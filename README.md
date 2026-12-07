# Calculadora de Cotação de Frete com Margem

Site/app estático em HTML, CSS e JavaScript puro. Sem internet, sem API, sem chave paga: é só abrir o arquivo e usar. Feito para transportadoras e distribuidoras que cotam frete todo dia.

## O problema que resolve

Frete cotado "no chute" come a margem sem ninguém perceber. O transportador chuta um preço pelo telefone, o cliente aceita — e só no fim do mês, quando o diesel, o pedágio, a manutenção e o imposto já foram pagos, ele descobre que aquela viagem deu prejuízo.

Esta calculadora inverte a lógica: **primeiro calcula o custo real da viagem, depois forma o preço**. Ela soma distância (ida e volta, porque o caminhão volta), custo por km do veículo, pedágio e diária/ajudante; aplica os impostos sobre o preço; e só então adiciona a margem desejada. O resultado mostra, na mesma tela:

- quanto a viagem **custa** de verdade;
- qual é o **preço mínimo** abaixo do qual é prejuízo certo;
- qual é o **preço sugerido** para garantir a margem;
- quanto **sobra de lucro** em reais.

E se o usuário digitar o preço que "pensou em cobrar", o app avisa na hora, em vermelho, se aquele preço dá prejuízo.

## Como rodar

1. Abra a pasta do projeto.
2. Dê dois cliques em `index.html` (abre no navegador, funciona offline).
3. No celular, abra o mesmo arquivo pelo navegador — o layout é responsivo.

Os dados (custos padrão por veículo e histórico de cotações) ficam salvos no próprio aparelho, via `localStorage`. Nada sai do dispositivo.

## Funcionalidades

- **Formulário completo de cotação:** cliente, origem, destino, distância em km, viagem só de ida ou ida e volta.
- **Cubagem automática:** comprimento × largura × altura (cm) e quantidade de volumes geram o volume em m³ e o peso cubado. O peso considerado é o **maior** entre o peso real e o cubado. Fator de cubagem editável (padrão: 300 kg/m³).
- **Custos por tipo de veículo:** utilitário/van, toco, truck e carreta, cada um com seu custo por km padrão editável e salvo no aparelho. Somam-se ainda pedágio e diária/ajudante/outros.
- **Formação de preço com margem:** impostos em % e margem desejada em %. Preço calculado pelo método do divisor — `preço = custo ÷ (1 − impostos − margem)` — garantindo que, depois de pagar custo e impostos, sobra exatamente a margem.
- **Alerta de prejuízo:** preço manual abaixo do custo aparece em vermelho, com o valor da perda na viagem. Entre o mínimo e o sugerido, alerta amarelo; acima da margem, verde.
- **Comparativo de veículos:** a mesma rota calculada em 2 tipos de veículo, lado a lado, destacando o mais barato com a mesma margem.
- **Histórico de cotações:** salvar cada cotação (cliente, rota, veículo, valor, custo, margem e lucro), excluir itens e ver os **totais do mês**: quantidade, valor total cotado e lucro previsto.

## Como demonstrar para um cliente em 2 minutos

1. **Abra com a dor (30s):** "Me fala um frete que você fechou essa semana. Quanto você cobrou?" Digite o preço dele no campo *Preço que você pensou em cobrar*.
2. **Preencha a rota com ele (60s):** origem, destino, distância, veículo que fez a viagem. Deixe os custos padrão ou ajuste o custo/km com o número dele.
3. **Mostre o alerta (30s):** se o preço dele ficou abaixo do custo, a tela mostra o prejuízo em vermelho, em reais, naquela viagem específica. Multiplique com ele: "isso × 20 viagens no mês é o que está vazando".
4. **Feche com o sugerido:** mostre o preço mínimo e o sugerido com a margem dele — e o comparativo: às vezes trocar o truck pelo toco na mesma rota devolve a margem sem perder o cliente.

> Dica de demonstração: use os dados reais do cliente (a rota e o preço dele), nunca um exemplo genérico. É o número dele na tela que convence.

## Exemplo de cálculo (conferido)

Rota de 100 km, ida e volta, veículo toco a R$ 3,80/km, pedágio de R$ 60, diária de R$ 150, impostos de 12% e margem de 20%:

- Distância efetiva: 200 km → transporte: 200 × R$ 3,80 = **R$ 760,00**
- Custo total: 760 + 60 + 150 = **R$ 970,00**
- Preço mínimo (margem zero): 970 ÷ (1 − 0,12) = **R$ 1.102,27**
- Preço sugerido: 970 ÷ (1 − 0,12 − 0,20) = **R$ 1.426,47**
- Lucro: **R$ 285,29** (exatamente 20% do preço sugerido)

Cubagem do exemplo: 10 volumes de 120 × 100 × 100 cm = 12 m³ → peso cubado de 3.600 kg (fator 300), que supera o peso real de 800 kg — cobra-se por 3.600 kg.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Estrutura da página |
| `style.css` | Visual (responsivo, celular e computador) |
| `app.js` | Toda a lógica: cubagem, custos, margem, comparativo e histórico |
| `README.md` | Este arquivo |
