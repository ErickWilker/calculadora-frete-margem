'use strict';

/* ============ LÓGICA PURA (testável, sem depender da tela) ============ */

var CUSTOS_PADRAO = {
  utilitario: 2.20,
  toco: 3.80,
  truck: 4.50,
  carreta: 6.20
};

var NOMES_VEICULO = {
  utilitario: 'Utilitário / Van',
  toco: 'Toco',
  truck: 'Truck',
  carreta: 'Carreta'
};

function num(v) {
  var n = parseFloat(v);
  return isNaN(n) || n < 0 ? 0 : n;
}

/**
 * Calcula uma cotação de frete.
 * Preço pelo método do divisor: preço = custo / (1 - impostos% - margem%)
 * Assim, depois de pagar custo e impostos sobre o preço, sobra exatamente a margem.
 */
function calcularCotacao(d) {
  var distanciaEfetiva = d.idaVolta ? d.distanciaKm * 2 : d.distanciaKm;

  // Cubagem: dimensões em cm -> m³ por volume, vezes a quantidade de volumes
  var volumeM3 = (d.compCm * d.largCm * d.altCm / 1000000) * d.volumes;
  var pesoCubado = volumeM3 * d.fatorCubagem;
  var pesoConsiderado = Math.max(d.pesoKg, pesoCubado);

  var custoTransporte = distanciaEfetiva * d.custoKm;
  var custoTotal = custoTransporte + d.pedagio + d.diaria;

  var impostos = d.impostosPct / 100;
  var margem = d.margemPct / 100;

  var divisorMinimo = 1 - impostos;
  var divisorSugerido = 1 - impostos - margem;

  var precoMinimo = divisorMinimo > 0 ? custoTotal / divisorMinimo : NaN;
  var precoSugerido = divisorSugerido > 0 ? custoTotal / divisorSugerido : NaN;

  var impostoSugerido = isNaN(precoSugerido) ? NaN : precoSugerido * impostos;
  var lucro = isNaN(precoSugerido) ? NaN : precoSugerido - custoTotal - impostoSugerido;

  return {
    distanciaEfetiva: distanciaEfetiva,
    volumeM3: volumeM3,
    pesoCubado: pesoCubado,
    pesoConsiderado: pesoConsiderado,
    custoTransporte: custoTransporte,
    custoTotal: custoTotal,
    precoMinimo: precoMinimo,
    precoSugerido: precoSugerido,
    impostoSugerido: impostoSugerido,
    lucro: lucro,
    custoPorKg: pesoConsiderado > 0 ? custoTotal / pesoConsiderado : 0,
    valido: divisorSugerido > 0 && custoTotal > 0
  };
}

/** Avalia um preço digitado manualmente: sobra ou falta depois de custo + impostos? */
function avaliarPrecoManual(valorManual, custoTotal, impostosPct) {
  var imposto = valorManual * (impostosPct / 100);
  var resultado = valorManual - imposto - custoTotal;
  return {
    imposto: imposto,
    resultado: resultado, // negativo = prejuízo
    prejuizo: resultado < 0
  };
}

/* Exporta para teste em Node (no navegador, isto é ignorado) */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { calcularCotacao: calcularCotacao, avaliarPrecoManual: avaliarPrecoManual, CUSTOS_PADRAO: CUSTOS_PADRAO };
}

/* ============ INTERFACE (só roda no navegador) ============ */

if (typeof document !== 'undefined') {
  var CHAVE_PADROES = 'frete_padroes_km_v1';
  var CHAVE_HISTORICO = 'frete_historico_v1';

  function $(id) { return document.getElementById(id); }
  function fmt(v) {
    return (isNaN(v) ? 0 : v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
  function fmtNum(v, casas) {
    return v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }

  function carregarPadroes() {
    try {
      var salvos = JSON.parse(localStorage.getItem(CHAVE_PADROES) || 'null');
      if (salvos) return Object.assign({}, CUSTOS_PADRAO, salvos);
    } catch (e) { /* ignora */ }
    return Object.assign({}, CUSTOS_PADRAO);
  }
  function salvarPadroes(p) {
    try { localStorage.setItem(CHAVE_PADROES, JSON.stringify(p)); } catch (e) { /* ignora */ }
  }
  function carregarHistorico() {
    try { return JSON.parse(localStorage.getItem(CHAVE_HISTORICO) || '[]'); } catch (e) { return []; }
  }
  function salvarHistorico(h) {
    try { localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(h)); } catch (e) { /* ignora */ }
  }

  var padroes = carregarPadroes();
  var ultimoResultado = null;
  var ultimaEntrada = null;

  function lerEntrada() {
    return {
      cliente: $('cliente').value.trim(),
      origem: $('origem').value.trim(),
      destino: $('destino').value.trim(),
      veiculo: $('veiculo').value,
      distanciaKm: num($('distancia').value),
      idaVolta: $('tipo-viagem').value === 'idaVolta',
      pesoKg: num($('peso').value),
      fatorCubagem: num($('fator').value) || 300,
      compCm: num($('comp').value),
      largCm: num($('larg').value),
      altCm: num($('alt').value),
      volumes: num($('volumes').value),
      custoKm: num($('custo-km').value),
      pedagio: num($('pedagio').value),
      diaria: num($('diaria').value),
      impostosPct: num($('impostos').value),
      margemPct: num($('margem').value),
      precoManual: $('preco-manual').value === '' ? null : num($('preco-manual').value)
    };
  }

  function recalcular() {
    var e = lerEntrada();
    ultimaEntrada = e;
    var r = calcularCotacao(e);
    ultimoResultado = r;

    $('cubagem-info').textContent =
      'Volume total: ' + fmtNum(r.volumeM3, 3) + ' m³ · Peso cubado: ' + fmtNum(r.pesoCubado, 1) +
      ' kg · Peso real: ' + fmtNum(e.pesoKg, 1) + ' kg → cobra-se pelo maior: ' + fmtNum(r.pesoConsiderado, 1) + ' kg';

    var erro = $('alerta-erro');
    if (!r.valido) {
      erro.hidden = false;
      erro.textContent = r.custoTotal <= 0
        ? '⚠️ Preencha distância e custo por km para calcular.'
        : '⚠️ Margem + impostos somam 100% ou mais — assim não existe preço que cubra. Reduza a margem ou confira os impostos.';
    } else {
      erro.hidden = true;
    }

    $('r-custo-total').textContent = fmt(r.custoTotal);
    $('r-custo-detalhe').textContent =
      fmtNum(r.distanciaEfetiva, 0) + ' km × ' + fmt(e.custoKm) + '/km = ' + fmt(r.custoTransporte) +
      ' + pedágio ' + fmt(e.pedagio) + ' + diária/outros ' + fmt(e.diaria);
    $('r-preco-minimo').textContent = fmt(r.precoMinimo);
    $('r-preco-sugerido').textContent = fmt(r.precoSugerido);
    $('r-lucro').textContent = 'Lucro: ' + fmt(r.lucro) + ' (impostos: ' + fmt(r.impostoSugerido) + ')';
    $('r-peso').textContent = fmtNum(r.pesoConsiderado, 1) + ' kg';
    $('r-custo-kg').textContent = 'Custo por kg considerado: ' + fmt(r.custoPorKg);

    // Alerta do preço manual
    var caixa = $('alerta-manual');
    if (e.precoManual !== null && r.valido) {
      var av = avaliarPrecoManual(e.precoManual, r.custoTotal, e.impostosPct);
      caixa.hidden = false;
      if (av.prejuizo) {
        caixa.className = 'alerta alerta-prejuizo';
        caixa.textContent = '🔴 PREJUÍZO: cobrar ' + fmt(e.precoManual) + ' não cobre o custo de ' + fmt(r.custoTotal) +
          ' + impostos de ' + fmt(av.imposto) + '. Você perde ' + fmt(Math.abs(av.resultado)) + ' nesta viagem. Preço mínimo: ' + fmt(r.precoMinimo) + '.';
      } else if (e.precoManual < r.precoSugerido) {
        caixa.className = 'alerta alerta-atencao';
        caixa.textContent = '🟡 ATENÇÃO: ' + fmt(e.precoManual) + ' cobre o custo e sobra ' + fmt(av.resultado) +
          ', mas fica abaixo da sua margem de ' + fmtNum(e.margemPct, 1) + '%. O sugerido é ' + fmt(r.precoSugerido) + '.';
      } else {
        caixa.className = 'alerta alerta-ok';
        caixa.textContent = '🟢 OK: ' + fmt(e.precoManual) + ' cobre custo e impostos e sobra ' + fmt(av.resultado) + ' — acima da sua margem alvo.';
      }
    } else {
      caixa.hidden = true;
    }

    renderComparativo(e);
  }

  function calcularParaVeiculo(e, veiculo) {
    var copia = Object.assign({}, e, { custoKm: padroes[veiculo], veiculo: veiculo });
    return calcularCotacao(copia);
  }

  function renderComparativo(e) {
    var va = $('comp-a').value;
    var vb = $('comp-b').value;
    var ra = calcularParaVeiculo(e, va);
    var rb = calcularParaVeiculo(e, vb);

    function cartao(el, veiculo, r) {
      el.innerHTML =
        '<h4>' + NOMES_VEICULO[veiculo] + '<span class="selo" hidden>mais barato</span></h4>' +
        '<p>Custo/km: ' + fmt(padroes[veiculo]) + '</p>' +
        '<p>Custo total: ' + fmt(r.custoTotal) + '</p>' +
        '<p>Preço mínimo: ' + fmt(r.precoMinimo) + '</p>' +
        '<p class="comp-preco">Sugerido: ' + fmt(r.precoSugerido) + '</p>' +
        '<p>Lucro: ' + fmt(r.lucro) + '</p>';
      return el;
    }
    var ca = cartao($('comp-card-a'), va, ra);
    var cb = cartao($('comp-card-b'), vb, rb);
    ca.classList.remove('mais-barato'); cb.classList.remove('mais-barato');
    var resumo = $('comp-resumo');
    if (va === vb) {
      resumo.textContent = 'Escolha dois veículos diferentes para comparar.';
    } else if (ra.precoSugerido < rb.precoSugerido) {
      ca.classList.add('mais-barato'); ca.querySelector('.selo').hidden = false;
      resumo.textContent = NOMES_VEICULO[va] + ' sai ' + fmt(rb.precoSugerido - ra.precoSugerido) + ' mais barato nesta rota, com a mesma margem.';
    } else if (rb.precoSugerido < ra.precoSugerido) {
      cb.classList.add('mais-barato'); cb.querySelector('.selo').hidden = false;
      resumo.textContent = NOMES_VEICULO[vb] + ' sai ' + fmt(ra.precoSugerido - rb.precoSugerido) + ' mais barato nesta rota, com a mesma margem.';
    } else {
      resumo.textContent = 'Os dois veículos empatam nesta rota.';
    }
  }

  function renderHistorico() {
    var hist = carregarHistorico();
    var agora = new Date();
    var doMes = hist.filter(function (h) {
      var d = new Date(h.dataISO);
      return d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear();
    });
    $('h-qtd-mes').textContent = doMes.length;
    $('h-total-mes').textContent = fmt(doMes.reduce(function (s, h) { return s + h.valor; }, 0));
    $('h-lucro-mes').textContent = fmt(doMes.reduce(function (s, h) { return s + h.lucro; }, 0));
    $('historico-vazio').style.display = hist.length ? 'none' : 'block';

    $('lista-historico').innerHTML = hist.slice().reverse().map(function (h) {
      var d = new Date(h.dataISO);
      var dataFmt = d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      return '<div class="item-hist"><div>' +
        '<h4>' + escapar(h.cliente || 'Cliente não informado') + '</h4>' +
        '<p>' + escapar(h.origem || '?') + ' → ' + escapar(h.destino || '?') + ' · ' + NOMES_VEICULO[h.veiculo] + '</p>' +
        '<p>' + dataFmt + ' · Custo ' + fmt(h.custo) + ' · Margem ' + fmtNum(h.margemPct, 1) + '% · Lucro ' + fmt(h.lucro) + '</p>' +
        '</div><div class="valor"><strong>' + fmt(h.valor) + '</strong><br>' +
        '<button type="button" class="btn-excluir" data-excluir="' + h.id + '">excluir</button></div></div>';
    }).join('');
  }

  function escapar(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function salvarCotacao() {
    if (!ultimoResultado || !ultimoResultado.valido) {
      alert('A cotação atual não é válida. Confira distância, custo/km, margem e impostos.');
      return;
    }
    var e = ultimaEntrada;
    var valorFinal = e.precoManual !== null ? e.precoManual : ultimoResultado.precoSugerido;
    var lucroFinal = e.precoManual !== null
      ? avaliarPrecoManual(e.precoManual, ultimoResultado.custoTotal, e.impostosPct).resultado
      : ultimoResultado.lucro;
    var hist = carregarHistorico();
    hist.push({
      id: Date.now(),
      dataISO: new Date().toISOString(),
      cliente: e.cliente,
      origem: e.origem,
      destino: e.destino,
      veiculo: e.veiculo,
      valor: valorFinal,
      custo: ultimoResultado.custoTotal,
      lucro: lucroFinal,
      margemPct: e.margemPct
    });
    salvarHistorico(hist);
    renderHistorico();
    alert('Cotação salva no histórico ✔');
  }

  /* Ligações da tela */
  document.addEventListener('DOMContentLoaded', function () {
    // Preenche campos de padrões
    Object.keys(CUSTOS_PADRAO).forEach(function (k) {
      $('padrao-' + k).value = padroes[k];
      $('padrao-' + k).addEventListener('input', function () {
        padroes[k] = num(this.value);
        salvarPadroes(padroes);
        if ($('veiculo').value === k) $('custo-km').value = padroes[k];
        recalcular();
      });
    });

    $('veiculo').addEventListener('change', function () {
      $('custo-km').value = padroes[this.value];
      recalcular();
    });

    var form = $('form-cotacao');
    form.addEventListener('input', recalcular);
    form.addEventListener('change', recalcular);
    form.addEventListener('reset', function () { setTimeout(recalcular, 0); });
    form.addEventListener('submit', function (ev) { ev.preventDefault(); });

    $('comp-a').addEventListener('change', recalcular);
    $('comp-b').addEventListener('change', recalcular);
    $('btn-salvar').addEventListener('click', salvarCotacao);
    $('lista-historico').addEventListener('click', function (ev) {
      var id = ev.target.getAttribute && ev.target.getAttribute('data-excluir');
      if (!id) return;
      var hist = carregarHistorico().filter(function (h) { return String(h.id) !== String(id); });
      salvarHistorico(hist);
      renderHistorico();
    });

    recalcular();
    renderHistorico();
  });
}
