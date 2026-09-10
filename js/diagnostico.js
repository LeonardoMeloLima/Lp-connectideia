const WA = 'https://wa.me/5519991697179';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function initDiagnostico(ci) {
  const root = document.getElementById('diagnostico');
  const steps = [...root.querySelectorAll('.diag__step')];
  const progress = root.querySelector('[data-progress]');
  let lead, current, isProcessing = false, opener = null;

  const focusables = () => [...root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')]
    // offsetParent is null for position:fixed elements (e.g. .diag__close)
    // even when they're visible, so it can't be used as the visibility check
    // here; checkVisibility() handles that case correctly.
    .filter(el => el.checkVisibility?.() ?? (el.offsetParent !== null));

  const reset = () => { lead = { phase: '', bottleneck: '', site: '', timing: '', email: '', whatsapp: '', aiSummary: '' }; isProcessing = false; go('1'); };
  const go = id => {
    steps.forEach(s => s.classList.toggle('is-current', s.dataset.step === id));
    current = root.querySelector(`[data-step="${id}"]`);
    progress.textContent = id === 'done' ? 'Concluído' : `Passo ${id} de 6`;
    if (!ci.reduced) gsap.from(current.children, { y: 20, opacity: 0, stagger: .08, duration: .8 });
    current.querySelector('input')?.focus();
  };
  const open = e => {
    opener = e?.currentTarget || document.activeElement;
    root.hidden = false; document.body.style.overflow = 'hidden'; ci.lenis?.stop(); reset();
  };
  const close = () => {
    if (isProcessing) return;
    root.hidden = true; document.body.style.overflow = ''; ci.lenis?.start();
    opener?.focus?.();
  };

  document.querySelectorAll('[data-open-diagnostico]').forEach(b => b.addEventListener('click', open));
  root.querySelector('[data-close]').addEventListener('click', close);
  addEventListener('keydown', e => {
    if (root.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    // Focus trap: cycle Tab/Shift+Tab within the dialog while it's open.
    if (e.key === 'Tab') {
      const items = focusables();
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!items.includes(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });

  const s1 = root.querySelector('[data-step="1"]');
  const emailErr = s1.querySelector('.diag__error');
  s1.addEventListener('submit', e => {
    e.preventDefault();
    const val = e.target.email.value.trim();
    if (!EMAIL_RE.test(val)) { emailErr.hidden = false; return; }
    emailErr.hidden = true;
    lead.email = val; go('2');
  });
  root.querySelector('[data-step="2"]').addEventListener('click', e => { const v = e.target.dataset.value; if (v) { lead.phase = v; go('3'); } });
  root.querySelector('[data-step="3"]').addEventListener('click', e => { const v = e.target.dataset.value; if (v) { lead.bottleneck = v; go('4'); } });

  const s4 = root.querySelector('[data-step="4"]'); const result = s4.querySelector('.diag__result');
  s4.addEventListener('submit', async e => {
    e.preventDefault(); lead.site = e.target.site.value.trim();
    result.className = 'diag__result is-loading';
    const [neg, gap, acao] = ['negocio', 'gap', 'acao'].map(k => result.querySelector(`[data-${k}]`));
    try {
      const r = await fetch('/api/analyze?t=' + Date.now(), { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: lead.site, phase: lead.phase, bottleneck: lead.bottleneck }) });
      const data = await r.json();
      if (!data.skipped && data.analysis) {
        lead.aiSummary = `${data.analysis.negocio} | ${data.analysis.gap} | ${data.analysis.acao}`;
        neg.innerHTML = `🏢 <strong>${data.analysis.negocio}</strong>`; gap.textContent = `⚠️ ${data.analysis.gap}`; acao.innerHTML = `🚀 <strong>${data.analysis.acao}</strong>`;
      } else if (data.skipped === 'SCRAPE_FAIL') {
        lead.aiSummary = 'Análise baseada em perfil';
        neg.innerHTML = '🏢 <strong>Diagnóstico de Perfil</strong>'; gap.textContent = `Não conseguimos ler todos os detalhes do seu site agora, mas identificamos seu perfil de ${lead.phase || 'negócio'}.`;
        acao.innerHTML = `🚀 <strong>Sugestão:</strong> Focar em resolver seu gargalo de ${lead.bottleneck || 'crescimento'} com uma solução personalizada.`;
      } else {
        lead.aiSummary = 'Diagnóstico estratégico preparado';
        neg.innerHTML = '🏢 <strong>Diagnóstico Estratégico</strong>'; gap.textContent = `Analisei seu momento atual como ${lead.phase || 'negócio'} e preparei recomendações para seu gargalo de ${lead.bottleneck || 'crescimento'}.`;
        acao.innerHTML = '🚀 <strong>Plano de Ação:</strong> Clique abaixo para prosseguir para o plano de execução personalizado.';
      }
    } catch {
      lead.aiSummary = 'Análise simplificada';
      neg.innerHTML = '🏢 <strong>Diagnóstico Estratégico</strong>'; gap.textContent = `Preparamos recomendações focadas em ${lead.bottleneck || 'otimização'} com base nos seus dados capturados.`;
      acao.innerHTML = '🚀 <strong>Ação:</strong> Clique abaixo para salvar e prosseguir com o seu planejamento.';
    }
    result.className = 'diag__result is-ready';
  });
  s4.querySelector('[data-next]').addEventListener('click', () => go('5'));
  root.querySelector('[data-step="5"]').addEventListener('click', e => { const v = e.target.dataset.value; if (v) { lead.timing = v; go('6'); } });

  const s6 = root.querySelector('[data-step="6"]');
  const waErr = s6.querySelector('[data-error-whatsapp]');
  const saveErr = s6.querySelector('[data-error-save]');
  s6.addEventListener('submit', async e => {
    e.preventDefault();
    const val = e.target.whatsapp.value.trim();
    if (val.replace(/\D/g, '').length < 8) { waErr.hidden = false; return; }
    waErr.hidden = true; saveErr.hidden = true;
    lead.whatsapp = val;
    isProcessing = true;
    // The lead reaching the sales team's WhatsApp must never be lost: never
    // gate the handoff on save-lead's outcome. fetch() does not reject on
    // HTTP error status (e.g. a genuine 500), so a non-ok response is only
    // used to surface the inline warning — WhatsApp still opens either way.
    const r = await fetch('/api/save-lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) }).catch(() => null);
    if (!r || !r.ok) saveErr.hidden = false;
    const parts = (lead.aiSummary || '').split(' | ');
    const msg = "*🚀 Novo Diagnóstico ConnectIdeia*\n\n" +
      "*👤 E-mail:* " + lead.email + "\n" + "*📊 Fase:* " + lead.phase + "\n" + "*⚠️ Gargalo:* " + lead.bottleneck + "\n" +
      "*🔗 Site:* " + lead.site + "\n" + "*⏳ Prioridade:* " + lead.timing + "\n" + "*📱 WhatsApp Lead:* " + lead.whatsapp + "\n\n" +
      "*🤖 Análise IA:* \n_" + (parts[0] || parts[1] || 'Diagnóstico preparado') + "_\n\n" + "Gostaria de agendar uma reunião para discutir esses pontos.";
    go('done');
    setTimeout(() => { window.open(WA + '?text=' + encodeURIComponent(msg), '_blank'); isProcessing = false; }, 800);
  });
}
