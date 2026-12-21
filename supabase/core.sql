-- Perfila · motor Core: parámetros normativos, informes generados y archivos.
-- Pegar completo en Supabase > SQL Editor > Run (después de schema.sql y admin.sql). Se puede correr varias veces.
-- Archivo generado por tools/core_sql.mjs desde core/sni_master_params.json: no editar a mano.

-- 1. Parámetros normativos (TSD, UTM de enero, topes FRIL y menor a 5.000 UTM, prohibiciones, checklist BIP).
--    Todos los usuarios con sesión los leen; solo el administrador los cambia. /api/informe usa esta tabla
--    y, si está vacía, el archivo core/sni_master_params.json del repositorio.
create table if not exists public.parametros (
  clave         text primary key,
  json          jsonb not null,
  fuente        text,
  vigente_desde date,
  upd           timestamptz not null default now()
);
alter table public.parametros enable row level security;
drop policy if exists "leer parametros" on public.parametros;
drop policy if exists "admin parametros" on public.parametros;
create policy "leer parametros" on public.parametros for select to authenticated using (true);
create policy "admin parametros" on public.parametros for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.parametros to authenticated;

insert into public.parametros (clave, json, fuente, vigente_desde) values (
  'sni_master_params',
  $PARAMS${
  "metadata": {
    "pais": "Chile",
    "organismo": "MIDESO - Sistema Nacional de Inversiones (SNI)",
    "ultima_actualizacion": "2026-12-21",
    "nota": "Actualizar anualmente según oficio oficial de Precios Sociales del SNI e Instructivos GORE vigentes. Los factores de mano de obra y la estructura de costos son los de la planilla PCPS del MDSF 2026, los mismos que usa la app web (gen2.js)."
  },
  "impuestos": {
    "iva": 0.19
  },
  "tasa_social_descuento": {
    "2024": 0.06,
    "2025": 0.055,
    "2026": 0.055,
    "regla": "El proyecto debe usar obligatoriamente la TSD del año base de formulación."
  },
  "razones_precio_cuenta": {
    "fuente": "Planilla PCPS MDSF v.28-04-2026 (igual que app/gen2.js)",
    "factor_tipo_cambio": 1,
    "tasa_arancelaria": 0.0071,
    "mano_obra_calificada": 0.97,
    "mano_obra_semicalificada": 0.95,
    "mano_obra_no_calificada": 0.91,
    "estructura_costos": {
      "obras_civiles": {
        "materiales": 0.65,
        "nacional": 0.6,
        "transable": 0.7,
        "mezcla_mo": [
          0.25,
          0.25,
          0.5
        ]
      },
      "equipamiento": {
        "materiales": 0.85,
        "nacional": 0.8,
        "transable": 0.9,
        "mezcla_mo": [
          0.1,
          0.1,
          0.8
        ]
      },
      "equipos": {
        "materiales": 0.9,
        "nacional": 0.05,
        "transable": 0.95,
        "mezcla_mo": [
          0.1,
          0.1,
          0.8
        ]
      }
    },
    "mezcla_mo_orden": [
      "no_calificada",
      "semicalificada",
      "calificada"
    ]
  },
  "umbrales_utm": {
    "simplificado_max": 5000
  },
  "fril_2026": {
    "resolucion": "Resolución Exenta N° 694 (08-05-2026) - Gobierno Regional Metropolitano de Santiago",
    "normativa_rendicion": "Resolución N° 2 de 2026 CGR (SISREC), vigente desde el 1 de julio de 2026",
    "utm_base_fecha": "2026-01-01",
    "utm_base_valor_clp": 69751,
    "tope_utm": 5000,
    "tope_clp": 348755000,
    "marco_comunal_clp": 1000000000,
    "lineamiento_2026": "Vialidad y Movilidad Rural (Ley N° 21.692 / FATCON)",
    "plazo_postulacion": "2026-08-25",
    "plazo_admisibilidad": "2026-12-15",
    "plazo_ejecucion_meses": 12,
    "prohibiciones": [
      "Mantenciones en general",
      "Limpieza de sitios eriazos (salvo que sea parte integral del proyecto)",
      "Servicios a la comunidad del subtítulo 22",
      "Adquisición de activos no financieros (salvo que sea parte integral del proyecto)",
      "Proyectos con fines de lucro",
      "Fraccionamiento por tramos o etapas en mismo rol o contiguas en BNUP"
    ],
    "checklist_bip": [
      "Ficha IDI",
      "Ficha FRIL + diagnóstico + set fotográfico + flujo de caja",
      "Certificado de Bien Nacional de Uso Público (BNUP)",
      "Certificado de Informaciones Previas (CIP) vigente",
      "Planimetría completa del proyecto",
      "Especificaciones técnicas (EETT)",
      "Presupuesto desglosado por partidas (Obras Civiles, Asesorías, Equipos y Equipamientos)",
      "Factibilidad de servicios o boletas",
      "Acreditación de disponibilidad del terreno",
      "Archivo KMZ con código IDI",
      "Aprobaciones de otros servicios (si aplica)",
      "Certificado de Participación Ciudadana",
      "Certificado DOM de cumplimiento normativo / factibilidad técnica",
      "TTR de Asesoría a la ITO (si aplica)",
      "Certificado de No postulación a otros Fondos (SECPLA)",
      "Oficio CMN / Ingreso MOP / Preinforme Técnico SERVIU Formulario N° 6 (si aplica)"
    ]
  },
  "fndr_menor_5000_2026": {
    "resolucion": "Resolución Exenta N° 453 (31-03-2026) - Gobierno Regional Metropolitano de Santiago (Subtítulo 31 < 5.000 UTM)",
    "region_nombre": "El Gobierno de Santiago (Región Metropolitana)",
    "financia_diseno": false,
    "horizonte_evaluacion_anios": 10,
    "marco_normativo": "Ord. N° 2/2024 y Ord. N° 40/2024 (Hacienda/MDSF), Circular N° 05/2026 GORE RM",
    "utm_base_fecha": "2026-01-01",
    "utm_base_valor_clp": 69751,
    "tope_utm_exclusivo": 5000,
    "tope_clp_exclusivo": 348755000,
    "descriptor_ficha_idi": "Proyecto menor a 5.000 UTM",
    "indicador_evaluacion": "CAE a 10 años, TSD 5,5% (0.055)",
    "plazo_respuesta_observaciones_dias_corridos": 120,
    "procesos_validos": [
      "Ampliación",
      "Construcción",
      "Mejoramiento",
      "Normalización",
      "Reposición"
    ],
    "tipologias_permitidas": {
      "calzadas": [
        "Ciclovías",
        "Demarcación vial",
        "Luminarias viales",
        "Señaléticas",
        "Elementos de seguridad vial",
        "Semaforización",
        "Bandejones",
        "Otros"
      ],
      "veredas": [
        "Aceras",
        "Platabanda",
        "Luminarias peatonales",
        "Paraderos",
        "Otros"
      ],
      "deporte": [
        "Canchas",
        "Multicanchas",
        "Luminarias",
        "Polideportivos",
        "Espacios deportivos en plazas (>=50% presupuesto deportivo)",
        "Otros"
      ],
      "areas_verdes": [
        "Plazas",
        "Platabanda",
        "Bandejones",
        "Espacios públicos",
        "Otros (exige Guía SbN)"
      ]
    },
    "prohibiciones": [
      "No financia etapa de Diseño",
      "Proyectos de Empresas Públicas y Sociedades del Estado",
      "Fraccionamiento por tramos o etapas (< 5.000 UTM cada una)",
      "Subsidios a inversión privada en extensión de redes eléctricas o gas natural",
      "Proyectos que requieran EIA/DIA (evaluación ambiental)",
      "Proyectos que requieran aprobación del Consejo de Monumentos Nacionales (CMN)",
      "Proyectos que requieran SEIM (Ley N° 20.958)",
      "Proyectos que requieran gestiones previas de terreno (fusiones, alzamiento de gravámenes, Art. 55 LGUC)"
    ],
    "checklist_bip": [
      "Ficha IDI (descriptor: 'Proyecto menor a 5.000 UTM' + lineamiento ERD vinculante)",
      "Acuerdo del Concejo Municipal (Mantención y/o Operación)",
      "Estudio Preinversional (Diagnóstico, Problema, Área Estudio/Influencia, Población 10 años, Oferta-Demanda, Optimización Situación Base, Alternativas, CAE TSD 5,5%, Evaluación económica 10 años, Conclusiones)",
      "Certificados de situación legal del terreno / BNUP (si aplica)",
      "Presupuesto detallado (Obras Civiles, Asesorías, Equipos y Equipamientos)",
      "Especificaciones Técnicas (EETT) y Diseño terminado firmado",
      "Aprobaciones Técnicas Respectivas (SERVIU, MOP, UOCT, DOM, Pre-Informe Técnico SERVIU)",
      "Cronograma de Obras",
      "Certificado SECPLA de No postulación a otros fondos",
      "TDR AITO indicando remuneración profesional (si aplica)",
      "EETT + 2 cotizaciones + presupuesto equipos y equipamiento (si aplica)",
      "Archivo KMZ con ubicación de los tramos a intervenir (coordenadas en mts.)",
      "Certificado de Aprobación Guía SbN (Soluciones Basadas en la Naturaleza, si incluye áreas verdes/paisajismo)",
      "Factibilidades Técnicas de servicios (según corresponda)",
      "Planos de accesibilidad universal (si aplica)",
      "Oficio ingreso Vialidad MOP + compromiso alcalde no ejecución (si aplica) / Certificado vía no concesionada"
    ]
  },
  "vida_util_anios": {
    "obras_civiles": 30,
    "equipamiento": 15,
    "equipos": 10,
    "nota": "Igual que app/gen2.js (VIDA). Asesorías, consultorías y gastos administrativos no tienen valor residual."
  },
  "utm_referencia": {
    "2026": {
      "valor_clp": 69751,
      "fecha": "2026-01-01",
      "fuente": "UTM al 1 de enero del año presupuestario: Res. Ex. N° 694/2026 (FRIL: \"valorizado al 1 de enero del año presupuestario vigente\") y Res. Ex. N° 453/2026 (menor a 5.000 UTM, considerando 8°)"
    }
  }
}$PARAMS$::jsonb,
  'core/sni_master_params.json (Res. Ex. N° 694/2026 FRIL, Res. Ex. N° 453/2026 menor a 5.000 UTM, PCPS MDSF 2026)',
  date '2026-01-01'
) on conflict (clave) do update set json = excluded.json, fuente = excluded.fuente, vigente_desde = excluded.vigente_desde, upd = now();

-- 2. Informes generados por el motor (uno por versión). Cada usuario ve solo los suyos.
create table if not exists public.informes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  proyecto_id text,
  nombre      text,
  linea       text,
  estado      text not null default 'completo' check (estado in ('completo', 'con_observaciones')),
  qa          jsonb,
  matriz      jsonb,
  archivo_md   text,
  archivo_docx text,
  archivo_xlsx text,
  creado      timestamptz not null default now()
);
create index if not exists informes_user on public.informes (user_id, creado desc);
alter table public.informes enable row level security;
drop policy if exists "informes propios" on public.informes;
create policy "informes propios" on public.informes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.informes to authenticated;

-- 3. Archivos de los informes (.md, .docx, .xlsx) en Storage, privados, en una carpeta por usuario: <user_id>/<archivo>.
insert into storage.buckets (id, name, public) values ('informes', 'informes', false) on conflict (id) do nothing;
drop policy if exists "informes: leer propios" on storage.objects;
drop policy if exists "informes: subir propios" on storage.objects;
drop policy if exists "informes: cambiar propios" on storage.objects;
drop policy if exists "informes: borrar propios" on storage.objects;
create policy "informes: leer propios" on storage.objects for select to authenticated
  using (bucket_id = 'informes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "informes: subir propios" on storage.objects for insert to authenticated
  with check (bucket_id = 'informes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "informes: cambiar propios" on storage.objects for update to authenticated
  using (bucket_id = 'informes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "informes: borrar propios" on storage.objects for delete to authenticated
  using (bucket_id = 'informes' and (storage.foldername(name))[1] = auth.uid()::text);
