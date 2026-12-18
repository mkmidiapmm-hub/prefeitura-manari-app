/* Repasse somente leitura dos Dados Abertos do TCE-PE (DespesasMunicipais) do Município de Manari (P180).
   O TCE-PE não libera CORS e só atende IPs do Brasil; a gestão do portal usa este endereço para importar empenhos.
   Aceita apenas ano e mês; não é um repasse genérico. O conteúdo é devolvido como veio (windows-1252). */
export const SOURCE='https://sistemas.tcepe.tc.br/DadosAbertos/DespesasMunicipais!json';
export function sourceUrl(params,now=new Date()){
 const ano=Number(params.get('ano')),mes=Number(params.get('mes'));
 if(!Number.isInteger(ano)||ano<2013||ano>now.getUTCFullYear())return null;
 if(!Number.isInteger(mes)||mes<1||mes>12)return null;
 if([...params.keys()].some(k=>!['ano','mes'].includes(k)))return null;
 return SOURCE+'?CODIGO_MUNICIPIO=P180&ANOREFERENCIA='+ano+'&MESREFERENCIA='+mes;
}
export async function onRequest(context){
 const {request}=context;
 if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}});
 const target=sourceUrl(new URL(request.url).searchParams);
 if(!target)return new Response(JSON.stringify({error:'Informe ano (2013 em diante) e mês (1 a 12).'}),{status:400,headers:{'Content-Type':'application/json; charset=utf-8'}});
 try{
  const upstream=await fetch(target,{headers:{Accept:'application/json'},cf:{cacheTtl:21600,cacheEverything:true}});
  if(!upstream.ok)throw new Error('TCE-PE indisponível');
  return new Response(upstream.body,{status:200,headers:{'Content-Type':'application/json; charset=windows-1252','Cache-Control':'public, max-age=21600','X-Content-Type-Options':'nosniff','X-Fonte':'TCE-PE Dados Abertos'}});
 }catch{
  return new Response(JSON.stringify({error:'Fonte do TCE-PE temporariamente indisponível'}),{status:503,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
 }
}
