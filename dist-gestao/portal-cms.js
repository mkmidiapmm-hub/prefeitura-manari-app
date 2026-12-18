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
  const consultationUrl=module=>new URL(Object.hasOwn(consultationSlugs,module)?'transparencia/consultas/'+consultationSlugs[module]+'/':(module==='decretos'?'decretos/':'transparencia/publicacoes/?modulo='+encodeURIComponent(module)),'https://www.manari.pe.gov.br/').href;

  async function getClient(){
    if(window.ManariPortalAuth){client=await window.ManariPortalAuth.getClient();return client;}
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
    el.querySelector('.mpcms-close').addEventListener('click',()=>{close();window.ManariPortalAuth?.openCentral?.();});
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
    nav.hidden=selectedSector==='licitacoes'&&staff.role!=='admin'&&groups.length===1;
    const all=staff.role==='admin'?'<button type="button" data-sector-home aria-pressed="'+(selectedSector===null)+'">Visão geral</button>':'';
    nav.innerHTML=all+groups.map(g=>'<button type="button" data-sector-tab="'+esc(g.id)+'" aria-pressed="'+(selectedSector===g.id)+'">'+esc(g.name)+'</button>').join('');
    nav.querySelector('[data-sector-home]')?.addEventListener('click',()=>showSector(null));
    nav.querySelectorAll('[data-sector-tab]').forEach(b=>b.addEventListener('click',()=>showSector(b.dataset.sectorTab)));
  }

  // Visual de contratações: somente navegação e leitura dos registros já autorizados.
  function procurementNavigation(nav,group){
    const shell=document.querySelector('.mpcms-shell');
    const active=group?.id==='licitacoes';
    shell.classList.toggle('mpcms-procurement',active);
    shell.querySelector('.mpcms-top h1').textContent=active?'Licitações e Contratos':'Central de Gestão do Portal';
    if(!active)return;
    const home=nav.querySelector('[data-workspace-home] b');if(home)home.textContent='Tela inicial';
    const buckets=[
      ['Processos de contratação',['licitacoes','dispensas_inexigibilidades','atas_srp','plano_contratacoes']],
      ['Contratos',['contratos','fiscais_contratos']],
      ['Cadastros',['fornecedores','sancionados']]
    ];
    for(const [title,ids] of buckets){
      const buttons=[...nav.querySelectorAll('[data-cms-module]')].filter(b=>ids.includes(b.dataset.cmsModule));
      if(!buttons.length)continue;
      const menu=document.createElement('details');menu.className='mpcms-proc-menu';
      const summary=document.createElement('summary');summary.textContent=title;
      const body=document.createElement('div');body.className='mpcms-proc-submenu';
      menu.append(summary,body);nav.append(menu);
      for(const button of buttons){
        const id=button.dataset.cmsModule;
        if(['licitacoes','contratos'].includes(id)){
          const label=button.querySelector('b');if(label)label.textContent='Pesquisar '+(id==='licitacoes'?'processos':'contratos');
          button.querySelector('small')?.remove();
          const add=document.createElement('button');add.type='button';add.textContent=id==='licitacoes'?'Incluir processo':'Incluir contrato';
          add.onclick=async()=>{menu.open=false;const opening=openModule(id),epoch=requestEpoch;await opening;if(requestEpoch===epoch&&activeModule===id&&document.querySelector('.mpcms-view [data-new]'))renderForm(schemas.find(s=>s.module===id));};
          body.append(button,add);
        }else body.append(button);
        button.addEventListener('click',()=>{menu.open=false;});
      }
    }
    const pending=nav.querySelector('[data-pntp-review]');if(pending)nav.append(pending);
    nav.querySelectorAll('.mpcms-proc-menu').forEach(menu=>menu.addEventListener('toggle',()=>{if(menu.open)nav.querySelectorAll('.mpcms-proc-menu[open]').forEach(other=>{if(other!==menu)other.open=false;});}));
  }
  function procurementDashboard(group,host){
    const epoch=requestEpoch;
    const allowedModules=group.modules.filter(s=>allowed(s.module));
    const primary=allowedModules.filter(s=>['licitacoes','contratos'].includes(s.module));
    host.innerHTML='<section class="mpcms-proc-heading"><div><span class="mpcms-kicker">PREFEITURA MUNICIPAL DE MANARI</span><h2>Tela inicial</h2><p>Acompanhe os registros de contratação e contratos disponíveis na Central de Gestão.</p></div></section><section aria-label="Indicadores de registros" class="mpcms-proc-indicators"></section><div class="mpcms-proc-recent"></div>';
    const indicator=host.querySelector('.mpcms-proc-indicators');
    const recent=host.querySelector('.mpcms-proc-recent');
    if(!primary.length){indicator.hidden=true;return;}
    const tileDefs=primary.flatMap(m=>[['draft','Rascunhos'],['published','Publicados'],['archived','Arquivados']].map(([status,label])=>({module:m.module,title:m.title,status,label})));
    for(const item of tileDefs){
      const b=document.createElement('button');b.type='button';b.className='mpcms-proc-indicator';
      b.dataset.procModule=item.module;b.dataset.procStatus=item.status;
      b.dataset.kind=item.status;b.disabled=true;
      const label=document.createElement('span');label.textContent=item.title+' · '+item.label;
      const value=document.createElement('strong');value.textContent='…';
      const hint=document.createElement('small');hint.textContent='Carregando…';
      b.append(label,value,hint);indicator.append(b);
      b.onclick=async()=>{
        if(requestEpoch!==epoch)return;
        const opening=openModule(item.module),expected=requestEpoch;await opening;
        if(requestEpoch!==expected||activeModule!==item.module)return;
        const filter=document.querySelector('.mpcms-view [data-status]');if(filter){filter.value=item.status;renderRows(schemas.find(s=>s.module===item.module));}
      };
    }
    for(const m of primary){
      const section=document.createElement('section');section.className='mpcms-proc-card';
      const h=document.createElement('h3');h.textContent='Últimos registros alterados — '+m.title;
      const status=document.createElement('p');status.textContent='Carregando registros…';status.setAttribute('role','status');
      section.append(h,status);recent.append(section);
      loadRecords(m.module).then(list=>{
        if(requestEpoch!==epoch||selectedSector!==group.id)return;
        for(const tile of indicator.querySelectorAll('[data-proc-module]')){
          if(tile.dataset.procModule!==m.module)continue;
          tile.querySelector('strong').textContent=String(list.filter(r=>r.status===tile.dataset.procStatus).length);
          tile.querySelector('small').textContent='Consultar registros';tile.disabled=false;
        }
        if(!list.length){status.textContent='Sem informações';return;}
        status.remove();
        const wrap=document.createElement('div');wrap.className='mpcms-table-wrap';
        const table=document.createElement('table');table.className='mpcms-table mpcms-proc-recent-table';
        const head=table.createTHead().insertRow();
        for(const label of ['Registro','Última alteração','Status','Ação']){const th=document.createElement('th');th.scope='col';th.textContent=label;head.append(th);}
        const body=table.createTBody();
        for(const record of list.slice(0,5)){
          const row=body.insertRow();
          row.insertCell().textContent=record.title||'Sem título';
          const date=new Date(record.updated_at||'');row.insertCell().textContent=Number.isNaN(date.getTime())?'Não informada':date.toLocaleDateString('pt-BR');
          row.insertCell().textContent=statusLabel(record.status);
          const button=document.createElement('button');button.type='button';button.className='mpcms-secondary';button.textContent='Visualizar';
          button.onclick=async()=>{
            if(requestEpoch!==epoch)return;
            const opening=openModule(m.module),expected=requestEpoch;await opening;
            if(requestEpoch!==expected||activeModule!==m.module)return;
            const current=records.find(r=>r.id===record.id);
            if(current)renderPreview(schemas.find(s=>s.module===m.module),current);
          };
          row.insertCell().append(button);
        }
        wrap.append(table);section.append(wrap);
      }).catch(()=>{
        if(requestEpoch!==epoch)return;
        status.textContent='Não foi possível consultar os registros. Abra o módulo para tentar novamente.';
        for(const tile of indicator.querySelectorAll('[data-proc-module]'))if(tile.dataset.procModule===m.module){tile.querySelector('strong').textContent='—';tile.querySelector('small').textContent='Consulta indisponível';}
      });
    }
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
    if(group.id==='licitacoes'){procurementDashboard(group,host);return;}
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
    procurementNavigation(nav,group);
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

  // A pesquisa usa exclusivamente os campos já cadastrados no schema autorizado.
  function procurementFilterFields(schema){
    return (schema.fields||[]).filter(f=>['process_number','contract_number','number','exercise','modality','status_detail','supplier','name','object','type','opening_date','start_date','end_date'].includes(f.key));
  }
  function procurementFieldText(f,value){
    if(value===null||value===undefined||value==='')return '';
    if(f.type==='currency'&&Number.isFinite(Number(value)))return Number(value).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
    if(f.type==='date'&&/^\d{4}-\d{2}-\d{2}$/.test(String(value)))return String(value).split('-').reverse().join('/');
    return String(value);
  }
  let procurementPage=1;
  function renderProcurementSearch(schema){
    const view=document.querySelector('.mpcms-view');
    const fields=procurementFilterFields(schema);
    const columns=(schema.fields||[]).filter(f=>['process_number','contract_number','number','exercise','modality','object','supplier','name','estimated_value','homologated_value','amount','status_detail','type'].includes(f.key)).slice(0,6);
    procurementPage=1;
    view.innerHTML='<section class="mpcms-proc-title"><div><span class="mpcms-kicker">PESQUISA</span><h2>'+esc(schema.title)+'</h2></div><div class="mpcms-proc-actions"><a href="'+esc(consultationUrl(schema.module))+'" target="_blank" rel="noopener">Ver consulta pública</a><button class="mpcms-secondary" type="button" data-import>Importar CSV</button><button class="mpcms-primary" type="button" data-new>Incluir</button></div></section><form data-proc-search><details class="mpcms-proc-card" open><summary>Filtro de pesquisa</summary><div class="mpcms-proc-filter-grid"><label>Busca geral<input type="search" data-search placeholder="Título, objeto ou informação"></label><label>Status da publicação<select data-status><option value="">Todos</option><option value="published">Publicado</option><option value="draft">Rascunho</option><option value="archived">Arquivado</option></select></label><div data-proc-fields class="mpcms-proc-filter-fields"></div></div><div class="mpcms-proc-center"><button class="mpcms-secondary" type="reset">Limpar</button><button class="mpcms-primary" type="submit">Pesquisar</button></div></details></form><section class="mpcms-proc-card"><div class="mpcms-proc-section-title"><h3>Resultados da pesquisa</h3><button class="mpcms-secondary" type="button" data-proc-export>Exportar XLSX</button></div><div class="mpcms-table-wrap"><table class="mpcms-table mpcms-proc-results"><thead><tr></tr></thead><tbody></tbody></table></div><div class="mpcms-proc-pagination"><button class="mpcms-secondary" type="button" data-proc-prev>Anterior</button><span data-proc-count role="status"></span><button class="mpcms-secondary" type="button" data-proc-next>Próxima</button></div></section>';
    const grid=view.querySelector('[data-proc-fields]');
    for(const f of fields){
      const l=document.createElement('label');l.textContent=f.label||f.key;let input;
      if(f.type==='select'||['modality','status_detail','exercise','type'].includes(f.key)){
        input=document.createElement('select');input.add(new Option('Todos',''));
        const values=[...new Set([...(f.options||[]),...records.map(r=>r.data?.[f.key])].filter(v=>v!==null&&v!==undefined&&v!=='').map(String))].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));
        for(const v of values)input.add(new Option(v,v));
      }else{input=document.createElement('input');input.type=f.type==='date'?'date':'search';}
      input.dataset.procFilter=f.key;l.append(input);grid.append(l);
    }
    const header=view.querySelector('thead tr');for(const label of ['Registro',...columns.map(f=>f.label||f.key),'Última alteração','Status da publicação','Ações']){const th=document.createElement('th');th.scope='col';th.textContent=label;header.append(th);}
    view.querySelector('[data-import]').onclick=()=>renderImport(schema);addBulkPublish(view,schema);
    view.querySelector('[data-new]').onclick=()=>renderForm(schema);
    const form=view.querySelector('[data-proc-search]');
    form.onsubmit=e=>{e.preventDefault();procurementPage=1;renderProcurementRows(schema);};
    form.onreset=()=>{setTimeout(()=>{if(form.isConnected){procurementPage=1;renderProcurementRows(schema);}},0);};
    view.querySelector('[data-proc-prev]').onclick=()=>{procurementPage--;renderProcurementRows(schema);};
    view.querySelector('[data-proc-next]').onclick=()=>{procurementPage++;renderProcurementRows(schema);};
    renderProcurementRows(schema);
  }
  function renderProcurementRows(schema){
    const view=document.querySelector('.mpcms-view');if(!view?.querySelector('[data-proc-search]'))return;
    const q=norm(view.querySelector('[data-search]').value),st=view.querySelector('[data-status]').value;
    const filters=[...view.querySelectorAll('[data-proc-filter]')].filter(el=>el.value);
    const rows=records.filter(r=>(!st||r.status===st)&&(!q||norm([r.title,r.summary,JSON.stringify(r.data)].join(' ')).includes(q))&&filters.every(el=>el.tagName==='SELECT'||el.type==='date'?String(r.data?.[el.dataset.procFilter]??'')===el.value:norm(r.data?.[el.dataset.procFilter]).includes(norm(el.value))));
    const columns=(schema.fields||[]).filter(f=>['process_number','contract_number','number','exercise','modality','object','supplier','name','estimated_value','homologated_value','amount','status_detail','type'].includes(f.key)).slice(0,6);
    const pages=Math.max(1,Math.ceil(rows.length/50));procurementPage=Math.max(1,Math.min(procurementPage,pages));
    const offset=(procurementPage-1)*50,tbody=view.querySelector('tbody');tbody.replaceChildren();
    for(const r of rows.slice(offset,offset+50)){
      const tr=tbody.insertRow();const title=tr.insertCell();const link=document.createElement('button');link.type='button';link.className='mpcms-proc-record-link';link.textContent=r.title;link.onclick=()=>renderPreview(schema,r);title.append(link);
      for(const f of columns)tr.insertCell().textContent=procurementFieldText(f,r.data?.[f.key])||'—';
      const dt=new Date(r.updated_at||'');tr.insertCell().textContent=Number.isNaN(dt.getTime())?'—':dt.toLocaleDateString('pt-BR');
      const badge=document.createElement('span');badge.className='mpcms-status '+r.status;badge.textContent=statusLabel(r.status);tr.insertCell().append(badge);
      const actions=tr.insertCell();const add=(label,fn)=>{const button=document.createElement('button');button.type='button';button.className='mpcms-secondary';button.textContent=label;button.onclick=fn;actions.append(button);};
      add('Visualizar',()=>renderPreview(schema,r));if(roleCanPublish()||r.status==='draft')add('Editar',()=>renderForm(schema,r));if(roleCanPublish()&&r.status!=='published')add('Publicar',()=>changeStatus(r.id,'published'));if(roleCanPublish()&&r.status!=='archived')add('Arquivar',()=>{if(confirm('Arquivar este registro?'))changeStatus(r.id,'archived');});
    }
    if(!rows.length){const cell=tbody.insertRow().insertCell();cell.colSpan=columns.length+4;cell.textContent='Sem informações';}
    view.querySelector('[data-proc-count]').textContent=rows.length?'Mostrando de '+(offset+1)+' a '+Math.min(offset+50,rows.length)+' do total de '+rows.length+' registros':'Mostrando 0 de 0 registros';
    view.querySelector('[data-proc-prev]').disabled=procurementPage===1;view.querySelector('[data-proc-next]').disabled=procurementPage===pages;
    const exp=view.querySelector('[data-proc-export]');exp.disabled=!rows.length;
    exp.onclick=()=>{try{procurementExport(schema,rows);}catch(e){alert('Não foi possível exportar: '+e.message);}};
  }
  // XLSX local, sem bibliotecas externas. Valores de texto são inlineStr, nunca fórmulas.
  function procurementExport(schema,rows){
    const fields=schema.fields||[],labels=['Título','Resumo',...fields.map(f=>f.label||f.key),'Status da publicação','Última alteração','Documento','Fonte'];
    const x=v=>String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
    const col=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;};
    const lines=[labels,...rows.map(r=>[r.title,r.summary,...fields.map(f=>{const v=r.data?.[f.key];return ['number','currency'].includes(f.type)&&v!==null&&v!==''&&v!==undefined&&Number.isFinite(Number(v))?Number(v):procurementFieldText(f,v);}),statusLabel(r.status),r.updated_at,r.file_url,r.source_url])];
    const sheet='<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+lines.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>'<c r="'+col(j)+(i+1)+'"'+(typeof v==='number'?' t="n"><v>'+v+'</v>':' t="inlineStr"><is><t xml:space="preserve">'+x(v)+'</t></is>')+'</c>').join('')+'</row>').join('')+'</sheetData></worksheet>';
    const files={
      '[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      '_rels/.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml':'<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Registros" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      'xl/worksheets/sheet1.xml':sheet
    };
    const enc=new TextEncoder(),parts=[],central=[];let offset=0,centralSize=0;
    const crc=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
    for(const [name,content] of Object.entries(files)){
      const n=enc.encode(name),d=enc.encode(content),sum=crc(d),h=new Uint8Array(30),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,33,true);v.setUint32(14,sum,true);v.setUint32(18,d.length,true);v.setUint32(22,d.length,true);v.setUint16(26,n.length,true);parts.push(h,n,d);
      const c=new Uint8Array(46),z=new DataView(c.buffer);z.setUint32(0,0x02014b50,true);z.setUint16(4,20,true);z.setUint16(6,20,true);z.setUint16(14,33,true);z.setUint32(16,sum,true);z.setUint32(20,d.length,true);z.setUint32(24,d.length,true);z.setUint16(28,n.length,true);z.setUint32(42,offset,true);central.push(c,n);centralSize+=c.length+n.length;offset+=h.length+n.length+d.length;
    }
    const end=new Uint8Array(22),e=new DataView(end.buffer),count=Object.keys(files).length;e.setUint32(0,0x06054b50,true);e.setUint16(8,count,true);e.setUint16(10,count,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
    const url=URL.createObjectURL(new Blob([...parts,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download=schema.module+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  // Reorganiza os elementos já existentes; mantém seus nomes, valores e eventos.
  function procurementFormTabs(form,schema,record){
    const sections=[...form.children].filter(el=>el.tagName==='SECTION');if(sections.length!==3)return;
    const [ident,fields,docs]=sections,grid=fields.querySelector('[data-module-fields]');
    const sets=schema.module==='licitacoes'?[['Dados gerais',['process_number','modality','exercise','status_detail']],['Edital',['object','opening_date']],['Orçamento e resultado',['estimated_value','homologated_value']]]:schema.module==='contratos'?[['Dados gerais',['contract_number','process_number','exercise','object','amount','start_date','end_date']],['Parte contratada',['supplier','document']],['Termos',['amendments']]]:[['Dados gerais',(schema.fields||[]).map(f=>f.key)]];
    const labels=[...grid.children],used=new Set(),panels=[];
    const make=(name)=>{const panel=document.createElement('section');panel.className='mpcms-proc-tabpanel';panel.setAttribute('role','tabpanel');panels.push({name,panel});return panel;};
    const general=make(sets[0][0]);general.append(...[...ident.children].filter(x=>x.tagName!=='H3'));
    const declaration=fields.querySelector('.mpcms-statement-toggle'),statement=fields.querySelector('[data-statement-fields]');
    if(declaration){general.append(declaration);if(statement)general.append(statement);}
    // Retém o contêiner original usado pela validação da declaração. Os campos ficam
    // dentro dele, distribuídos em painéis irmãos, sem alterar FormData ou desabilitação.
    const fieldContainers=[];
    for(let i=0;i<sets.length;i++){
      const [name,keys]=sets[i],panel=i===0?general:make(name);const container=document.createElement('div');container.className='mpcms-grid2';container.dataset.moduleFields='';fieldContainers.push(container);panel.append(container);
      for(const label of labels){const k=label.querySelector('[name]')?.name;if(keys.includes(k)&&!used.has(label)){used.add(label);container.append(label);}}
    }
    const docPanel=make('Documentos');
    const docGrid=document.createElement('div');docGrid.className='mpcms-grid2';docGrid.dataset.moduleFields='';docPanel.append(docGrid);
    for(const label of labels)if(!used.has(label)){used.add(label);docGrid.append(label);}
    if(!docGrid.children.length)docGrid.hidden=true;
    docPanel.append(...[...docs.children].filter(x=>x.tagName!=='H3'));
    ident.remove();fields.remove();docs.remove();
    const bar=document.createElement('div');bar.className='mpcms-proc-tabbar';
    const tabs=document.createElement('div');tabs.className='mpcms-proc-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Cadastro');
    const state=document.createElement('span');state.className='mpcms-proc-form-state';state.textContent='Publicação: '+(record?statusLabel(record.status):'Novo registro');
    bar.append(tabs,state);
    const buttons=[];
    function select(index,focus=false){panels.forEach(({panel},i)=>{panel.hidden=i!==index;buttons[i].setAttribute('aria-selected',String(i===index));buttons[i].tabIndex=i===index?0:-1;});if(focus)buttons[index].focus();}
    panels.forEach(({name,panel},i)=>{const button=document.createElement('button');button.type='button';button.textContent=name;button.id='mpcms-proc-tab-'+i;button.setAttribute('role','tab');panel.id='mpcms-proc-panel-'+i;panel.setAttribute('aria-labelledby',button.id);button.setAttribute('aria-controls',panel.id);button.onclick=()=>select(i);button.onkeydown=e=>{const next=e.key==='ArrowRight'?(i+1)%panels.length:e.key==='ArrowLeft'?(i+panels.length-1)%panels.length:e.key==='Home'?0:e.key==='End'?panels.length-1:null;if(next!==null){e.preventDefault();select(next,true);}};buttons.push(button);tabs.append(button);});
    const actions=form.querySelector('.mpcms-form-actions');
    form.prepend(bar,...panels.map(p=>p.panel));form.prepend(actions);
    // Campos obrigatórios mantêm a regra original de validação no momento de publicar.
    for(const label of form.querySelectorAll('label')){if(label.querySelector('[required]')){const mark=document.createElement('span');mark.className='mpcms-proc-required';mark.textContent=' *';label.insertBefore(mark,label.querySelector('[required]'));}if(label.querySelector('textarea'))label.classList.add('mpcms-proc-wide');}
    select(0);
  }

  function renderModule(schema){
    if(selectedSector==='licitacoes'){renderProcurementSearch(schema);return;}
    const published=records.filter(r=>r.status==='published').length,draft=records.filter(r=>r.status==='draft').length,archived=records.filter(r=>r.status==='archived').length;
    const view=document.querySelector('.mpcms-view');
    view.innerHTML=`<section class="mpcms-module-head"><div><span class="mpcms-kicker">MÓDULO</span><h2>${esc(schema.title)}</h2><p>${esc(schema.description||'Gerencie as informações oficiais deste módulo.')}</p></div><div class="mpcms-row-actions"><a href="${esc(consultationUrl(schema.module))}" target="_blank" rel="noopener">Ver consulta pública</a><button class="mpcms-secondary" data-import>Importar CSV</button><button class="mpcms-primary" type="button" data-new>+ Adicionar novo</button></div></section><section class="mpcms-stats"><div><b>${records.length}</b><span>Total</span></div><div><b>${published}</b><span>Publicados</span></div><div><b>${draft}</b><span>Rascunhos</span></div><div><b>${archived}</b><span>Arquivados</span></div></section><section class="mpcms-toolbar"><input type="search" placeholder="Pesquisar registros deste módulo…" data-search><select data-status><option value="">Todos os status</option><option value="published">Publicado</option><option value="draft">Rascunho</option><option value="archived">Arquivado</option></select></section><div class="mpcms-table-wrap"><table class="mpcms-table"><thead><tr><th>Registro</th><th>Atualizado</th><th>Status</th><th>Ações</th></tr></thead><tbody></tbody></table></div><div class="mpcms-empty-table"></div>`;
    view.querySelector('[data-import]').onclick=()=>renderImport(schema);addBulkPublish(view,schema);
    view.querySelector('[data-new]').addEventListener('click',()=>renderForm(schema));
    view.querySelector('[data-search]').addEventListener('input',()=>renderRows(schema));
    view.querySelector('[data-status]').addEventListener('change',()=>renderRows(schema));
    renderRows(schema);
  }
  function renderRows(schema){
    if(selectedSector==='licitacoes'){procurementPage=1;renderProcurementRows(schema);return;}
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

  // Scanner local de documentos. Nenhuma imagem é transmitida durante a captura ou edição.
  const scanMaxPages=15,scanMaxBytes=20*1024*1024;
  const scannedAttachments=new WeakMap();
  const scanDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const scanInset=(w,h)=>[{x:w*.035,y:h*.035},{x:w*.965,y:h*.035},{x:w*.965,y:h*.965},{x:w*.035,y:h*.965}];
  function scanQuadValid(q,w,h){
    if(q.length!==4||q.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>w||p.y>h))return false;
    let area=0;
    for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],c=q[(i+2)%4];if((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)<=0)return false;area+=a.x*b.y-a.y*b.x;}
    return area/2>w*h*.035;
  }
  function scanDetect(rgba,w,h){
    // Largest bright connected component, using an adaptive Otsu threshold.
    const n=w*h,gray=new Uint8Array(n),hist=new Uint32Array(256);
    let sum=0;for(let i=0;i<n;i++){const v=Math.round(.299*rgba[i*4]+.587*rgba[i*4+1]+.114*rgba[i*4+2]);gray[i]=v;hist[v]++;sum+=v;}
    let count=0,left=0,best=-1,t=0;
    for(let i=0;i<256;i++){count+=hist[i];left+=i*hist[i];if(!count||count===n)continue;const delta=left/count-(sum-left)/(n-count);const score=count*(n-count)*delta*delta;if(score>best){best=score;t=i;}}
    if(best<0)return null;
    const threshold=Math.max(75,Math.min(235,t+8)),seen=new Uint8Array(n),queue=new Int32Array(n);
    let largest=null,largestCount=0;
    for(let k=0;k<n;k++){
      if(seen[k]||gray[k]<threshold)continue;
      let start=0,end=1;queue[0]=k;seen[k]=1;
      let minS=Infinity,maxS=-Infinity,minD=Infinity,maxD=-Infinity,tl,tr,br,bl;
      let edges=0;
      while(start<end){
        const p=queue[start++],x=p%w,y=Math.floor(p/w),a=x+y,d=x-y;
        if(a<minS){minS=a;tl={x,y};}if(a>maxS){maxS=a;br={x,y};}
        if(d>maxD){maxD=d;tr={x,y};}if(d<minD){minD=d;bl={x,y};}
        if(x===0)edges|=1;if(x===w-1)edges|=2;if(y===0)edges|=4;if(y===h-1)edges|=8;
        const ns=[x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1];
        for(const v of ns)if(v>=0&&!seen[v]&&gray[v]>=threshold){seen[v]=1;queue[end++]=v;}
      }
      const q=[tl,tr,br,bl],touch=[1,2,4,8].filter(v=>edges&v).length;
      if(end>largestCount&&end>n*.11&&end<n*.94&&touch<3&&scanQuadValid(q,w,h)){largest=q;largestCount=end;}
    }
    return largest;
  }
  function scanProjector(q){
    // Homography from the unit square to the selected quadrilateral.
    const [a,b,c,d]=q,dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;
    const det=dx1*dy2-dx2*dy1;if(Math.abs(det)<1e-8)throw Error('Ajuste os quatro cantos da folha.');
    const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
    return (u,v)=>{const z=g*u+h*v+1;return {x:((b.x-a.x+g*b.x)*u+(d.x-a.x+h*d.x)*v+a.x)/z,y:((b.y-a.y+g*b.y)*u+(d.y-a.y+h*d.y)*v+a.y)/z};};
  }
  function scanEnhance(pixels,w,h,mode){
    if(mode==='original')return pixels;
    // Estimate local paper illumination using tile luminance percentiles, then
    // apply a gentle tonal correction; color mode preserves stamps and handwriting.
    const tile=96,cols=Math.ceil(w/tile),rows=Math.ceil(h/tile),bg=new Float32Array(cols*rows);
    for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
      const hist=new Uint32Array(256);let n=0;
      for(let y=ty*tile;y<Math.min(h,(ty+1)*tile);y+=3)for(let x=tx*tile;x<Math.min(w,(tx+1)*tile);x+=3){
        const i=(y*w+x)*4,l=Math.round(.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2]);hist[l]++;n++;
      }
      let acc=0,v=255;for(let j=0;j<256;j++){acc+=hist[j];if(acc>=n*.86){v=j;break;}}
      bg[ty*cols+tx]=Math.max(145,v);
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const fx=Math.max(0,Math.min(cols-1,x/tile-.5)),fy=Math.max(0,Math.min(rows-1,y/tile-.5)),x0=Math.floor(fx),y0=Math.floor(fy),x1=Math.min(cols-1,x0+1),y1=Math.min(rows-1,y0+1),u=fx-x0,v=fy-y0;
      const light=(bg[y0*cols+x0]*(1-u)+bg[y0*cols+x1]*u)*(1-v)+(bg[y1*cols+x0]*(1-u)+bg[y1*cols+x1]*u)*v;
      const i=(y*w+x)*4,l=.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2];
      const target=Math.max(0,Math.min(255,(l-8)*247/Math.max(125,light-8)));
      if(mode==='gray'){pixels[i]=pixels[i+1]=pixels[i+2]=target;}
      else{const delta=(target-l)*.86;pixels[i]+=delta;pixels[i+1]+=delta;pixels[i+2]+=delta;}
    }
    return pixels;
  }
  function scanRectify(source,q,mode,maxSide=2200){
    if(!scanQuadValid(q,source.width,source.height))throw Error('Ajuste os quatro cantos sem cruzar as linhas.');
    const get=scanProjector(q),rawW=(scanDistance(q[0],q[1])+scanDistance(q[3],q[2]))/2,rawH=(scanDistance(q[0],q[3])+scanDistance(q[1],q[2]))/2,scale=Math.min(1,maxSide/Math.max(rawW,rawH));
    const w=Math.max(1,Math.round(rawW*scale)),h=Math.max(1,Math.round(rawH*scale));
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d'),src=source.getContext('2d').getImageData(0,0,source.width,source.height).data,dst=ctx.createImageData(w,h),sw=source.width,sh=source.height;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=get(x/Math.max(1,w-1),y/Math.max(1,h-1)),sx=Math.max(0,Math.min(sw-1,p.x)),sy=Math.max(0,Math.min(sh-1,p.y)),ix=Math.floor(sx),iy=Math.floor(sy),nx=Math.min(sw-1,ix+1),ny=Math.min(sh-1,iy+1),u=sx-ix,v=sy-iy,i=(y*w+x)*4;
      const aa=(iy*sw+ix)*4,bb=(iy*sw+nx)*4,cc=(ny*sw+ix)*4,dd=(ny*sw+nx)*4;
      for(let k=0;k<3;k++)dst.data[i+k]=(src[aa+k]*(1-u)+src[bb+k]*u)*(1-v)+(src[cc+k]*(1-u)+src[dd+k]*u)*v;dst.data[i+3]=255;
    }
    scanEnhance(dst.data,w,h,mode);ctx.putImageData(dst,0,0);return c;
  }
  async function scanLoad(file){
    if(!file||(!file.type.startsWith('image/')&&!/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name||'')))throw Error('Selecione uma fotografia de documento.');
    if(file.size>40*1024*1024)throw Error('A fotografia excede 40 MB. Use uma resolução menor.');
    let img=null,url=null;
    try{
      if(typeof createImageBitmap==='function'){try{img=await createImageBitmap(file,{imageOrientation:'from-image'});}catch{}}
      if(!img){url=URL.createObjectURL(file);img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Formato de foto não suportado pelo navegador. Tente JPEG.'));i.src=url;});}
      const w=img.width||img.naturalWidth,h=img.height||img.naturalHeight;if(!w||!h)throw Error('Imagem inválida.');
      const scale=Math.min(1,2600/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return c;
    }finally{if(url)URL.revokeObjectURL(url);img?.close?.();}
  }
  function scanAuto(source){
    const small=document.createElement('canvas'),scale=Math.min(1,300/Math.max(source.width,source.height));small.width=Math.max(1,Math.round(source.width*scale));small.height=Math.max(1,Math.round(source.height*scale));const ctx=small.getContext('2d');ctx.drawImage(source,0,0,small.width,small.height);
    const q=scanDetect(ctx.getImageData(0,0,small.width,small.height).data,small.width,small.height);
    return q?.map(p=>({x:p.x*source.width/small.width,y:p.y*source.height/small.height}))||null;
  }
  function scanPdfParts(pages){
    // Minimal standards-compatible PDF with JPEG image XObjects and cross-reference offsets.
    if(!pages.length||pages.length>scanMaxPages)throw Error('Adicione de 1 a '+scanMaxPages+' páginas.');
    const parts=[],offsets=[0];let offset=0;
    const ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
    function add(data){if(typeof data==='string')data=ascii(data);parts.push(data);offset+=data.length;}
    function object(id,header,stream){offsets[id]=offset;add(id+' 0 obj\n'+header);if(stream){add('\nstream\n');add(stream);add('\nendstream');}add('\nendobj\n');}
    add('%PDF-1.4\n%');add(new Uint8Array([226,227,207,211]));add('\n');
    object(1,'<< /Type /Catalog /Pages 2 0 R >>');
    object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>');
    pages.forEach((p,i)=>{
      const pageId=3+i*3,imageId=pageId+1,contentId=pageId+2,scale=842/Math.max(p.width,p.height),w=(p.width*scale).toFixed(3),h=(p.height*scale).toFixed(3);
      object(pageId,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Im0 '+imageId+' 0 R >> >> /Contents '+contentId+' 0 R >>');
      object(imageId,'<< /Type /XObject /Subtype /Image /Width '+p.width+' /Height '+p.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+p.bytes.length+' >>',p.bytes);
      const stream=ascii('q\n'+w+' 0 0 '+h+' 0 0 cm\n/Im0 Do\nQ\n');
      object(contentId,'<< /Length '+stream.length+' >>',stream);
    });
    const xref=offset;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
    add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    if(offset>scanMaxBytes)throw Error('O PDF excede 20 MB. Digitalize em grupos menores.');
    return parts;
  }
  // Fit the whole image to its available editing stage, without distorting aspect ratio.
  function scanFit(w,h,availableW,availableH){
    const scale=Math.min(Math.max(1,availableW)/Math.max(1,w),Math.max(1,availableH)/Math.max(1,h));
    return {width:Math.max(1,Math.floor(w*scale)),height:Math.max(1,Math.floor(h*scale))};
  }
  function bindDocumentScanner(form){
    const fileInput=form.querySelector('[name=_file]'),area=form.querySelector('[data-scan-area]'),camera=form.querySelector('[data-scan-camera]'),gallery=form.querySelector('[data-scan-gallery]'),status=form.querySelector('[data-attachment-status]');
    if(!fileInput||!area||!camera||!gallery||!status)return;
    let pages=[],source=null,quad=null,mode='color',busy=false,sequence=0,drag=-1,resizeWatcher=null,modalStatus=null;
    const inputHome=camera.parentElement;
    function stopFit(){resizeWatcher?.disconnect();resizeWatcher=null;}
    function fitStage(stage,canvas){
      stopFit();
      function size(){const r=stage.getBoundingClientRect(),f=scanFit(canvas.width,canvas.height,r.width-24,r.height-24);canvas.style.width=f.width+'px';canvas.style.height=f.height+'px';}
      size();requestAnimationFrame(size);
      if(typeof ResizeObserver==='function'){resizeWatcher=new ResizeObserver(size);resizeWatcher.observe(stage);}
    }
    function openEditor(){
      area.hidden=false;
      area.style.display='flex';
      if(!area.open)area.showModal();
    }
    function closeEditor(){
      stopFit();modalStatus=null;
      inputHome.append(camera,gallery);
      if(area.open)area.close();area.style.display='none';area.hidden=true;
    }
    const button=(label,fn,primary=false)=>{const b=document.createElement('button');b.type='button';b.className=primary?'mpcms-primary':'mpcms-secondary';b.textContent=label;b.onclick=fn;return b;};
    const say=t=>{status.textContent=t;if(modalStatus)modalStatus.textContent=t;};
    fileInput.addEventListener('change',()=>{if(fileInput.files?.length){scannedAttachments.delete(form);say('Arquivo selecionado: '+fileInput.files[0].name);}});
    function launch(input){if(busy)return;input.value='';input.click();}
    function reset(){sequence++;busy=false;source=null;quad=null;pages=[];closeEditor();area.replaceChildren();drag=-1;}
    area.addEventListener('cancel',e=>{e.preventDefault();reset();say('Digitalização cancelada.');});
    form.querySelector('[data-start-scan]').onclick=()=>launch(camera);
    form.querySelector('[data-scan-from-gallery]').onclick=()=>launch(gallery);
    function rotateSource(){if(!source)return;const c=document.createElement('canvas');c.width=source.height;c.height=source.width;const x=c.getContext('2d');x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(source,0,0);const oldHeight=source.height;quad=[quad[3],quad[0],quad[1],quad[2]].map(p=>({x:oldHeight-p.y,y:p.x}));source=c;render();}
    async function receive(file){
      if(!file||busy)return;if(pages.length>=scanMaxPages){say('Limite de '+scanMaxPages+' páginas por PDF.');return;}
      const seq=++sequence;busy=true;say('Preparando fotografia no celular…');
      try{const img=await scanLoad(file);if(seq!==sequence||!form.isConnected)return;source=img;const detected=scanAuto(img);quad=detected||scanInset(img.width,img.height);say(detected?'Contorno sugerido automaticamente. Confira os quatro cantos.':'Contorno não confirmado. Arraste os quatro cantos até a borda do papel.');render();}
      catch(e){if(seq===sequence)say(e.message||'Não foi possível abrir a imagem.');}finally{if(seq===sequence)busy=false;}
    }
    for(const input of [camera,gallery])input.addEventListener('change',()=>{const file=input.files?.[0];input.value='';receive(file);});
    function render(){
      stopFit();area.replaceChildren();area.append(camera,gallery);
      const header=document.createElement('div');header.style.cssText='flex:0 0 auto;padding:10px 12px;border-bottom:1px solid #c4ded4;background:#fff;';
      const titleRow=document.createElement('div');titleRow.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;';
      const heading=document.createElement('h3');heading.style.cssText='font-size:16px;line-height:1.2;margin:0;';heading.textContent='Digitalização • '+pages.length+' página(s)';titleRow.append(heading,button('Fechar',()=>{reset();say('Digitalização cancelada.');}));header.append(titleRow);
      const instructions=document.createElement('p');instructions.style.cssText='margin:5px 0 0;font-size:12px;line-height:1.3;';instructions.textContent=source?'Arraste os quatro pontos até as bordas da folha.':'Capture a próxima folha ou anexe o PDF.';header.append(instructions);area.append(header);
      const stage=document.createElement('div');stage.style.cssText='flex:1 1 0;min-height:0;min-width:0;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#dfe8e5;position:relative;';area.append(stage);
      const footer=document.createElement('div');footer.style.cssText='flex:0 0 auto;max-height:48%;min-height:0;display:flex;flex-direction:column;background:#fff;border-top:1px solid #c4ded4;padding:8px 12px max(8px,env(safe-area-inset-bottom));box-sizing:border-box;';area.append(footer);
      const toolScroll=document.createElement('div');toolScroll.style.cssText='overflow:auto;min-height:0;overscroll-behavior:contain;';footer.append(toolScroll);
      modalStatus=document.createElement('p');modalStatus.setAttribute('role','status');modalStatus.style.cssText='font-size:12px;line-height:1.25;margin:4px 0;overflow-wrap:anywhere;max-height:3.75em;overflow:auto;';modalStatus.textContent=status.textContent;toolScroll.append(modalStatus);
      const tools=document.createElement('div');tools.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0;';toolScroll.append(tools);
      openEditor();
      if(source){
        const canvas=document.createElement('canvas'),scale=Math.min(1,800/Math.max(source.width,source.height));canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));canvas.style.cssText='display:block;flex:none;max-width:none;max-height:none;touch-action:none;outline:1px solid #b5d1c9;background:#e6efec;';canvas.setAttribute('aria-label','Imagem da folha com quatro cantos ajustáveis');
        const ctx=canvas.getContext('2d');
        function paint(){ctx.drawImage(source,0,0,canvas.width,canvas.height);const q=quad.map(p=>({x:p.x*canvas.width/source.width,y:p.y*canvas.height/source.height}));ctx.strokeStyle='#008f63';ctx.lineWidth=3;ctx.beginPath();q.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();for(const p of q){ctx.beginPath();ctx.arc(p.x,p.y,Math.max(10,canvas.width/42),0,Math.PI*2);ctx.fillStyle='#00a86b';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();}}
        function point(e){const r=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(source.width,(e.clientX-r.left)*source.width/r.width)),y:Math.max(0,Math.min(source.height,(e.clientY-r.top)*source.height/r.height))};}
        canvas.onpointerdown=e=>{if(busy)return;const p=point(e);drag=quad.map((v,i)=>({i,d:scanDistance(v,p)})).sort((a,b)=>a.d-b.d)[0].i;canvas.setPointerCapture?.(e.pointerId);quad[drag]=p;paint();};
        canvas.onpointermove=e=>{if(drag<0||busy)return;quad[drag]=point(e);paint();};canvas.onpointerup=canvas.onpointercancel=()=>{drag=-1;};
        paint();stage.append(canvas);fitStage(stage,canvas);
        const select=document.createElement('select');select.setAttribute('aria-label','Melhoria da imagem');for(const [value,label] of [['color','Cor aprimorada — preserva carimbos'],['gray','Tons de cinza — melhora leitura'],['original','Cor original — apenas recorte']]){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}select.value=mode;
        select.style.cssText='width:100%;font-size:14px;box-sizing:border-box;margin:0;min-height:36px;';
        toolScroll.insertBefore(select,tools);
        let showingPreview=false;
        function editAgain(){showingPreview=false;stage.replaceChildren(canvas);fitStage(stage,canvas);previewButton.textContent='Ver prévia';}
        select.onchange=()=>{mode=select.value;if(showingPreview)editAgain();};
        const previewButton=button('Ver prévia',()=>{if(busy)return;if(showingPreview){editAgain();return;}try{const c=scanRectify(source,quad,mode,1000);c.style.cssText='display:block;flex:none;max-width:none;max-height:none;outline:1px solid #b5d1c9;';stage.replaceChildren(c);fitStage(stage,c);showingPreview=true;previewButton.textContent='Voltar ao recorte';say('Prévia processada. Confira texto, assinaturas e carimbos.');}catch(e){say(e.message);}});
        tools.append(button('Detectar contorno',()=>{if(busy)return;if(showingPreview)editAgain();const d=scanAuto(source);quad=d||scanInset(source.width,source.height);paint();say(d?'Contorno sugerido. Confira os cantos.':'Ajuste os cantos manualmente.');}),button('Girar 90°',()=>{if(!busy)rotateSource();}),previewButton,button('Refazer foto',()=>launch(camera)));
        footer.append(button('Guardar esta página',async()=>{if(busy)return;busy=true;const seq=sequence;say('Corrigindo perspectiva e qualidade…');try{const c=scanRectify(source,quad,mode),blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Não foi possível gerar a página.')),'image/jpeg',.89));const bytes=new Uint8Array(await blob.arrayBuffer());if(seq!==sequence||!form.isConnected)return;const total=pages.reduce((a,p)=>a+p.bytes.length,0)+bytes.length;if(total>scanMaxBytes-50000)throw Error('Limite de 20 MB por PDF. Use menos páginas.');pages.push({width:c.width,height:c.height,bytes});source=null;quad=null;render();say('Página '+pages.length+' guardada no celular.');}catch(e){if(seq===sequence)say(e.message);}finally{if(seq===sequence)busy=false;}},true));
      }else{
        if(pages.length){const summary=document.createElement('p');summary.textContent=pages.map((p,i)=>'Página '+(i+1)+' ('+Math.round(p.bytes.length/1024)+' KB)').join(' • ');stage.append(summary);summary.style.cssText='padding:16px;overflow:auto;max-height:100%;';}
        if(pages.length<scanMaxPages)tools.append(button('Escanear próxima página',()=>launch(camera),true),button('Usar foto da galeria',()=>launch(gallery)));
        if(pages.length)tools.append(button('Remover última página',()=>{if(busy)return;pages.pop();render();say('Última página removida.');}),button('Anexar PDF digitalizado',()=>{if(busy)return;try{const count=pages.length,parts=scanPdfParts(pages),blob=new Blob(parts,{type:'application/pdf'}),file=new File([blob],'documento-digitalizado-'+Date.now()+'.pdf',{type:'application/pdf'});if(file.size>scanMaxBytes)throw Error('O PDF excede 20 MB.');fileInput.value='';scannedAttachments.set(form,file);reset();say('PDF anexado: '+count+' página(s) • '+(file.size/1024/1024).toFixed(2)+' MB. '+(trainingProfile?'Modo de treinamento: não será publicado.':'O documento será enviado somente ao salvar e publicar.'));}catch(e){say(e.message);}},true));
      }
      for(const b of tools.querySelectorAll('button'))b.style.cssText='font-size:12px;min-height:36px;padding:6px 8px;white-space:normal;overflow-wrap:anywhere;';
      for(const b of footer.querySelectorAll(':scope > button'))b.style.cssText='width:100%;flex:0 0 auto;min-height:42px;margin-top:6px;';
      if(!source&&pages.length){const attach=[...tools.querySelectorAll('button')].find(b=>b.textContent==='Anexar PDF digitalizado');if(attach){footer.append(attach);attach.style.cssText='width:100%;min-height:42px;flex:0 0 auto;margin-top:6px;';}}
    }
    form.querySelector('[data-remove-attachment]').onclick=()=>{fileInput.value='';scannedAttachments.delete(form);reset();say('Nenhum novo documento selecionado.');};
  }

  function hasAccountsAttachments(schema){return schema.module==='prestacao_contas'&&(schema.fields||[]).some(f=>f.key==='documents');}
  function checkAccountsAttachments(files,confirmed,status,canPublish){
    if(!files.length)return;
    if(status!=='published'||!canPublish)throw Error('Anexe os documentos complementares somente ao publicar.');
    if(!confirmed)throw Error('Confirme a revisão dos documentos e a proteção de dados pessoais.');
    if(files.length>20)throw Error('Selecione até 20 anexos por vez.');
    const seen=new Set();
    for(const file of files){
      const ext=file.name.split('.').pop().toLowerCase();
      if(!['pdf','csv','xlsx'].includes(ext)||!file.size||file.size>20*1024*1024)throw Error('Use PDF, CSV ou XLSX de até 20 MB por anexo.');
      const key=file.name.toLowerCase();
      if(seen.has(key))throw Error('Há arquivos com nomes repetidos na seleção.');
      seen.add(key);
    }
  }
  function appendAccountsAttachment(previous,name,url){
    const href=U.safeUrl(url);
    if(!href)throw Error('Não foi possível obter o endereço do anexo.');
    const text=String(previous||'').trim();
    const label=name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').replace(/[\r\n]+/g,' ').trim();
    return [text,label+' — '+href].filter(Boolean).join('\n');
  }
  function renderForm(schema,record){
    const view=document.querySelector('.mpcms-view'),data=record?.data||{};
    view.innerHTML=`<div class="mpcms-form-page"><button class="mpcms-back" type="button">← Voltar para ${esc(schema.title)}</button><div class="mpcms-form-card"><div class="mpcms-form-title"><div><span class="mpcms-kicker">${record?'EDITAR REGISTRO':'NOVO REGISTRO'}</span><h2>${record?'Editar':'Cadastrar'} ${esc(schema.title)}</h2><p>Preencha os campos oficiais abaixo. Você pode salvar como rascunho antes de publicar.</p></div></div><form id="mpcmsForm"><section><h3>Identificação</h3><div class="mpcms-grid2"><label>Título do registro<input name="_title" value="${esc(record?.title||'')}" required></label><label>Resumo curto<input name="_summary" value="${esc(record?.summary||'')}"></label></div></section><section><h3>Informações do módulo</h3>${schema.allows_statement?`<label class="mpcms-statement-toggle"><input type="checkbox" name="_statement" ${data._statement===true?'checked':''}> Publicar declaração oficial de não ocorrência</label><div data-statement-fields><label>Período<input name="_period" value="${esc(data._period||'')}"></label><label>Justificativa oficial<textarea name="_justification">${esc(data._justification||'')}</textarea></label><label>Autoridade responsável<input name="_authority" value="${esc(data._authority||'')}"></label><label>Data da declaração<input type="date" name="_reference_date" value="${esc(data._reference_date||'')}"></label></div>`:''}<div class="mpcms-grid2" data-module-fields>${(schema.fields||[]).map(f=>inputFor(f,data[f.key])).join('')}</div></section><section><h3>Documento / comprovante</h3><div class="mpcms-grid2"><div><label>Arquivo oficial<input type="file" name="_file" accept="application/pdf,image/jpeg,image/png,image/webp,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0"><button type="button" class="mpcms-primary" data-start-scan>Escanear documento</button><button type="button" class="mpcms-secondary" data-scan-from-gallery>Digitalizar foto da galeria</button><button type="button" class="mpcms-secondary" data-remove-attachment>Remover seleção</button></div><input type="file" accept="image/*" capture="environment" data-scan-camera aria-label="Capturar documento com a câmera" style="position:absolute;width:1px;height:1px;opacity:0;padding:0;pointer-events:none" tabindex="-1"><input type="file" accept="image/*" data-scan-gallery aria-label="Escolher foto para digitalizar" style="position:absolute;width:1px;height:1px;opacity:0;padding:0;pointer-events:none" tabindex="-1"><p data-attachment-status role="status" style="font-size:13px;overflow-wrap:anywhere">Nenhum novo documento selecionado.</p></div><label>Link público direto do documento, se houver<input type="url" name="_source_url" value="${esc(record?.source_url||'')}" placeholder="https://…"></label></div><dialog data-scan-area hidden aria-label="Editor de digitalização de documento" style="position:fixed;inset:0;width:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;box-sizing:border-box;background:#f5faf8;color:#17384f;flex-direction:column;overflow:hidden;display:none;"></dialog>${record?.file_url?`<div class="mpcms-current-file">Arquivo atual: <a href="${esc(U.safeUrl(record.file_url))}" target="_blank" rel="noopener">visualizar</a></div>`:''}</section><div class="mpcms-form-actions"><button class="mpcms-secondary" type="submit" data-save="draft">Salvar rascunho</button>${roleCanPublish()?'<button class="mpcms-primary" type="submit" data-save="published">Salvar e publicar</button>':'<button class="mpcms-primary" type="submit" data-save="draft">Enviar para revisão</button>'}${record&&roleCanPublish()?'<button class="mpcms-danger" type="button" data-archive-form>Arquivar</button>':''}</div><div class="mpcms-form-status"></div></form></div></div>`;
    view.querySelector('.mpcms-back').addEventListener('click',()=>openModule(schema.module));
    const form=view.querySelector('#mpcmsForm');if(selectedSector==='licitacoes')procurementFormTabs(form,schema,record);bindDocumentScanner(form);const toggle=form.querySelector('[name=_statement]');function statementMode(){const on=toggle?.checked;form.querySelector('[data-statement-fields]')?.toggleAttribute('hidden',!on);form.querySelectorAll('[data-module-fields] input,[data-module-fields] select,[data-module-fields] textarea').forEach(n=>n.disabled=!!on);}
    if(toggle){toggle.onchange=statementMode;statementMode();}
    if(hasAccountsAttachments(schema)&&roleCanPublish()&&!trainingProfile){
      const field=form.querySelector('[name="documents"]');
      if(field){
        const section=document.createElement('div');section.className='mpcms-current-file';
        section.innerHTML='<label>Adicionar anexos complementares (PDF, CSV ou XLSX; até 20 arquivos de 20 MB)<input type="file" name="_accounts_attachments" multiple accept=".pdf,.csv,.xlsx,application/pdf,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><p data-accounts-files role="status">Nenhum arquivo adicional selecionado.</p><label class="mpcms-statement-toggle"><input type="checkbox" name="_accounts_reviewed"> Confirmo que os anexos foram conferidos e estão próprios para publicação, sem dados pessoais protegidos.</label><p>Os novos links serão acrescentados à lista de anexos complementares. O arquivo principal e os links anteriores serão mantidos.</p>';
        field.closest('label').after(section);
        const input=section.querySelector('[name="_accounts_attachments"]'),info=section.querySelector('[data-accounts-files]');
        input.addEventListener('change',()=>{info.textContent=input.files.length?Array.from(input.files).map(f=>f.name).join(' • '):'Nenhum arquivo adicional selecionado.';section.querySelector('[name="_accounts_reviewed"]').checked=false;});
      }
    }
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
      const file=scannedAttachments.get(form)||fd.get('_file');
      if(status==='published'){const errors=U.validate(schema,{title:String(fd.get('_title')||''),data:payloadData,file_url:file?.size?'https://documento.local/selecionado':record?.file_url,source_url:String(fd.get('_source_url')||'')});if(errors.length)throw Error(errors.join(' '));}
      if(file?.size&&status!=='published')throw Error('Salve o rascunho sem o arquivo. Anexe o documento público ao publicar.');
      const additional=hasAccountsAttachments(schema)?Array.from(form.querySelector('[name="_accounts_attachments"]')?.files||[]):[];
      checkAccountsAttachments(additional,fd.get('_accounts_reviewed')==='on',status,roleCanPublish());
      if(additional.length&&file?.size)throw Error('Para preservar o arquivo principal, salve os anexos complementares separadamente.');
      if(additional.length){
        const list=form.querySelector('[name="documents"]'),input=form.querySelector('[name="_accounts_attachments"]');
        let completed=0;
        try{
          for(const item of additional){
            st.textContent='Anexando documento '+(completed+1)+' de '+additional.length+'…';
            const url=await uploadFile(item,schema.module);
            payloadData.documents=appendAccountsAttachment(payloadData.documents,item.name,url);
            list.value=payloadData.documents;completed++;
          }
        }catch(error){
          if(completed>0){input.value='';form.querySelector('[data-accounts-files]').textContent=completed+' anexos enviados; links preservados acima. Selecione somente os arquivos restantes.';}
          throw error;
        }
        input.value='';form.querySelector('[data-accounts-files]').textContent=completed+' anexos enviados; links acrescentados à lista.';
      }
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

  // Planilhas salvas pelo Excel podem vir em Windows-1252.
  async function readCsvFile(file){const bytes=await file.arrayBuffer();try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{return new TextDecoder('windows-1252').decode(bytes);}}
  function renderImport(schema){
    const host=document.querySelector('.mpcms-view');host.innerHTML=`<div class="mpcms-form-card"><button data-back type="button" class="mpcms-secondary">← Voltar</button><h2>Importar ${esc(schema.title)}</h2><p>1. Baixe o modelo. 2. Preencha no Excel ou Google Planilhas. 3. Salve como CSV e selecione o arquivo. Até 2.000 registros e 5 MB.</p><p>Aceita valores como 1.234,56, datas como 16/12/2026 e meses como 12/2026. Tudo entra como rascunho e linhas repetidas são ignoradas.</p><button data-template type="button" class="mpcms-secondary">Baixar modelo CSV</button><label>Arquivo CSV<input type="file" accept=".csv,text/csv" data-file></label><p data-message role="status"></p><div data-preview></div><button data-confirm type="button" class="mpcms-primary" disabled>Importar como rascunho</button></div>`;
    const headers=['Título','Resumo',...schema.fields.map(f=>f.label||f.key),'Fonte oficial'],quote=v=>'"'+String(v).replaceAll('"','""')+'"';let payload=[];
    const keys=['_title','_summary',...schema.fields.map(f=>f.key),'_source_url'],unique=new Set(headers.map(norm)).size===headers.length;
    const message=host.querySelector('[data-message]'),preview=host.querySelector('[data-preview]'),confirmButton=host.querySelector('[data-confirm]');
    host.querySelector('[data-back]').onclick=()=>renderModule(schema);
    host.querySelector('[data-template]').onclick=()=>{const url=URL.createObjectURL(new Blob(['\ufeff'+(unique?headers:keys).map(quote).join(';')+'\r\n'],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=schema.module+'-modelo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
    function lines(items,heading){const h=document.createElement('h3'),ul=document.createElement('ul');h.textContent=heading;for(const text of items){const li=document.createElement('li');li.textContent=text;ul.append(li);}preview.append(h,ul);}
    host.querySelector('[data-file]').onchange=async e=>{
      payload=[];confirmButton.disabled=true;preview.replaceChildren();message.textContent='';
      try{
        const f=e.target.files[0];if(!f)return;if(/\.xlsx?$/i.test(f.name))throw Error('Salve a planilha como CSV antes de importar.');if(f.size>5*1024*1024)throw Error('O arquivo excede 5 MB.');
        const result=U.prepareImport(schema,U.parseCsv(await readCsvFile(f)),records);
        if(result.errors.length){message.textContent=result.errors.length+' problema(s) encontrado(s). Nada foi importado. Corrija e selecione o arquivo de novo.';lines(result.errors.slice(0,50),'O que corrigir');return;}
        payload=result.items.map(item=>({module:schema.module,department:staff.role==='admin'?schema.department_code:staff.department,status:'draft',...item}));
        message.textContent=payload.length+' registro(s) prontos para importar.'+(result.duplicates?' '+result.duplicates+' repetido(s) serão ignorados.':'')+(result.incomplete?' '+result.incomplete+' ainda precisam de campo obrigatório ou documento antes de publicar.':'');
        if(payload.length)lines(payload.slice(0,10).map(r=>r.title),'Primeiros registros');confirmButton.disabled=!payload.length;
      }catch(err){message.textContent=err.message;payload=[];}
    };
    confirmButton.onclick=async()=>{if(trainingProfile){message.textContent=trainingMessage;return;}if(!payload.length)return;confirmButton.disabled=true;message.textContent='Importando…';try{const c=await getClient();const {error}=await c.from('portal_records').insert(payload);if(error)throw error;payload=[];await openModule(schema.module)}catch(err){message.textContent='Importação não concluída: '+err.message;confirmButton.disabled=false}};
  }
  // Publica em lote apenas rascunhos completos; o banco repete a validação e as permissões.
  function addBulkPublish(view,schema){
    const drafts=records.filter(r=>r.status==='draft');if(!roleCanPublish()||!drafts.length)return;
    const ready=drafts.filter(r=>!U.validate(schema,r).length),button=document.createElement('button');
    button.type='button';button.className='mpcms-secondary';button.dataset.bulkPublish='';button.textContent='Publicar rascunhos completos ('+ready.length+' de '+drafts.length+')';button.disabled=!ready.length;
    button.onclick=async()=>{
      if(trainingProfile){alert(trainingMessage);return;}
      if(!confirm('Publicar '+ready.length+' registro(s) de '+schema.title+' no portal? Eles ficarão visíveis para todos.'))return;
      button.disabled=true;let done=0;
      try{const c=await getClient();for(let i=0;i<ready.length;i+=50){button.textContent='Publicando '+done+' de '+ready.length+'…';const {data,error}=await c.from('portal_records').update({status:'published'}).in('id',ready.slice(i,i+50).map(r=>r.id)).eq('status','draft').select('id');if(error)throw error;done+=data?.length||0;}
        if(done<ready.length)alert(done+' de '+ready.length+' publicados. Os demais foram alterados por outra pessoa ou exigem permissão.');
      }catch(err){alert(done+' publicado(s) antes do erro: '+err.message);}
      await openModule(schema.module);
    };
    view.querySelector('[data-import]')?.after(button);
  }

  window.ManariSectorCMS={open,close,sectorGroups};
})();