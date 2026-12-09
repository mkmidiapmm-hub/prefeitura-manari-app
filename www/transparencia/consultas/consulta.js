'use strict';
const byId = id => document.getElementById(id);
const columns = Array.from(document.querySelectorAll('th'), th => th.textContent);
const normalize = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let records = [];
let filtered = [];
function render() {
  const query = normalize(byId('query').value.trim());
  filtered = records.filter(row => (!byId('year').value || row.Data.slice(0,4) === byId('year').value)
    && (!byId('month').value || row.Data.slice(5,7) === byId('month').value)
    && columns.some(column => normalize(row[column] ?? '').includes(query)));
  const body = document.querySelector('tbody');
  body.replaceChildren();
  for (const row of filtered) {
    const tr = body.insertRow();
    for (const column of columns) {
      const cell = tr.insertCell();
      const value = row[column] ?? '';
      if (column === 'Documento' && value) {
        const url = new URL(value, location.href);
        if (url.protocol === 'https:' || url.origin === location.origin) {
          const a = document.createElement('a');
          a.href = url.href;
          a.textContent = 'Abrir documento';
          cell.append(a);
        }
      } else cell.textContent = value;
    }
  }
  byId('status').textContent = records.length ? filtered.length + ' registro(s) encontrado(s).' : 'Aguardando publicação dos dados oficiais pelo setor responsável.';
  byId('csv').disabled = byId('pdf').disabled = !filtered.length;
}
byId('csv').onclick = () => {
  const quote = value => '"' + String(value ?? '').replace(/^[\s]*[=+@-]/, match => "'" + match).replaceAll('"','""') + '"';
  const lines = [columns, ...filtered.map(row => columns.map(column => row[column]))];
  const url = URL.createObjectURL(new Blob(['\ufeff',lines.map(line => line.map(quote).join(';')).join('\r\n')], {type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = location.pathname.split('/').filter(Boolean).pop() + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
byId('pdf').onclick = () => window.print();
async function load() {
  const response = await fetch('./dados.json', {cache:'no-store'});
  if (!response.ok) throw Error();
  const data = await response.json();
  records = data.registros;
  byId('updated').textContent = 'Última atualização dos dados: ' + (data.atualizado || 'aguardando a primeira publicação');
  for (const y of [...new Set(records.map(row => row.Data.slice(0,4)))].sort().reverse()) byId('year').add(new Option(y,y));
  for (let m=1;m<=12;m++) {const month = String(m).padStart(2,'0'); byId('month').add(new Option(month,month));}
  document.querySelector('form').oninput = render;
  document.querySelector('form').onsubmit = e => {e.preventDefault();render();};
  render();
}
load().catch(() => {byId('status').textContent = 'Falha ao carregar os dados. Atualize a página para tentar novamente.';});
