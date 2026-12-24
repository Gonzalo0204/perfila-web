/* Crecimiento de la población por región: variación anual entre la población censada en 2017 y en 2024.
   Fuentes: INE, Censo 2017 (población efectivamente censada, total país 17.574.003) y Censo 2024 (18.480.432).
   El Censo 2017 fue de hecho y el 2024 de derecho: el INE advierte que la comparación es referencial. */
(function(root){
const CENSO={'Arica y Parinacota':[226068,244569],'Tarapacá':[330558,369806],'Antofagasta':[607534,635416],'Atacama':[286168,299180],'Coquimbo':[757586,832864],'Valparaíso':[1815902,1896053],'Metropolitana':[7112808,7400741],"O'Higgins":[914555,987228],'Maule':[1044950,1123008],'Ñuble':[480609,512289],'Biobío':[1556805,1613059],'La Araucanía':[957224,1010423],'Los Ríos':[384837,398230],'Los Lagos':[828708,890284],'Aysén':[103158,100745],'Magallanes':[166533,166537]};
const ANIOS=7;
const nor=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const dos=n=>(Math.round(n*100)/100+0).toFixed(2).replace('.',',');
/** [región, tasa anual en %] o null si la región no se reconoce. */
function tasa(region){const k=Object.keys(CENSO).find(k=>nor(region).includes(nor(k)));if(!k)return null;
 const [a,b]=CENSO[k];return [k,Math.round((Math.pow(b/a,1/ANIOS)-1)*10000)/100+0]}
const region=P=>(P&&P.claves&&P.claves.region)||(P&&P.meta&&P.meta.region)||'';
/** ¿La tasa que usa el estudio es la censal de su región? */
function esCensal(P,t){const c=tasa(region(P));return !!c&&Math.abs(c[1]-Number(t))<0.006}
/** De dónde sale la tasa, para continuar la frase "una tasa de X% anual, …". */
const origen=(P,t)=>esCensal(P,t)?'obtenida de la variación de la población de la región entre los censos 2017 y 2024 (INE)':'definida por la institución formuladora';
/** Aviso cuando la tasa escrita no es la censal de la región y no trae otra fuente. */
function aviso(P,t){const c=tasa(region(P));if(!c||esCensal(P,t)||String(t==null?'':t).trim()==='')return '';
 return `La tasa de crecimiento usada (${dos(Number(t)||0)}% anual) no es la de la Región ${c[0]} entre los censos 2017 y 2024, que es de ${dos(c[1])}% anual (INE). Usa esa cifra o indica en el estudio de dónde sale la tuya.`}
const API={CENSO,ANIOS,tasa,esCensal,origen,aviso};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaCrec=API;
})(typeof globalThis!=='undefined'?globalThis:this);
