"""Agrega a datos_comunales.json la estacionalidad de las urgencias y las defunciones por edad, sexo y causa (DEIS).
Uso: python3 -I estacion.py src/estacion.json ../../app/datos_comunales.json"""
import json, sys

src, dst = sys.argv[1], sys.argv[2]
J = json.load(open(src, encoding='utf8'))
d = json.load(open(dst, encoding='utf8'))
CAPITULO = {
    'A00-B99': 'Enfermedades infecciosas y parasitarias', 'C00-D48': 'Tumores', 'D50-D89': 'Enfermedades de la sangre',
    'E00-E90': 'Enfermedades endocrinas y metabólicas', 'F00-F99': 'Trastornos mentales', 'G00-G99': 'Enfermedades del sistema nervioso',
    'H00-H59': 'Enfermedades del ojo', 'H60-H95': 'Enfermedades del oído', 'I00-I99': 'Enfermedades del sistema circulatorio',
    'J00-J99': 'Enfermedades del sistema respiratorio', 'K00-K93': 'Enfermedades del sistema digestivo', 'L00-L99': 'Enfermedades de la piel',
    'M00-M99': 'Enfermedades osteomusculares', 'N00-N99': 'Enfermedades del sistema genitourinario', 'O00-O99': 'Embarazo, parto y puerperio',
    'P00-P96': 'Afecciones del período perinatal', 'Q00-Q99': 'Malformaciones congénitas', 'R00-R99': 'Causas mal definidas',
    'S00-T98': 'Traumatismos y otras causas externas', 'U00-U99': 'COVID-19 y otros códigos especiales', 'V01-Y98': 'Causas externas'}
n = m = 0
for cut, c in d['com'].items():
    o = J['O'].get(cut, {})
    c.pop('uem', None)
    c.pop('dfn', None)
    if 'u' in o and c.get('urg') and sum(o['u'][1]):
        aps = [r for r in c['urg'] if r[2] in ('SAPU', 'SAR', 'SUR')]
        esperado = sum(r[4] for r in (aps if o['u'][0] else c['urg']))
        assert esperado == sum(o['u'][1]), (cut, 'los meses no suman el total anual')
        c['uem'] = o['u']
        n += 1
    if 'd' in o:
        c['dfn'] = o['d']
        m += 1
d['dfnCap'] = [CAPITULO[k] for k in J['keys']]
d['fuentes'].update({
    'uem': 'MINSAL-DEIS, Atenciones de Urgencia 2025, registro diario por establecimiento, causa y tramo de edad',
    'dfn': 'MINSAL-DEIS, Defunciones 2024 y 2025 por comuna de residencia, sexo, edad y causa'})
json.dump(d, open(dst, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('urgencias por mes:', n, 'comunas; defunciones:', m, 'comunas')
