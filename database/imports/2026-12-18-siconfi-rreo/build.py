"""Monta os arquivos de importação a partir dos anexos 1 e 2 do RREO (Siconfi).

Entradas (copiadas da API do Tesouro e conferidas por soma de controle):
  rreo-anexo1-receitas.txt  ano|cod_conta|conta|prev_inicial|prev_atualizada|no_bimestre|ate_bimestre
  rreo-anexo2-despesas.txt  ano|ordem|E/I|cod_conta|conta|dot_inicial|dot_atualizada|empenhado|liquidado|rpnp
Saídas em sys.argv[1].
"""
import csv, json, sys, os
from collections import defaultdict

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
URL = ("https://apidatalake.tesouro.gov.br/ords/siconfi/tt/rreo?an_exercicio={ano}&nr_periodo={per}"
       "&co_tipo_demonstrativo=RREO&no_anexo=RREO-Anexo%20{an}&id_ente=2609154")
PER = {2023: 6, 2024: 6, 2025: 6, 2026: 5}
REF = {2023: '2023-12-31', 2024: '2024-12-31', 2025: '2025-12-31', 2026: '2026-10-31'}
MESES = {6: 'janeiro a dezembro', 5: 'janeiro a outubro'}
BIM = {6: 'novembro e dezembro', 5: 'setembro e outubro'}

def num(v):
    return float(v) if v not in ('', None) else None

def br(v):
    """Número no formato aceito pelo importador: sem milhar, vírgula decimal."""
    return f"{v:.2f}".replace('.', ',')

def brl(v):
    s = f"{v:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.')
    return 'R$ ' + s

# ---------------- Receitas (anexo 1) ----------------
CC, CI, CK = 'Receitas Correntes', 'Receitas Correntes intraorçamentárias', 'Receitas de Capital'
ITC, TC, TK = '(transferências correntes)', 'Transferências correntes', 'Transferências de capital'
ESPECIES = {  # cod_conta: (categoria, origem, espécie, complemento do título)
    'Impostos': (CC, 'Impostos, taxas e contribuições de melhoria', 'Impostos', ''),
    'Taxas': (CC, 'Impostos, taxas e contribuições de melhoria', 'Taxas', ''),
    'ContribuicaoDeMelhoria': (CC, 'Impostos, taxas e contribuições de melhoria', 'Contribuição de melhoria', ''),
    'ContribuicoesSociais': (CC, 'Contribuições', 'Contribuições sociais', ''),
    'ContribuicoesEconomicas': (CC, 'Contribuições', 'Contribuições econômicas', ''),
    'ContribuicaoDeIluminacaoPublica': (CC, 'Contribuições', 'Contribuição para o custeio do serviço de iluminação pública', ''),
    'ReceitasImobiliarias': (CC, 'Receita patrimonial', 'Exploração do patrimônio imobiliário', ''),
    'ReceitasDeValoresMobiliarios': (CC, 'Receita patrimonial', 'Valores mobiliários (rendimentos de aplicações)', ''),
    'OutrasReceitasPatrimoniais': (CC, 'Receita patrimonial', 'Demais receitas patrimoniais', ''),
    'ServicosAdministrativosEComerciaisGerais': (CC, 'Receita de serviços', 'Serviços administrativos e comerciais gerais', ''),
    'ServicosEAtividadesReferentesASaude': (CC, 'Receita de serviços', 'Serviços e atividades referentes à saúde', ''),
    'OutrosServicos': (CC, 'Receita de serviços', 'Outros serviços', ''),
    'TransferenciasCorrentesDaUniaoEDeSuasEntidades': (CC, TC, 'Transferências da União e de suas entidades', ITC),
    'TransferenciasCorrentesDosEstadosEDoDistritoFederalEDeSuasEntidades': (CC, TC, 'Transferências do Estado e de suas entidades', ITC),
    'TransferenciasCorrentesDeOutrasInstituicoesPublicas': (CC, TC, 'Transferências de outras instituições públicas', ITC),
    'IndenizacoesERestituicoes': (CC, 'Outras receitas correntes', 'Indenizações, restituições e ressarcimentos', ''),
    'BensDireitosEValoresIncorporadosAoPatrimonioPublico': (CC, 'Outras receitas correntes', 'Bens, direitos e valores incorporados ao patrimônio público', ''),
    'ReceitasCorrentesDiversas': (CC, 'Outras receitas correntes', 'Demais receitas correntes', ''),
    'AlienacaoDeBensMoveis': (CK, 'Alienação de bens', 'Alienação de bens móveis', ''),
    'AlienacaoDeBensImoveis': (CK, 'Alienação de bens', 'Alienação de bens imóveis', ''),
    'TransferenciasDeCapitalDaUniaoEDeSuasEntidades': (CK, TK, 'Transferências da União e de suas entidades', '(transferências de capital)'),
    'TransferenciasDeCapitalDosEstadosEDoDistritoFederalEDeSuasEntidades': (CK, TK, 'Transferências do Estado e de suas entidades', '(transferências de capital)'),
    'ContribuicoesSociaisIntra': (CI, 'Contribuições', 'Contribuições sociais (intraorçamentárias)', ''),
    'ServicosAdministrativosEComerciaisGeraisIntra': (CI, 'Receita de serviços', 'Serviços administrativos e comerciais gerais (intraorçamentárias)', ''),
}
GRUPOS = {'ReceitasExcetoIntraOrcamentarias', 'ReceitasCorrentes', 'ReceitaTributaria', 'ReceitaDeContribuicoes',
          'ReceitaPatrimonial', 'ReceitaDeServicos', 'TransferenciasCorrentes', 'OutrasReceitasCorrentes',
          'ReceitasDeCapital', 'AlienacaoDeBens', 'TransferenciasDeCapital', 'ReceitasIntraOrcamentariasTotal',
          'SubtotalDasReceitas', 'TotalReceitas', 'Deficit', 'TotalReceitasComDeficit', 'ReceitasIntraOrcamentarias',
          'ReceitasCorrentesIntra', 'ReceitaDeContribuicoesIntra', 'ReceitaDeServicosIntra'}

rec = defaultdict(dict)
for line in open('rreo-anexo1-receitas.txt', encoding='utf-8'):
    ano, cod, conta, ini, atu, nob, ate = line.rstrip('\n').split('|')
    rec[int(ano)][cod] = dict(conta=conta, ini=num(ini), atu=num(atu), nob=num(nob), ate=num(ate))

labels = ['Título', 'Resumo', 'Exercício', 'Mês', 'Fonte de recurso', 'Categoria econômica', 'Valor arrecadado',
          'Descrição', 'Previsão atualizada', 'Origem', 'Espécie', 'Desdobramento', 'Data de referência', 'Fonte oficial']
rows, controle_rec, problemas = [], {}, []
for ano in (2023, 2024, 2025):
    per = PER[ano]
    soma_prev = soma_arr = 0.0
    for cod, v in rec[ano].items():
        if cod in GRUPOS:
            continue
        if cod not in ESPECIES:
            problemas.append(f'{ano}: conta sem classificação {cod}')
            continue
        if not any([v['ini'], v['atu'], v['ate']]):
            continue
        cat, orig, esp, comp = ESPECIES[cod]
        prev, arr, bim = v['atu'] or 0.0, v['ate'] or 0.0, v['nob'] or 0.0
        soma_prev += prev; soma_arr += arr
        titulo = f'Receita {ano} — {esp}' + (f' {comp}' if comp else '')
        desc = (f'Valores acumulados de {MESES[per]} de {ano}, do Relatório Resumido da Execução Orçamentária '
                f'(Anexo 1) enviado ao Tesouro Nacional (Siconfi). Arrecadado só em {BIM[per]}: {brl(bim)}.')
        rows.append([titulo, '', str(ano), f'12/{ano}', '', cat, br(arr), desc, br(prev), orig, esp,
                     f'Total da espécie, conforme o RREO do {per}º bimestre de {ano}',
                     '/'.join(reversed(REF[ano].split('-'))), URL.format(ano=ano, per=per, an='01')])
    sub = rec[ano]['SubtotalDasReceitas']
    controle_rec[ano] = dict(registros=sum(1 for r in rows if r[2] == str(ano)),
                             previsao_atualizada=round(soma_prev, 2), arrecadado=round(soma_arr, 2),
                             rreo_subtotal_previsao=sub['atu'], rreo_subtotal_arrecadado=sub['ate'])
    for a, b in ((soma_prev, sub['atu']), (soma_arr, sub['ate'])):
        if abs(a - b) > 0.005:
            problemas.append(f'{ano}: soma das espécies {a:.2f} difere do subtotal do RREO {b:.2f}')

with open(f'{OUT}/receitas-2023-2025-importacao.csv', 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f, delimiter=';', quoting=csv.QUOTE_ALL, lineterminator='\r\n')
    w.writerow(labels); w.writerows(rows)

# ---------------- Despesas por função e subfunção (anexo 2) ----------------
FUNCOES = {'Legislativa': '01', 'Judiciária': '02', 'Essencial à Justiça': '03', 'Administração': '04',
           'Defesa Nacional': '05', 'Segurança Pública': '06', 'Relações Exteriores': '07',
           'Assistência Social': '08', 'Previdência Social': '09', 'Saúde': '10', 'Trabalho': '11',
           'Educação': '12', 'Cultura': '13', 'Direitos da Cidadania': '14', 'Urbanismo': '15',
           'Habitação': '16', 'Saneamento': '17', 'Gestão Ambiental': '18', 'Ciência e Tecnologia': '19',
           'Agricultura': '20', 'Organização Agrária': '21', 'Indústria': '22', 'Comércio e Serviços': '23',
           'Comunicações': '24', 'Energia': '25', 'Transporte': '26', 'Desporto e Lazer': '27',
           'Encargos Especiais': '28', 'Reserva de Contingência': '99'}
desp, controle_desp = [], {}
cur = None
for line in open('rreo-anexo2-despesas.txt', encoding='utf-8'):
    ano, ordem, esf, cod, conta, di, da, emp, liq, rp = line.rstrip('\n').split('|')
    ano = int(ano); per = PER[ano]
    esfera = 'Exceto intraorçamentárias' if esf == 'E' else 'Intraorçamentárias'
    vals = dict(dotacao_inicial=num(di), dotacao_atualizada=num(da), valor_empenhado=num(emp),
                valor_liquidado=num(liq), inscritas_rp_nao_processados=num(rp))
    if conta.startswith(('DESPESAS (', 'TOTAL (')):
        nivel, fcod, fnome, sub = 'total', None, None, conta
        cur = None
    elif conta in FUNCOES:
        nivel, fcod, fnome, sub = 'funcao', FUNCOES[conta], conta, None
        cur = (fcod, fnome)
    else:
        if cur is None:
            problemas.append(f'{ano}: subfunção sem função {conta}'); continue
        nivel, (fcod, fnome) = 'subfuncao', cur
        sub = conta.split(' - ', 1)[1] if conta.startswith('FU') and ' - ' in conta else conta
        if sub == 'Demais Subfunções':
            sub = 'Demais subfunções'
        if conta.startswith('FU') and conta[2:4] != fcod:
            problemas.append(f'{ano}: {conta} fora da função {fcod}')
    desp.append(dict(exercicio=ano, bimestre=per, data_referencia=REF[ano], esfera=esfera,
                     nivel_agregacao=nivel, ordem_no_demonstrativo=int(ordem),
                     codigo_funcao=fcod, funcao=fnome, codigo_subfuncao=None,
                     subfuncao=sub if nivel == 'subfuncao' else None,
                     linha_total=sub if nivel == 'total' else None,
                     **vals, valor_pago=None,
                     fonte_documental=f'RREO do {per}º bimestre de {ano}, Anexo 2 (Siconfi), valores acumulados de {MESES[per]}',
                     url_documento=URL.format(ano=ano, per=per, an='02'), anexo_rreo='RREO-Anexo 02',
                     status='draft'))

z = lambda v: v or 0.0
for ano in PER:
    for esfera, total_nome in (('Exceto intraorçamentárias', 'DESPESAS (EXCETO INTRA-ORÇAMENTÁRIAS) (I)'),
                               ('Intraorçamentárias', 'DESPESAS (INTRA-ORÇAMENTÁRIAS) (II)')):
        rs = [r for r in desp if r['exercicio'] == ano and r['esfera'] == esfera]
        total = next(r for r in rs if r['nivel_agregacao'] == 'total' and r['linha_total'] == total_nome)
        funcs = [r for r in rs if r['nivel_agregacao'] == 'funcao']
        for k in ('dotacao_inicial', 'dotacao_atualizada', 'valor_empenhado', 'valor_liquidado'):
            s = sum(z(r[k]) for r in funcs)
            if abs(s - z(total[k])) > 0.005:
                problemas.append(f'{ano} {esfera} {k}: funções {s:.2f} x total {z(total[k]):.2f}')
            for fr in funcs:
                subs = [r for r in rs if r['nivel_agregacao'] == 'subfuncao' and r['codigo_funcao'] == fr['codigo_funcao']]
                ss = sum(z(r[k]) for r in subs)
                if subs and abs(ss - z(fr[k])) > 0.005:  # Reserva de Contingência não tem subfunções
                    problemas.append(f'{ano} {esfera} {fr["funcao"]} {k}: subfunções {ss:.2f} x função {z(fr[k]):.2f}')
        controle_desp.setdefault(ano, {})[esfera] = dict(
            funcoes=len(funcs), subfuncoes=sum(1 for r in rs if r['nivel_agregacao'] == 'subfuncao'),
            **{k: z(total[k]) for k in ('dotacao_inicial', 'dotacao_atualizada', 'valor_empenhado', 'valor_liquidado')})

campos = list(desp[0].keys())
with open(f'{OUT}/despesas-por-funcao-2023-2026.csv', 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, fieldnames=campos, delimiter=';', lineterminator='\r\n')
    w.writeheader()
    for r in desp:
        w.writerow({k: ('' if v is None else (f'{v:.2f}' if isinstance(v, float) else v)) for k, v in r.items()})
with open(f'{OUT}/despesas-por-funcao-2023-2026.json', 'w', encoding='utf-8') as f:
    json.dump(desp, f, ensure_ascii=False, indent=1)
with open(f'{OUT}/controle.json', 'w', encoding='utf-8') as f:
    json.dump(dict(receitas=controle_rec, despesas_por_funcao=controle_desp, problemas=problemas), f, ensure_ascii=False, indent=1)
print(json.dumps(dict(receitas=controle_rec, linhas_receitas=len(rows), linhas_despesas=len(desp), problemas=problemas), ensure_ascii=False, indent=1))
