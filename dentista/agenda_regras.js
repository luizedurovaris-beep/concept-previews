/* Agenda com bloqueio real, gravada no Google Agenda da clínica (Google Apps Script).
   Qualquer evento na agenda bloqueia o horário, inclusive o que a recepção marcar à mão. */
var CONFIG = {
  agendaId: 'primary',
  passo: 30,               // de quantos em quantos minutos oferecer horário
  antecedencia: 120,       // minutos mínimos entre agora e a consulta
  diasMax: 45,
  feriados: ['2026-12-25', '2027-01-01'],   // dias fechados (ou marque 'dia inteiro' na agenda)
  maxPorTelefone: 2,       // consultas futuras por telefone
  // 0 = domingo. Cada faixa: [início, fim]
  expediente: { 1: [['08:00','12:00'],['13:30','18:00']], 2: [['08:00','12:00'],['13:30','18:00']],
                3: [['08:00','12:00'],['13:30','18:00']], 4: [['08:00','12:00'],['13:30','18:00']],
                5: [['08:00','12:00'],['13:30','18:00']] },
  servicos: { 'Avaliação': 30, 'Limpeza': 60, 'Aparelho': 30, 'Implante': 60 }
};

function agenda_() {
  return CONFIG.agendaId === 'primary' ? CalendarApp.getDefaultCalendar() : CalendarApp.getCalendarById(CONFIG.agendaId);
}
function min_(h) { var p = h.split(':'); return +p[0] * 60 + +p[1]; }
function hora_(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
function data_(dia, m) { return new Date(dia + 'T' + hora_(m) + ':00-03:00'); }
function diaValido_(dia) {
  if (typeof dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false;
  var d = new Date(dia + 'T12:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === dia;
}
function temServico_(s) { return Object.prototype.hasOwnProperty.call(CONFIG.servicos, s); }

/* Horários livres do dia. Não devolve nada sobre quem já marcou. */
function livres_(dia, servico, agora) {
  if (!diaValido_(dia) || !temServico_(servico) || CONFIG.feriados.indexOf(dia) >= 0) return [];
  var faixas = CONFIG.expediente[new Date(dia + 'T12:00:00Z').getUTCDay()] || [];
  var dur = CONFIG.servicos[servico], t0 = agora.getTime();
  if (!faixas.length || data_(dia, 0).getTime() > t0 + CONFIG.diasMax * 864e5) return [];
  var ocup = agenda_().getEvents(data_(dia, 0), new Date(data_(dia, 0).getTime() + 864e5)).map(function (e) {
    return [e.getStartTime().getTime(), e.getEndTime().getTime()];
  });
  var out = [];
  faixas.forEach(function (f) {
    for (var m = min_(f[0]); m + dur <= min_(f[1]); m += CONFIG.passo) {
      var a = data_(dia, m).getTime(), b = a + dur * 6e4;
      if (a < t0 + CONFIG.antecedencia * 6e4) continue;
      if (ocup.some(function (o) { return o[0] < b && o[1] > a; })) continue;
      out.push(hora_(m));
    }
  });
  return out;
}

function marcar_(p, agora) {
  var nome = String(p.nome || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 80);
  var fone = String(p.fone || '').replace(/\D/g, '');
  if (p.empresa) return { ok: false, erro: 'dados' };            // campo escondido: só robô preenche
  if (nome.length < 2 || !/^\d{10,11}$/.test(fone) || !diaValido_(p.dia) || !temServico_(p.servico)) return { ok: false, erro: 'dados' };
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(15000)) return { ok: false, erro: 'tente' };
  try {
    // Confere DE NOVO com a trava na mão: é isto que impede duas pessoas no mesmo horário.
    var livres = livres_(p.dia, p.servico, agora);
    if (livres.indexOf(p.hora) < 0) return { ok: false, erro: 'ocupado', livres: livres };
    var futuras = agenda_().getEvents(agora, new Date(agora.getTime() + (CONFIG.diasMax + 1) * 864e5), { search: 'SITE-' + fone });
    if (futuras.length >= CONFIG.maxPorTelefone) return { ok: false, erro: 'limite' };
    var ini = data_(p.dia, min_(p.hora)), fim = new Date(ini.getTime() + CONFIG.servicos[p.servico] * 6e4);
    agenda_().createEvent(p.servico + ' - ' + nome, ini, fim, { description: 'Marcado pelo site\nWhatsApp: ' + fone + '\nSITE-' + fone });
    return { ok: true, dia: p.dia, hora: p.hora, servico: p.servico };
  } finally { trava.releaseLock(); }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet(e) { return json_({ livres: livres_(e.parameter.dia, e.parameter.servico, new Date()) }); }
function doPost(e) {
  var p; try { p = JSON.parse(e.postData.contents) || {}; } catch (x) { return json_({ ok: false, erro: 'dados' }); }
  return json_(marcar_(p, new Date()));
}
