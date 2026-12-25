// Corrige el Servicio de Salud de las comunas que quedaron mal asignadas o sin Servicio en datos_comunales.json.
// Fuente: DFL N° 1 de 2005 del MINSAL y D.S. N° 140 de 2004 (territorio de los Servicios de Salud).
// Navidad (6205): el listado de establecimientos del DEIS y los REM la registran en el Servicio Valparaíso San Antonio.
// Uso: node tools/salud/servicio_comuna.mjs app/datos_comunales.json
import fs from 'node:fs';
const FIX={5303:'08',6205:'06',9209:'29',12202:'26',12302:'26'};
const f=process.argv[2],d=JSON.parse(fs.readFileSync(f,'utf8'));
for(const [cut,ssc] of Object.entries(FIX)){const c=d.com[cut];console.log(c.n+': '+(c.ss||'sin Servicio')+' -> '+d.ssn[ssc]);c.ssc=ssc;c.ss=d.ssn[ssc]}
fs.writeFileSync(f,JSON.stringify(d));
