(() => {
const API = window.AGENDA_API, DEMO = window.AGENDA_DEMO;   // no ar: AGENDA_API = endereço do Apps Script da clínica
const SERV = ['Avaliação','Limpeza','Aparelho','Implante'], DS = ['dom','seg','ter','qua','qui','sex','sáb'];
const $ = i => document.getElementById(i), st = {}; let pedido = 0, enviando = false;
const br = d => d.slice(8) + '/' + d.slice(5, 7);
function op(txt, sub, fn) { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.setAttribute('aria-pressed', false);
  if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); }
  b.onclick = () => { if (enviando) return; [...b.parentNode.children].forEach(x => x.setAttribute('aria-pressed', x === b)); fn(); valida(); }; return b; }
const dica = t => { const s = document.createElement('span'); s.className = 'dica'; s.textContent = t; $('hora').replaceChildren(s); };
const aviso = (t, erro) => { $('msg').textContent = t; $('msg').className = erro ? 'erro' : ''; };
function valida() { $('ok').disabled = enviando || !(st.serv && st.dia && st.hora && $('nome').value.trim().length > 1 && /^\d{10,11}$/.test($('fone').value.replace(/\D/g, ''))); }
function mostra(l) { st.hora = null; l.length ? $('hora').replaceChildren(...l.map(h => op(h, '', () => { st.hora = h; aviso(''); }))) : dica('Nenhum horário livre neste dia. Tente outro.'); valida(); }
async function busca() { if (!st.serv || !st.dia) return; const n = ++pedido; st.hora = null; dica('Vendo os horários livres…'); valida();
  try { const j = API ? await (await fetch(API + '?' + new URLSearchParams({ dia: st.dia, servico: st.serv }))).json() : { livres: DEMO.livres(st.dia, st.serv) }; if (n === pedido) mostra(j.livres); }
  catch { if (n === pedido) dica('Não deu para carregar os horários. Toque no dia de novo.'); } }
SERV.forEach(s => $('serv').append(op(s, '', () => { st.serv = s; busca(); })));
for (let i = 0, n = 0; n < 14; i++) { const d = new Date(Date.now() - 108e5 + i * 864e5), w = d.getUTCDay(); if (!w || w === 6) continue; n++;
  const iso = d.toISOString().slice(0, 10); $('dia').append(op(br(iso), i ? DS[w] : 'hoje', () => { st.dia = iso; busca(); })); }
$('nome').oninput = $('fone').oninput = valida;
$('f').onsubmit = async ev => { ev.preventDefault(); valida(); if ($('ok').disabled) return; enviando = true; valida(); aviso('Confirmando…');
  try { const p = { nome: $('nome').value, fone: $('fone').value, dia: st.dia, hora: st.hora, servico: st.serv, empresa: $('empresa').value };
    const j = API ? await (await fetch(API, { method: 'POST', body: JSON.stringify(p) })).json() : DEMO.marcar(p);
    if (j.ok) { $('f').hidden = true; const s = document.createElement('strong'); s.textContent = `${j.servico}, ${br(j.dia)} às ${j.hora}`; const v = document.createElement('button'); v.type = 'button'; v.textContent = 'Marcar outro horário'; v.onclick = () => { $('feito').hidden = true; $('f').hidden = false; enviando = false; aviso(''); busca(); };
      $('feito').replaceChildren(API ? 'Horário reservado.' : 'Horário reservado (demonstração).', s, API ? 'Se precisar mudar, fale com a clínica pelo WhatsApp.' : 'Volte e veja: esse horário não aparece mais.', document.createElement('br'), v); $('feito').hidden = false; $('feito').focus(); return; }
    if (j.erro === 'ocupado') { const h = st.hora; mostra(j.livres); aviso(`O horário das ${h} acabou de ser marcado por outra pessoa. Escolha outro.`, true); }
    else aviso({ limite: 'Este WhatsApp já tem 2 consultas marcadas. Fale com a clínica.', dados: 'Confira o nome e o WhatsApp.' }[j.erro] || 'A agenda está cheia de pedidos agora. Tente de novo.', true);
  } catch { aviso('Sem conexão com a agenda. Antes de tentar de novo, confira a internet.', true); }
  enviando = false; valida(); };
})();
