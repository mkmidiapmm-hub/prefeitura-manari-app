// Prefeitura de Manari — CMS Setorial responsivo V5
(() => {
  if (window.ManariSectorCMS) return;
  const CFG = window.MANARI_CONFIG || {};
  const U=window.ManariTransparencyUtils;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  let client=null, session=null, staff=null, schemas=[], activeModule=null, records=[], groups=[], selectedSector=null, requestEpoch=0;
  let trainingProfile=null;
  const trainingMessage='Modo de treinamento: nenhuma alteração será gravada no portal.';
  const sectorNames={administracao:'Administração',financas:'Finanças',rh:'Recursos Humanos',obras:'Infraestrutura e Obras',convenios:'Convênios e Emendas',licitacoes:'Licitações e Contratos',saude:'Saúde',educacao:'Educação',ouvidoria:'Ouvidoria e e-SIC',juridico:'Jurídico',controle_interno:'Controle Interno',assistencia:'Assistência Social',agricultura:'Agricultura',transportes:'Transportes',patrimonio:'Patrimônio e Frota',esportes:'Esporte'};
  // A lista de abas é derivada das permissões efetivas, nunca de parâmetros da URL.
  function sectorGroups(profile,moduleSchemas,departments){
    if(!profile||profile.active===false)return [];
    const permitted=moduleSchemas.filter(m=>m.active!==false&&(profile.role==='admin'||(profile.can_manage_documents===true&&Array.isArray(profile.modules)&&profile.modules.includes(m.module))));
    if(profile.role!=='admin'){
      const d=departments.find(d=>d.code===profile.department||d.name===profile.department);
      return permitted.length?[{id:d?.code||'meu_setor',name:d?.name||profile.department||'Meu setor',modules:permitted}]:[];
    }
    const byCode=new Map();
    for(const m of permitted){
      const code=m.department_code||'outros';
      if(!byCode.has(code))byCode.set(code,{id:code,name:departments.find(d=>d.code===code)?.name||sectorNames[code]||'Outros módulos',modules:[]});
      byCode.get(code).modules.push(m);
    }
    const order=new Map(departments.map((d,i)=>[d.code,i]));
    return [...byCode.values()].sort((a,b)=>(order.get(a.id)??999)-(order.get(b.id)??999)||a.name.localeCompare(b.name,'pt-BR'));
  }
  const consultationSlugs={"obras_publicas":"obras","obras_medicoes":"execucao-obras","obras_paralisadas":"obras-paralisadas","emendas":"emendas","ordem_pagamentos":"pagamentos","divida_ativa":"divida-ativa","renuncias_receitas":"renuncias","concursos_selecoes":"concursos","sancionados":"sancionados","esic_sigilo":"classificados","esic_desclassificadas":"desclassificados","esic_relatorios":"relatorio-esic","carta_servicos":"carta","satisfacao":"satisfacao","governo_digital":"governo-digital","saude_servicos":"unidades-saude","saude_filas":"regulacao","saude_estoques":"medicamentos","conselho_fundeb":"fundeb","transporte_escolar":"transporte-escolar","ouvidoria_relatorios":"relatorio-ouvidoria","dados_abertos":"dados-abertos"};
  const consultationUrl=module=>Object.hasOwn(consultationSlugs,module)?'transparencia/consultas/'+consultationSlugs[module]+'/':'transparencia/?mod='+encodeURIComponent(module);

  async function getClient(){
    if(client)return client;
    if(!CFG.supabaseUrl||!CFG.supabaseAnonKey)return null;
    for(let i=0;i<80;i++){
      if(window.supabase?.createClient){
        client=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
        return client;
      }
      await new Promise(r=>setTimeout(r,100));
    }
    return null;
  }
  async function identity(){
    const c=await getClient(); if(!c)return false;
    const {data}=await c.auth.getSession(); session=data?.session||null;
    if(!session)return false;
    const {data:s}=await c.from('portal_staff_members').select('*').eq('user_id',session.user.id).eq('active',true).maybeSingle();
    staff=s||null; return !!staff;
  }
  function allowed(module){
    if(!staff)return false;
    if(staff.role==='admin')return true;
    if(!staff.can_manage_documents)return false;
    const mods=staff.modules||[];
    return mods.includes(module);
  }
  async function loadSchemas(){
    const c=await getClient();
    const {data,error}=await c.from('portal_module_schemas').select('*').eq('active',true).order('sort_order');
    if(error)throw error;
    schemas=(data||[]).filter(s=>allowed(s.module));
    const {data:departments}=await c.from('portal_departments').select('code,name,sort_order').eq('active',true).order('sort_order');
    groups=sectorGroups(staff,schemas,departments||[]);
    // A autorização do banco continua sendo a fonte de verdade para leitura e gravação.
    staffDepartmentAliases=staff.role==='admin'?[]:[staff.department,...(departments||[]).filter(d=>[d.code,d.name].includes(staff.department)).flatMap(d=>[d.code,d.name])].filter(Boolean);
  }
  let staffDepartmentAliases=[];
  async function loadRecords(module){
    if(!allowed(module))throw Error('Módulo não autorizado.');
    const c=await getClient(),result=[];
    if(staff.role!=='admin'&&!staffDepartmentAliases.length)return result;
    for(let offset=0;;offset+=1000){
      let query=c.from('portal_records').select('*').eq('module',module);
      if(staff.role!=='admin')query=query.in('department',[...new Set(staffDepartmentAliases)]);
      const {data,error}=await query.order('updated_at',{ascending:false}).order('id').range(offset,offset+999);
      if(error)throw error;result.push(...(data||[]));if(!data||data.length<1000)break;
    }
    return result;
  }
  function ensure(){
    if(document.querySelector('.mpcms-overlay'))return;
    const el=document.createElement('div');el.className='mpcms-overlay';
    el.innerHTML=`<section class="mpcms-shell" role="dialog" aria-modal="true" aria-label="Sistema de Gestão do Portal"><aside class="mpcms-side"><div class="mpcms-brand"><img src="app-icon-192.png" alt=""><div><b>MANARI</b><span>Gestão do Portal</span></div></div><div class="mpcms-user"></div><nav class="mpcms-modules" aria-label="Módulos do setor"></nav><button class="mpcms-exit" type="button">Voltar à central administrativa</button><button class="mpcms-logout" type="button">Sair da conta</button></aside><main class="mpcms-main"><header class="mpcms-top"><button class="mpcms-mobile-menu" type="button" aria-label="Abrir menu">☰</button><div><h1>Central de Gestão do Portal</h1><p></p></div><button class="mpcms-close" type="button" aria-label="Fechar">×</button></header><nav class="mpcms-sector-tabs" aria-label="Setores autorizados"></nav><div class="mpcms-view"></div></main></section>`;
    document.body.appendChild(el);
    el.querySelector('.mpcms-close').addEventListener('click',close);
    el.querySelector('.mpcms-exit').addEventListener('click',()=>{close();window.ManariPortalAuth?.openCentral?.();});
    el.querySelector('.mpcms-logout').addEventListener('click',async()=>{if(trainingProfile){await exitTraining();return;}const c=await getClient();const {error}=await c.auth.signOut();if(error){alert(error.message);return;}close();staff=null;session=null;schemas=[];groups=[];records=[];window.ManariPortalAuth?.open();});
    el.querySelector('.mpcms-mobile-menu').addEventListener('click',()=>el.querySelector('.mpcms-side').classList.toggle('open')); el.addEventListener('click',e=>{if(innerWidth<=900&&el.querySelector('.mpcms-side.open')&&!e.target.closest('.mpcms-side')&&!e.target.closest('.mpcms-mobile-menu'))el.querySelector('.mpcms-side').classList.remove('open')});
  }
  function close(){requestEpoch++;trainingProfile=null;document.querySelector('.mpcms-overlay')?.classList.remove('open');document.querySelector('.mpcms-side')?.classList.remove('open');document.body.style.overflow='';}
  async function open(module){
    ensure();
    const ok=await identity();
    if(!ok){window.ManariPortalAuth?.openCentral?.();return false;}
    trainingProfile=null;renderTrainingBanner();
    await loadSchemas();
    selectedSector=staff.role==='admin'?null:(groups[0]?.id||null);
    activeModule=null;records=[];
    document.querySelector('.mpcms-overlay').classList.add('open');document.body.style.overflow='hidden';
    const target=module&&schemas.find(s=>s.module===module);
    if(target){await openModule(target.module);return true;}
    if(!groups.length){renderSidebar();renderSectorTabs();renderNoAccess();return true;}
    showSector(selectedSector);return true;
  }
  // Preview uses the existing employee CMS, never authenticates as another person.
  function trainingOptions(overview){
    const departments=(overview.departments||[]).filter(d=>d.active!==false);
    const people=(overview.staff||[]).filter(p=>p.active&&p.role!=='admin');
    const activeEmails=new Set((overview.staff||[]).map(p=>String(p.email||'').toLowerCase()).filter(Boolean));
    const seen=new Set();
    const invites=(overview.invites||[]).filter(p=>{
      const email=String(p.email||'').toLowerCase();
      if(!email||activeEmails.has(email)||seen.has(email)||p.role==='admin'||p.accepted_at||!(Date.parse(p.expires_at)>Date.now()))return false;
      seen.add(email);return true;
    }).map(p=>({...p,department:p.department_code,active:true,invited:true}));
    const result=[];
    for(const p of [...people,...invites]){
      const d=departments.find(d=>[d.code,d.name].includes(p.department));if(!d)continue;
      result.push({label:(p.full_name||p.email||d.name)+' — '+d.name+(p.invited?' (convite pendente)':''),profile:{full_name:p.full_name||p.email,department:d.name,role:p.role,active:true,modules:Array.isArray(p.modules)?p.modules.filter(m=>(d.modules||[]).includes(m)):[],can_manage_documents:!!p.can_manage_documents}});
    }
    for(const d of departments)for(const role of ['manager','staff']){
      const label=role==='manager'?'Gestor':'Supervisor';
      result.push({label:d.name+' — '+label+' (perfil de treinamento)',profile:{full_name:label+' do setor',department:d.name,role,active:true,modules:d.modules||[],can_manage_documents:!!d.can_manage_documents}});
    }
    return result;
  }
  function renderTrainingBanner(){
    const shell=document.querySelector('.mpcms-main');if(!shell)return;
    shell.querySelector('[data-training-banner]')?.remove();
    if(!trainingProfile)return;
    const banner=document.createElement('div');banner.dataset.trainingBanner='';banner.setAttribute('role','status');banner.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:8px;justify-content:space-between;background:#fff3cd;color:#543b0b;padding:10px 16px;font-size:13px;border-bottom:1px solid #dfc27d;';
    const label=document.createElement('strong');label.textContent='Treinamento — '+trainingProfile.full_name+' • somente simulação';
    const exit=document.createElement('button');exit.type='button';exit.className='mpcms-secondary';exit.textContent='Voltar ao administrador';exit.onclick=exitTraining;
    banner.append(label,exit);shell.querySelector('.mpcms-top').after(banner);
  }
  async function exitTraining(){trainingProfile=null;await open();}
  async function chooseTraining(){
    if(trainingProfile||staff?.role!=='admin')return;
    const epoch=++requestEpoch,host=document.querySelector('.mpcms-view');host.textContent='Carregando perfis de treinamento…';
    try{
      const r=await client.rpc('admin_portal_overview');if(epoch!==requestEpoch)return;if(r.error)throw r.error;
      const options=trainingOptions(r.data||{});
      host.innerHTML='<section class="mpcms-form-card"><button class="mpcms-secondary" data-training-back>← Voltar</button><h2>Visualizar como funcionário</h2><p>Abra a mesma área de trabalho usada pelo responsável. A conta master continua conectada e nenhuma gravação é realizada durante o treinamento.</p><div class="mpcms-workspace-grid"></div></section>';
      host.querySelector('[data-training-back]').onclick=()=>showSector(null);
      const grid=host.querySelector('.mpcms-workspace-grid');
      for(const option of options){const b=document.createElement('button');b.type='button';b.className='mpcms-workspace-card';const title=document.createElement('strong');title.textContent=option.label;b.append(title);b.onclick=()=>startTraining(option.profile);grid.append(b);}
    }catch(e){if(epoch===requestEpoch){host.textContent='Não foi possível carregar os perfis: '+(e.message||'erro de conexão');const b=document.createElement('button');b.className='mpcms-secondary';b.textContent='Voltar';b.onclick=()=>showSector(null);host.append(b);}}
  }
  async function startTraining(profile){
    if(trainingProfile||staff?.role!=='admin')return;
    // Verify the authenticated principal again; do not grant a new session or role.
    if(!await identity()||staff.role!=='admin')return;
    const old=staff;
    try{trainingProfile=profile;staff={...profile};await loadSchemas();selectedSector=groups[0]?.id||null;renderTrainingBanner();if(groups.length)showSector(selectedSector);else{renderSidebar();renderSectorTabs();renderNoAccess();}}
    catch(e){trainingProfile=null;staff=old;renderTrainingBanner();await open();alert(e.message||'Não foi possível abrir a simulação.');}
  }
  function reviewTrainingClient(real,profile,scope){
    const catalog=window.ManariTransparencyCatalog?.criteria||[];
    const modules=new Set(scope.map(s=>s.module));
    const dept=groups[0]?.id;
    const ids=catalog.filter(c=>modules.has('controle_interno')||(modules.has(c.module)&&c.department===dept)).map(c=>c.id);
    return {from(table){if(table!=='portal_pntp_reviews')throw Error(trainingMessage);return {
      select(columns){return ids.length?real.from(table).select(columns).in('criterion_id',ids):Promise.resolve({data:[],error:null});},
      upsert(){throw Error(trainingMessage);}
    };}};
  }
  function renderNoAccess(){document.querySelector('.mpcms-view').innerHTML='<div class="mpcms-empty"><strong>Nenhum módulo autorizado.</strong><span>Peça ao administrador para liberar o setor correto para este usuário.</span></div>';}
  function renderSectorTabs(){
    const nav=document.querySelector('.mpcms-sector-tabs');
    const all=staff.role==='admin'?'<button type="button" data-sector-home aria-pressed="'+(selectedSector===null)+'">Visão geral</button>':'';
    nav.innerHTML=all+groups.map(g=>'<button type="button" data-sector-tab="'+esc(g.id)+'" aria-pressed="'+(selectedSector===g.id)+'">'+esc(g.name)+'</button>').join('');
    nav.querySelector('[data-sector-home]')?.addEventListener('click',()=>showSector(null));
    nav.querySelectorAll('[data-sector-tab]').forEach(b=>b.addEventListener('click',()=>showSector(b.dataset.sectorTab)));
  }
  function showSector(id){
    if(id===null&&staff.role!=='admin')return;
    const group=groups.find(g=>g.id===id);
    if(id!==null&&!group)return;
    requestEpoch++;activeModule=null;records=[];selectedSector=id;
    renderSectorTabs();renderSidebar();
    document.querySelector('.mpcms-side')?.classList.remove('open');
    document.querySelector('.mpcms-top p').textContent=group?.name||'Visão geral dos setores';
    const host=document.querySelector('.mpcms-view');
    if(!group){
      host.innerHTML='<div class="mpcms-workspace-head"><span class="mpcms-kicker">GESTÃO MUNICIPAL</span><h2>Setores da Prefeitura</h2><p>Escolha um setor para acessar seus serviços, documentos e publicações. As áreas permanecem conectadas ao mesmo portal.</p><button type="button" class="mpcms-primary" data-training-picker>Visualizar como funcionário</button></div><div class="mpcms-workspace-grid">'+groups.map(g=>'<button type="button" class="mpcms-workspace-card" data-open-sector="'+esc(g.id)+'"><span class="mpcms-card-symbol" aria-hidden="true">▦</span><strong>'+esc(g.name)+'</strong><small>'+g.modules.length+' módulo(s) disponível(is)</small><span class="mpcms-card-action">Abrir setor →</span></button>').join('')+'</div>';
      host.querySelector('[data-training-picker]').onclick=chooseTraining;
      host.querySelectorAll('[data-open-sector]').forEach(b=>b.onclick=()=>showSector(b.dataset.openSector));return;
    }
    host.innerHTML='<div class="mpcms-workspace-head"><span class="mpcms-kicker">ÁREA DE TRABALHO</span><h2>'+esc(group.name)+'</h2><p>Escolha a informação que deseja atualizar. '+(roleCanPublish()?'Você pode revisar e publicar registros autorizados.':'Você pode cadastrar e preparar rascunhos para revisão.')+'</p></div><div class="mpcms-workspace-grid">'+group.modules.map(m=>'<button type="button" class="mpcms-workspace-card" data-open-work-module="'+esc(m.module)+'"><span class="mpcms-card-symbol" aria-hidden="true">▤</span><strong>'+esc(m.title)+'</strong><small>'+esc(m.description||'Cadastro e gestão das informações oficiais')+'</small><span class="mpcms-card-action">Abrir módulo →</span></button>').join('')+'</div>';
    host.querySelectorAll('[data-open-work-module]').forEach(b=>b.onclick=()=>openModule(b.dataset.openWorkModule));
  }
  function renderSidebar(){
    const user=document.querySelector('.mpcms-user');
    user.innerHTML='<strong>'+esc(staff.full_name||staff.email||'Responsável')+'</strong><span>'+esc(staff.department||'Prefeitura de Manari')+'</span><small>'+esc(staff.role==='admin'?'Administrador geral':staff.role==='manager'?'Secretário / Coordenador':'Supervisor')+'</small>';
    const nav=document.querySelector('.mpcms-modules'),group=groups.find(g=>g.id===selectedSector);
    nav.innerHTML='<button type="button" data-workspace-home><span>▦</span><div><b>'+esc(group?'Início do setor':'Setores da Prefeitura')+'</b><small>Área de trabalho</small></div></button><button type="button" data-pntp-review><span>✓</span><div><b>Pendências da Transparência</b><small>Conferência dos critérios PNTP</small></div></button>'+(group?.modules||[]).map(m=>'<button type="button" data-cms-module="'+esc(m.module)+'"><span>▤</span><div><b>'+esc(m.title)+'</b><small>'+esc(m.description||'')+'</small></div></button>').join('');
    nav.querySelector('[data-workspace-home]').onclick=()=>showSector(selectedSector);
    nav.querySelector('[data-pntp-review]').onclick=()=>{requestEpoch++;activeModule=null;records=[];document.querySelector('.mpcms-side').classList.remove('open');document.querySelector('.mpcms-top p').textContent='Pendências da Transparência';const host=document.querySelector('.mpcms-view');const inner=document.createElement('div');host.replaceChildren(inner);window.ManariPntpReview.open({client:trainingProfile?reviewTrainingClient(client,staff,schemas):client,staff,schemas,host:inner});};
    nav.querySelectorAll('[data-cms-module]').forEach(b=>{b.classList.toggle('active',b.dataset.cmsModule===activeModule);b.addEventListener('click',()=>openModule(b.dataset.cmsModule));});
  }
  async function openModule(module){
    const schema=schemas.find(s=>s.module===module),group=groups.find(g=>g.modules.some(m=>m.module===module));
    if(!schema||!group||!allowed(module))return;
    const epoch=++requestEpoch;
    selectedSector=group.id;activeModule=module;records=[];renderSectorTabs();renderSidebar();
    document.querySelector('.mpcms-side')?.classList.remove('open');
    document.querySelector('.mpcms-top p').textContent=group.name+' • '+schema.title;
    const view=document.querySelector('.mpcms-view');view.innerHTML='<div class="mpcms-loading">Carregando registros…</div>';
    try{const data=await loadRecords(module);if(epoch!==requestEpoch)return;records=data;renderModule(schema);}catch(e){if(epoch===requestEpoch)view.innerHTML='<div class="mpcms-empty"><strong>Não foi possível carregar.</strong><span>'+esc(e.message||'Erro de conexão')+'</span></div>';}
  }
  function statusLabel(s){return s==='published'?'Publicado':s==='archived'?'Arquivado':'Rascunho';}
  function roleCanPublish(){return ['admin','manager','rh'].includes(staff?.role)}
  function renderModule(schema){
    const published=records.filter(r=>r.status==='published').length,draft=records.filter(r=>r.status==='draft').length,archived=records.filter(r=>r.status==='archived').length;
    const view=document.querySelector('.mpcms-view');
    view.innerHTML=`<section class="mpcms-module-head"><div><span class="mpcms-kicker">MÓDULO</span><h2>${esc(schema.title)}</h2><p>${esc(schema.description||'Gerencie as informações oficiais deste módulo.')}</p></div><div class="mpcms-row-actions"><a href="${esc(consultationUrl(schema.module))}" target="_blank" rel="noopener">Ver consulta pública</a><button class="mpcms-secondary" data-import>Importar CSV</button><button class="mpcms-primary" type="button" data-new>+ Adicionar novo</button></div></section><section class="mpcms-stats"><div><b>${records.length}</b><span>Total</span></div><div><b>${published}</b><span>Publicados</span></div><div><b>${draft}</b><span>Rascunhos</span></div><div><b>${archived}</b><span>Arquivados</span></div></section><section class="mpcms-toolbar"><input type="search" placeholder="Pesquisar registros deste módulo…" data-search><select data-status><option value="">Todos os status</option><option value="published">Publicado</option><option value="draft">Rascunho</option><option value="archived">Arquivado</option></select></section><div class="mpcms-table-wrap"><table class="mpcms-table"><thead><tr><th>Registro</th><th>Atualizado</th><th>Status</th><th>Ações</th></tr></thead><tbody></tbody></table></div><div class="mpcms-empty-table"></div>`;
    view.querySelector('[data-import]').onclick=()=>renderImport(schema);
    view.querySelector('[data-new]').addEventListener('click',()=>renderForm(schema));
    view.querySelector('[data-search]').addEventListener('input',()=>renderRows(schema));
    view.querySelector('[data-status]').addEventListener('change',()=>renderRows(schema));
    renderRows(schema);
  }
  function renderRows(schema){
    const view=document.querySelector('.mpcms-view');if(!view)return;
    const q=norm(view.querySelector('[data-search]')?.value),st=view.querySelector('[data-status]')?.value||'';
    const rows=records.filter(r=>(!st||r.status===st)&&(!q||norm([r.title,r.summary,JSON.stringify(r.data)].join(' ')).includes(q)));
    const tbody=view.querySelector('tbody'),empty=view.querySelector('.mpcms-empty-table');
    tbody.innerHTML=rows.map(r=>`<tr><td><b>${esc(r.title)}</b><small>${esc(r.summary||'Sem resumo')}</small></td><td>${esc(new Date(r.updated_at).toLocaleDateString('pt-BR'))}</td><td><span class="mpcms-status ${esc(r.status)}">${statusLabel(r.status)}</span></td><td><div class="mpcms-row-actions"><button data-view="${r.id}" title="Visualizar">◉</button>${(roleCanPublish()||r.status==='draft')?`<button data-edit="${r.id}" title="Editar">✎</button>`:''}${roleCanPublish()&&r.status!=='published'?`<button data-publish="${r.id}" title="Publicar">✓</button>`:''}${roleCanPublish()&&r.status!=='archived'?`<button data-archive="${r.id}" title="Arquivar">⌑</button>`:''}</div></td></tr>`).join('');
    empty.innerHTML=rows.length?'':'<div class="mpcms-empty"><strong>Nenhum registro encontrado.</strong><span>Use “Adicionar novo” para cadastrar a primeira informação deste módulo.</span></div>';
    tbody.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>renderForm(schema,records.find(r=>r.id===b.dataset.edit))));
    tbody.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>renderPreview(schema,records.find(r=>r.id===b.dataset.view))));
    tbody.querySelectorAll('[data-publish]').forEach(b=>b.addEventListener('click',()=>changeStatus(b.dataset.publish,'published')));
    tbody.querySelectorAll('[data-archive]').forEach(b=>b.addEventListener('click',()=>changeStatus(b.dataset.archive,'archived')));
  }
  async function changeStatus(id,status){
    if(trainingProfile){alert(trainingMessage);return;}
    if(!roleCanPublish())return;
    if(status==='published'){const r=records.find(r=>r.id===id),schema=schemas.find(s=>s.module===r?.module);const errors=U.validate(schema,r);if(errors.length){alert(errors.join('\n'));renderForm(schema,r);return;}}
    const c=await getClient();const {data,error}=await c.from('portal_records').update({status}).eq('id',id).select('id');if(error||!data?.length){alert(error?.message||'Registro não alterado: verifique sua permissão.');return;}await openModule(activeModule);
  }
  function inputFor(field,value){
    const v=value??''; const req=field.required?' required':''; const key=esc(field.key),label=esc(field.label||field.key);
    if(field.type==='textarea')return `<label>${label}<textarea name="${key}"${req}>${esc(v)}</textarea></label>`;
    if(field.type==='select')return `<label>${label}<select name="${key}"${req}><option value="">Selecione</option>${(field.options||[]).map(o=>`<option value="${esc(o)}"${String(v)===String(o)?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
    if(field.type==='currency')return `<label>${label}<input type="number" min="0" step="0.01" inputmode="decimal" name="${key}" value="${esc(v)}"${req}></label>`;
    return `<label>${label}<input type="${['date','month','number','email','url'].includes(field.type)?field.type:'text'}" name="${key}" value="${esc(v)}"${field.type==='number'?' min="0"':''}${req}></label>`;
  }
  function renderForm(schema,record){
    const view=document.querySelector('.mpcms-view'),data=record?.data||{};
    view.innerHTML=`<div class="mpcms-form-page"><button class="mpcms-back" type="button">← Voltar para ${esc(schema.title)}</button><div class="mpcms-form-card"><div class="mpcms-form-title"><div><span class="mpcms-kicker">${record?'EDITAR REGISTRO':'NOVO REGISTRO'}</span><h2>${record?'Editar':'Cadastrar'} ${esc(schema.title)}</h2><p>Preencha os campos oficiais abaixo. Você pode salvar como rascunho antes de publicar.</p></div></div><form id="mpcmsForm"><section><h3>Identificação</h3><div class="mpcms-grid2"><label>Título do registro<input name="_title" value="${esc(record?.title||'')}" required></label><label>Resumo curto<input name="_summary" value="${esc(record?.summary||'')}"></label></div></section><section><h3>Informações do módulo</h3>${schema.allows_statement?`<label class="mpcms-statement-toggle"><input type="checkbox" name="_statement" ${data._statement===true?'checked':''}> Publicar declaração oficial de não ocorrência</label><div data-statement-fields><label>Período<input name="_period" value="${esc(data._period||'')}"></label><label>Justificativa oficial<textarea name="_justification">${esc(data._justification||'')}</textarea></label><label>Autoridade responsável<input name="_authority" value="${esc(data._authority||'')}"></label><label>Data da declaração<input type="date" name="_reference_date" value="${esc(data._reference_date||'')}"></label></div>`:''}<div class="mpcms-grid2" data-module-fields>${(schema.fields||[]).map(f=>inputFor(f,data[f.key])).join('')}</div></section><section><h3>Documento / comprovante</h3><div class="mpcms-grid2"><label>Arquivo oficial<input type="file" name="_file" accept="application/pdf,image/jpeg,image/png,image/webp,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><label>Link público direto do documento, se houver<input type="url" name="_source_url" value="${esc(record?.source_url||'')}" placeholder="https://…"></label></div>${record?.file_url?`<div class="mpcms-current-file">Arquivo atual: <a href="${esc(U.safeUrl(record.file_url))}" target="_blank" rel="noopener">visualizar</a></div>`:''}</section><div class="mpcms-form-actions"><button class="mpcms-secondary" type="submit" data-save="draft">Salvar rascunho</button>${roleCanPublish()?'<button class="mpcms-primary" type="submit" data-save="published">Salvar e publicar</button>':'<button class="mpcms-primary" type="submit" data-save="draft">Enviar para revisão</button>'}${record&&roleCanPublish()?'<button class="mpcms-danger" type="button" data-archive-form>Arquivar</button>':''}</div><div class="mpcms-form-status"></div></form></div></div>`;
    view.querySelector('.mpcms-back').addEventListener('click',()=>openModule(schema.module));
    const form=view.querySelector('#mpcmsForm');const toggle=form.querySelector('[name=_statement]');function statementMode(){const on=toggle?.checked;form.querySelector('[data-statement-fields]')?.toggleAttribute('hidden',!on);form.querySelectorAll('[data-module-fields] input,[data-module-fields] select,[data-module-fields] textarea').forEach(n=>n.disabled=!!on);}
    if(toggle){toggle.onchange=statementMode;statementMode();}
    // Drafts can be incomplete; publication validation runs both here and in the database.
    form.noValidate=true;
    let desiredStatus='draft';
    view.querySelectorAll('[data-save]').forEach(b=>b.addEventListener('click',()=>desiredStatus=b.dataset.save));
    view.querySelector('#mpcmsForm').addEventListener('submit',e=>saveRecord(e,schema,record,e.submitter?.dataset.save||desiredStatus));
    view.querySelector('[data-archive-form]')?.addEventListener('click',()=>changeStatus(record.id,'archived'));
  }
  async function uploadFile(file,module){
    if(trainingProfile)throw Error(trainingMessage);
    if(!(file instanceof File)||!file.size)return null;
    const mappedType={csv:'text/csv',json:'application/json',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}[file.name.split('.').pop().toLowerCase()]||file.type;const types=['application/pdf','image/jpeg','image/png','image/webp','text/csv','application/json','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];if(file.size>20*1024*1024||!types.includes(mappedType))throw Error('Use PDF, imagem, CSV, JSON ou XLSX de até 20 MB.');
    const c=await getClient();const safe=file.name.replace(/[^a-zA-Z0-9._-]+/g,'-');const path=`${module}/${Date.now()}-${safe}`;
    const {error}=await c.storage.from('portal-documentos').upload(path,file,{upsert:false,contentType:mappedType});if(error)throw error;
    const {data}=c.storage.from('portal-documentos').getPublicUrl(path);return data?.publicUrl||null;
  }
  async function saveRecord(e,schema,record,status){
    e.preventDefault();const form=e.currentTarget,st=form.querySelector('.mpcms-form-status');if(trainingProfile){st.textContent=trainingMessage;return;}if(form.dataset.busy)return;form.dataset.busy='true';form.querySelectorAll('button').forEach(b=>b.disabled=true);st.textContent='Salvando…';
    try{
      const fd=new FormData(form),payloadData={};if(!String(fd.get('_title')||'').trim())throw Error('Informe o título do registro.');(schema.fields||[]).forEach(f=>{let v=fd.get(f.key);if(f.type==='number'||f.type==='currency'){v=v===''?null:Number(v)}payloadData[f.key]=v;});
      if(fd.get('_statement')==='on'){for(const k of Object.keys(payloadData))delete payloadData[k];payloadData._statement=true;for(const k of ['_period','_justification','_authority','_reference_date'])payloadData[k]=String(fd.get(k)||'').trim();}
      const file=fd.get('_file');
      if(status==='published'){const errors=U.validate(schema,{title:String(fd.get('_title')||''),data:payloadData,file_url:file?.size?'https://documento.local/selecionado':record?.file_url,source_url:String(fd.get('_source_url')||'')});if(errors.length)throw Error(errors.join(' '));}
      if(file?.size&&status!=='published')throw Error('Salve o rascunho sem o arquivo. Anexe o documento público ao publicar.');
      const uploaded=await uploadFile(file,schema.module);
      const payload={module:schema.module,department:record?.department||(staff.role==='admin'?schema.department_code:staff.department)||null,title:String(fd.get('_title')||'').trim(),summary:String(fd.get('_summary')||'').trim()||null,status:roleCanPublish()?status:'draft',data:payloadData,source_url:String(fd.get('_source_url')||'').trim()||null};
      if(uploaded)payload.file_url=uploaded; else if(record?.file_url)payload.file_url=record.file_url;
      const c=await getClient();let error;
      if(record)({error}=await c.from('portal_records').update(payload).eq('id',record.id).select('id').single());else({error}=await c.from('portal_records').insert(payload));
      if(error)throw error;st.textContent=status==='published'?'Publicado com sucesso.':'Rascunho salvo.';setTimeout(()=>openModule(schema.module),500);
    }catch(err){st.textContent='Não foi possível salvar: '+(err.message||'erro inesperado');}finally{delete form.dataset.busy;form.querySelectorAll('button').forEach(b=>b.disabled=false);}
  }
  function renderPreview(schema,record){
    const view=document.querySelector('.mpcms-view');
    view.innerHTML=`<div class="mpcms-form-page"><button class="mpcms-back" type="button">← Voltar</button><article class="mpcms-preview"><div class="mpcms-preview-head"><div><span class="mpcms-status ${esc(record.status)}">${statusLabel(record.status)}</span><h2>${esc(record.title)}</h2><p>${esc(record.summary||'')}</p></div>${(roleCanPublish()||record.status==='draft')?'<button class="mpcms-primary" data-edit-now>Editar</button>':''}</div><dl>${(schema.fields||[]).map(f=>`<div><dt>${esc(f.label||f.key)}</dt><dd>${esc(record.data?.[f.key]??'—')}</dd></div>`).join('')}</dl>${record.file_url?`<a class="mpcms-primary link" href="${esc(U.safeUrl(record.file_url))}" target="_blank" rel="noopener">Abrir documento</a>`:''}</article></div>`;
    view.querySelector('.mpcms-back').addEventListener('click',()=>openModule(schema.module));view.querySelector('[data-edit-now]')?.addEventListener('click',()=>renderForm(schema,record));
  }

  function renderImport(schema){
    const host=document.querySelector('.mpcms-view');host.innerHTML=`<div class="mpcms-form-card"><button data-back class="mpcms-secondary">← Voltar</button><h2>Importar ${esc(schema.title)}</h2><p>CSV com até 200 registros e 2 MB. Use ponto como separador decimal. A importação sempre cria rascunhos para revisão.</p><button data-template class="mpcms-secondary">Baixar modelo CSV</button><label>Arquivo CSV<input type="file" accept=".csv,text/csv" data-file></label><div data-preview></div><p data-message role="status"></p><button data-confirm class="mpcms-primary" disabled>Confirmar importação como rascunho</button></div>`;
    const columns=['_title','_summary',...schema.fields.map(f=>f.key),'_source_url'];let payload=[];
    host.querySelector('[data-back]').onclick=()=>renderModule(schema);host.querySelector('[data-template]').onclick=()=>{const url=URL.createObjectURL(new Blob(['\ufeff'+columns.join(';')+'\r\n'],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=schema.module+'-modelo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
    host.querySelector('[data-file]').onchange=async e=>{payload=[];const button=host.querySelector('[data-confirm]'),message=host.querySelector('[data-message]');button.disabled=true;try{const f=e.target.files[0];if(!f)return;if(f.size>2*1024*1024)throw Error('O arquivo excede 2 MB.');const rows=U.parseCsv(await f.text()),head=rows.shift()||[];if(new Set(head).size!==head.length||!head.includes('_title')||head.some(k=>!columns.includes(k)))throw Error('Colunas inválidas. Use o modelo deste módulo.');if(rows.length>200||!rows.length)throw Error('Importe de 1 a 200 registros por arquivo.');for(let i=0;i<rows.length;i++){if(rows[i].length!==head.length)throw Error('Linha '+(i+2)+': quantidade de colunas inválida.');const values=Object.fromEntries(head.map((k,j)=>[k,rows[i][j]]));const data={};for(const f of schema.fields){let v=values[f.key]??'';if(['currency','number'].includes(f.type)&&v!==''){if(!/^\d+(\.\d+)?$/.test(v))throw Error('Linha '+(i+2)+': número inválido em '+f.label);v=Number(v)}data[f.key]=v;}if(!values._title.trim())throw Error('Linha '+(i+2)+': informe o título.');if(values._source_url&&!U.safeUrl(values._source_url))throw Error('Linha '+(i+2)+': fonte inválida.');payload.push({module:schema.module,department:staff.role==='admin'?schema.department_code:staff.department,title:values._title.trim(),summary:values._summary||null,status:'draft',data,source_url:values._source_url||null});}const preview=host.querySelector('[data-preview]');preview.replaceChildren();for(const r of payload.slice(0,10)){const p=document.createElement('p');p.textContent=r.title;preview.append(p)}message.textContent=payload.length+' rascunhos preparados. Confira os títulos antes de confirmar.';button.disabled=false;}catch(err){message.textContent=err.message;payload=[]}};
    host.querySelector('[data-confirm]').onclick=async e=>{if(trainingProfile){host.querySelector('[data-message]').textContent=trainingMessage;return;}if(!payload.length)return;const b=e.currentTarget;b.disabled=true;try{const c=await getClient();const {error}=await c.from('portal_records').insert(payload);if(error)throw error;await openModule(schema.module)}catch(err){host.querySelector('[data-message]').textContent='Importação não concluída: '+err.message;b.disabled=false}};
  }

  window.ManariSectorCMS={open,close,sectorGroups};
})();