// Só para a demonstração: guarda as marcações neste aparelho e usa as MESMAS regras do Agenda.gs.
(() => {
  const K = 'agenda-demo-' + location.pathname, ler = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } };
  const cal = { getEvents: (a, b, o) => ler().filter(e => e.i < +b && e.f > +a && (!o || e.d.includes(o.search))).map(e => ({ getStartTime: () => new Date(e.i), getEndTime: () => new Date(e.f) })),
    createEvent: (t, a, b, o) => localStorage.setItem(K, JSON.stringify([...ler(), { i: +a, f: +b, d: o.description }])) };
  window.CalendarApp = { getDefaultCalendar: () => cal };
  window.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) };
  window.AGENDA_DEMO = { livres: (dia, s) => livres_(dia, s, new Date()), marcar: p => marcar_(p, new Date()) };
})();
