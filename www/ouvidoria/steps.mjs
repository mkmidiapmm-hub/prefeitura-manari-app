// Organiza o formulário em etapas. O envio e as regras continuam em app.mjs.
export function mountSteps(document) {
  const $ = id => document.getElementById(id), form = $('create'), panels = [...form.querySelectorAll('[data-step]')], items = [...$('step-list').children];
  let step = 1;
  const message = text => { $('step-message').textContent = text; $('step-message').hidden = !text; };
  const chosen = id => $(id).selectedOptions[0]?.textContent || '';
  function review() {
    const rows = [['Tipo', chosen('kind')], ['Identificação', $('anonymous').checked ? 'Sem vincular minha conta' : 'Com minha conta'], ['Secretaria', chosen('department')], ['Assunto', $('subject').value], ['Relato', $('description').value]];
    if (!$('other').disabled) rows.splice(3, 0, ['Do que se trata', $('other').value]);
    if (!$('service-problem').disabled) rows.push(['Problema', chosen('service-problem')], ['Local', [$('service-location').value, $('service-number').value, $('service-reference').value].filter(Boolean).join(' — ')]);
    $('step-review').replaceChildren(...rows.flatMap(([k, v]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; return [dt, dd]; }));
  }
  function show(next, focus = true) {
    step = next; message(''); if (step === 4) review();
    panels.forEach(p => { p.hidden = Number(p.dataset.step) !== step; });
    items.forEach((li, i) => { if (i + 1 === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); li.classList.toggle('done', i + 1 < step); });
    $('step-back').hidden = step === 1; $('step-next').hidden = step === 4;
    if (focus) (step === 4 ? panels[3].querySelector('button') : panels[step - 1].querySelector('select,input,textarea'))?.focus();
  }
  function advance() {
    const invalid = [...panels[step - 1].querySelectorAll('select,input,textarea')].find(c => !c.disabled && !c.checkValidity());
    if (invalid) { invalid.reportValidity(); return; }
    if (step === 1 && !$('anonymous').checked && $('logout').hidden) { message('Para este tipo de manifestação, entre na sua conta em “Sua conta”, logo acima. Denúncias podem ser enviadas sem vincular a conta.'); return; }
    if (step === 2 && !$('service-location').disabled && !$('service-number').value.trim() && !$('service-reference').value.trim()) { message('Informe o número próximo ou um ponto de referência.'); return; }
    show(step + 1);
  }
  $('step-next').onclick = advance; $('step-back').onclick = () => show(step - 1);
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && step < 4 && e.target.matches('input')) { e.preventDefault(); advance(); } });
  form.addEventListener('reset', () => setTimeout(() => show(1, false)));
  $('step-list').hidden = $('step-nav').hidden = $('step-review').hidden = false; show(1, false);
}
if (typeof document !== 'undefined' && document.documentElement.dataset.ouvidoria === 'live') mountSteps(document);
