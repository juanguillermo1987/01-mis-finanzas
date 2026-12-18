export const meta = {
  name: 'converge-tasks',
  description: 'Fan-out: un planner por tarea revisa el tasks.md de un spec, un reducer junta y un writer unico escribe (args: ruta del spec)',
}

// ---------------------------------------------------------------------------
// converge-tasks: emula el skill planning-tasks con arquitectura fan-out.
//
// Uso:  /converge-tasks docs/specs/YYYY-MM-DD-<feature>
//   args puede ser el string de la ruta, o {"spec": "<ruta>", "maxRounds": 3}
//
// Flujo (router -> [desde cero] -> fan-out por tarea -> reducer -> writer -> cierre):
//   1. Scout lee el spec y devuelve el estado (aprobacion de design.md, tareas).
//   2. Compuerta: si design.md no esta aprobado, termina sin gastar mas agentes.
//   3. Sin tasks.md: UN planner crea el borrador entero y se vuelve a leer el estado.
//   4. Ronda: un planner por tarea pendiente/bloqueada, SOLO PROPONE (no edita).
//   5. Reducer en JS: junta, detecta nulos, dedupe y contradicciones estructurales.
//   6. Writer unico aplica todo en tasks.md (unico editor, sin choques).
//   7. Cierre: revisa el plan entero (cobertura, ciclos, fases, decisiones [!]).
//   8. Otra ronda solo sobre tareas que cambiaron o nacieron; max `maxRounds`.
//   9. Auditoria: git status/diff para comprobar que solo cambio tasks.md.
//
// Reglas del runtime: sin Date/Math.random, sin FS (todo I/O lo hacen agentes),
// sin input de Juan a mitad de la corrida (lo que necesite su decision va al
// reporte final). Datos de ejemplo: siempre inventados.
// ---------------------------------------------------------------------------

const raw = typeof args === 'string' ? args.trim() : args
const opts = raw && typeof raw === 'object'
  ? raw
  : (typeof raw === 'string' && raw.startsWith('{') ? JSON.parse(raw) : { spec: raw })
const SPEC = (opts.spec || opts.specPath || '').replace(/[\\/]+$/, '')
const MAX_ROUNDS = Math.min(Math.max(Number(opts.maxRounds) || 3, 1), 3)

if (!SPEC) {
  return { ok: false, mensaje: 'Falta la ruta del spec. Ejemplo: /converge-tasks docs/specs/2026-12-17-autenticacion-supabase' }
}

// ---- Schemas ---------------------------------------------------------------

const STATE_SCHEMA = {
  type: 'object',
  required: ['specExists', 'hasRequirements', 'hasDesign', 'designApproved', 'hasTasks', 'tasks'],
  properties: {
    specExists: { type: 'boolean' },
    hasRequirements: { type: 'boolean' },
    hasDesign: { type: 'boolean' },
    designApproved: { type: 'boolean', description: 'true solo si el campo Estado de design.md dice Aprobado' },
    designEstado: { type: 'string' },
    hasTasks: { type: 'boolean', description: 'true si tasks.md existe y tiene al menos una tarea' },
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'state', 'title'],
        properties: {
          id: { type: 'string', description: 'p. ej. T4' },
          state: { type: 'string', enum: ['pendiente', 'en_curso', 'hecha', 'bloqueada'] },
          title: { type: 'string' },
        },
      },
    },
  },
}

const REVIEW_SCHEMA = {
  type: 'object',
  required: ['id', 'verdict', 'changed', 'reasons'],
  properties: {
    id: { type: 'string' },
    verdict: { type: 'string', enum: ['lista', 'lista_con_cambios', 'bloqueada', 'necesita_juan'] },
    changed: { type: 'boolean', description: 'true solo si el contenido de la tarea cambia; retoques de redaccion o formato = false' },
    reasons: { type: 'string', description: 'por que este veredicto, evaluando tamano, requisito citado, "Hecha cuando" observable y "No incluye"' },
    revisedBlock: { type: 'string', description: 'bloque markdown completo de la tarea revisada (formato de la plantilla). Vacio si changed=false' },
    structural: {
      type: 'array',
      description: 'propuestas que cambian la estructura del plan',
      items: {
        type: 'object',
        required: ['kind', 'taskIds', 'why'],
        properties: {
          kind: { type: 'string', enum: ['partir', 'fusionar', 'crear', 'descartar', 'reordenar'] },
          taskIds: { type: 'array', items: { type: 'string' } },
          why: { type: 'string' },
          detail: { type: 'string', description: 'que tareas resultan, con su bloque borrador si aplica' },
        },
      },
    },
    findings: { type: 'array', items: { type: 'string' }, description: 'hallazgos sobre otras tareas o huecos de requirements/design' },
    questionsForJuan: { type: 'array', items: { type: 'string' } },
    registryNote: { type: 'string', description: 'texto para una entrada "Cambio de tareas" si changed=true, si no vacio' },
  },
}

const WRITE_SCHEMA = {
  type: 'object',
  required: ['changedIds', 'newIds', 'applied', 'skipped'],
  properties: {
    changedIds: { type: 'array', items: { type: 'string' } },
    newIds: { type: 'array', items: { type: 'string' } },
    removedIds: { type: 'array', items: { type: 'string' } },
    applied: { type: 'array', items: { type: 'string' } },
    skipped: { type: 'array', items: { type: 'string' }, description: 'lo que no aplico y por que' },
  },
}

const CLOSE_SCHEMA = {
  type: 'object',
  required: ['ok', 'issues', 'summary'],
  properties: {
    ok: { type: 'boolean', description: 'true solo si cobertura completa (incluidos NF), sin ciclos, fases en orden, [!] documentadas y Resumen exacto' },
    summary: { type: 'string' },
    taskCount: { type: 'number' },
    blockedCount: { type: 'number' },
    issues: {
      type: 'array',
      items: {
        type: 'object',
        required: ['kind', 'description', 'needsJuan'],
        properties: {
          kind: { type: 'string', enum: ['cobertura', 'ciclo', 'fase', 'decision_pendiente', 'resumen', 'spec_hueco', 'otro'] },
          taskIds: { type: 'array', items: { type: 'string' } },
          description: { type: 'string' },
          needsJuan: { type: 'boolean', description: 'true si es hueco/contradiccion de requirements.md o design.md, o decision de Juan' },
        },
      },
    },
  },
}

const HASH_SCHEMA = {
  type: 'object',
  required: ['sha'],
  properties: { sha: { type: 'string', description: 'sha256 hex de tasks.md' } },
}

const AUDIT_SCHEMA = {
  type: 'object',
  required: ['changedFiles', 'onlyTasksMd'],
  properties: {
    changedFiles: { type: 'array', items: { type: 'string' } },
    onlyTasksMd: { type: 'boolean' },
    estadoAprobado: { type: 'boolean', description: 'true si tasks.md dice Estado: Aprobado (no deberia, salvo que ya lo estuviera antes)' },
  },
}

// ---- Prompts ---------------------------------------------------------------

const COMMON = `Spec: ${SPEC}/
Responde en espanol. Datos de ejemplo siempre inventados, nunca datos financieros reales de Juan.
Sigue el formato de .claude/skills/specify/assets/tasks-template.md.
Nunca edites requirements.md ni design.md. Nunca marques tasks.md como Aprobado.`

const scoutPrompt = `${COMMON}
Eres el router. SOLO LEE, no edites nada. Lee ${SPEC}/design.md (campo Estado) y, si existe, ${SPEC}/tasks.md.
Devuelve el estado del spec. Cuenta como tarea cada linea "- [ ] **T...", "- [~] **T...", "- [x] **T...", "- [!] **T...".
Mapeo de estados: [ ] pendiente, [~] en_curso, [x] hecha, [!] bloqueada.
designApproved es true solo si el campo Estado de design.md dice Aprobado.`

const createPrompt = `${COMMON}
Modo: crear tasks.md desde cero. Eres el UNICO editor en este momento.
Primero verifica que design.md este Aprobado; si no, no crees nada y dilo.
Lee requirements.md y design.md completos, CLAUDE.md y el estado real del proyecto (Glob/Grep, git log/status solo lectura).
Crea ${SPEC}/tasks.md desde la plantilla con Estado Borrador: tareas por fase, decisiones pendientes que bloquean tareas ([!]), Cobertura de TODOS los requisitos (incluidos NF) y Registro de construccion vacio.
Reglas: una tarea = un resultado verificable que quepa en una sesion; toca una sola capa; cubre 1 a 5 criterios EARS; titulo verbo + resultado; "Hecha cuando" con una prueba observable por criterio; nada del "No incluye".
Itera tu propia lista hasta cumplirlo (max 3 pasadas). Responde corto; no pegues el archivo.`

function reviewPrompt(id, round) {
  return `${COMMON}
Modo de ronda: PROPONER (ronda ${round}). Hay otros planners revisando otras tareas a la vez.
Tarea en foco: ${id}
REGLA ESTRICTA: NO edites NINGUN archivo (ni tasks.md ni otro). No uses Edit ni Write. Solo lee y devuelve tu propuesta por el schema; un writer unico aplicara todo despues.
Lee requirements.md, design.md, tasks.md (incluido el Registro de construccion: puede haber decisiones de Juan que resuelvan tus dudas), CLAUDE.md y el estado real del proyecto (solo lectura).
Evalua ${id} con estos criterios:
- Tamano: un resultado verificable en una sesion; una sola capa; 1 a 5 criterios EARS; si el titulo lleva "y", probablemente son dos.
- Objetivo del spec: cita al menos un requisito; "Hecha cuando" con una prueba observable por criterio EARS (datos inventados, sin "rapido"/"adecuado"); coincide con el componente de design.md; no agrega nada del "No incluye" ni nada que ningun requisito pida; titulo verbo + resultado; consistente con el estado real del proyecto.
- Lista completa: dependencias sin ciclos; si depende de una decision pendiente queda [!] y figura en "Decisiones pendientes que bloquean tareas".
- Si la tarea sobra (duplicada, ya hecha, sin requisito), proponlo como "descartar" con motivo.
Si cambias el contenido, devuelve en revisedBlock el bloque markdown COMPLETO de ${id} en el formato de la plantilla y pon changed=true. Retoques de redaccion o formato NO son cambio (changed=false).
Mantén los numeros estables: no renumeres. Si propones partir, la original conserva su numero con la primera parte; describe las partes en "detail" sin asignar numeros nuevos (el writer los asigna).
Hallazgos sobre otras tareas o huecos de requirements/design van en findings; preguntas para Juan en questionsForJuan.`
}

function writerPrompt(reviews, structural, round) {
  return `${COMMON}
Modo: ESCRIBIR (ronda ${round}). Eres el UNICO editor de ${SPEC}/tasks.md ahora. Edita solo ese archivo.
Aplica, en este orden: (1) los bloques revisados de cada tarea, (2) las propuestas estructurales una por una, (3) actualiza Resumen, dependencias y Cobertura, (4) agrega al Registro de construccion (arriba, solo anadir) una entrada "Cambio de tareas" por cada cambio de plan (tarea nueva, partida, descartada, reordenada) con la fecha de hoy (usa el comando date) y el porque. Los retoques de redaccion no llevan entrada.
Reglas: no cambies tareas [x] ni [~]; no renumeres; al partir, la original conserva su numero y la nueva toma el siguiente numero libre; no cambies el Estado del documento a Aprobado; no edites requirements.md ni design.md.
Si una revision choca con el estado actual del archivo (otra tarea ya cambio, el bloque no existe), no lo fuerces: ponlo en "skipped" con el motivo.

REVISIONES POR TAREA (JSON):
${JSON.stringify(reviews)}

PROPUESTAS ESTRUCTURALES SIN CONFLICTO (JSON, aplicar en orden):
${JSON.stringify(structural)}`
}

const closePrompt = `${COMMON}
Modo: CIERRE DEL PLAN COMPLETO. SOLO LEE; no edites nada.
Revisa ${SPEC}/tasks.md entero contra requirements.md y design.md:
- Cobertura al dia: todo requisito (incluidos los NF) esta en alguna tarea y la tabla lo refleja.
- Sin ciclos de dependencias; fases en orden logico (reglas antes de pantallas).
- Decisiones pendientes de design.md reflejadas en tareas [!] y en "Decisiones pendientes que bloquean tareas".
- Resumen exacto (numero de tareas y orden).
Huecos o contradicciones de requirements.md o design.md: reportalos con needsJuan=true; no se arreglan aqui.
ok=true solo si todo lo anterior pasa.`

const hashPrompt = `Solo lectura. Ejecuta con Bash: sha256sum "${SPEC}/tasks.md" (o certutil -hashfile "${SPEC}/tasks.md" SHA256 si no existe sha256sum). Devuelve solo el hash hexadecimal. No modifiques nada.`

const auditPrompt = `Solo lectura. Ejecuta con Bash: git status --porcelain -- "${SPEC}" y git diff --stat -- "${SPEC}".
Lista los archivos que cambiaron dentro de ${SPEC}/ (si el spec es nuevo y esta sin trackear, lista los archivos que aparecen).
onlyTasksMd es true si requirements.md y design.md NO muestran cambios respecto a git (si estan sin trackear, compara que su fecha de modificacion no sea posterior al inicio de esta corrida; si no puedes decidirlo, pon false y explica en changedFiles).
estadoAprobado: lee la linea "Estado" de tasks.md.`

// ---- Helpers (JS puro, cero tokens) ---------------------------------------

const uniq = xs => [...new Set(xs)]
const pendingIds = tasks => tasks.filter(t => t.state === 'pendiente' || t.state === 'bloqueada').map(t => t.id)

function reduceReviews(results, targets) {
  const valid = results.filter(Boolean)
  const seen = new Set(valid.map(r => r.id))
  // nulo = sin verificar, NUNCA "lista"
  const unverified = targets.filter(id => !seen.has(id))
  if (unverified.length) log(`Sin verificar (agente fallo): ${unverified.join(', ')}`)

  // dedupe propuestas estructurales por (kind + ids ordenados), contra TODO lo visto
  const seenKeys = new Set()
  const proposals = []
  for (const r of valid) {
    for (const s of r.structural || []) {
      const key = `${s.kind}:${[...s.taskIds].sort().join(',')}`
      if (seenKeys.has(key)) continue
      seenKeys.add(key)
      proposals.push({ ...s, from: r.id })
    }
  }

  // contradicciones: dos propuestas distintas que tocan la misma tarea
  const byTask = {}
  for (const p of proposals) for (const t of p.taskIds) (byTask[t] = byTask[t] || []).push(p)
  const conflictIdx = new Set()
  const conflicts = []
  for (const [t, ps] of Object.entries(byTask)) {
    if (ps.length > 1 && uniq(ps.map(p => p.kind)).length > 1) {
      ps.forEach(p => conflictIdx.add(proposals.indexOf(p)))
      conflicts.push(`Propuestas que se contradicen sobre ${t}: ${ps.map(p => `${p.kind} (de ${p.from})`).join(' vs ')}`)
    }
  }
  const structural = proposals.filter((_, i) => !conflictIdx.has(i))

  const changedReviews = valid.filter(r => r.changed && r.revisedBlock)
  const noChange = valid.filter(r => !r.changed && !(r.structural || []).length)
  const juan = [
    ...valid.flatMap(r => (r.questionsForJuan || []).map(q => `${r.id}: ${q}`)),
    ...valid.filter(r => r.verdict === 'necesita_juan').map(r => `${r.id} necesita decision de Juan: ${r.reasons}`),
    ...conflicts,
  ]
  return { valid, unverified, structural, conflicts, changedReviews, noChange, juan,
           findings: valid.flatMap(r => (r.findings || []).map(f => `${r.id}: ${f}`)) }
}

// ---- 1. Router -------------------------------------------------------------

phase('Router')
let state = await agent(scoutPrompt, {
  label: 'scout', phase: 'Router', schema: STATE_SCHEMA, model: 'haiku', effort: 'low', agentType: 'Explore',
})
if (!state) return { ok: false, mensaje: 'El scout fallo; no se pudo leer el spec. Reintenta.' }
if (!state.specExists || !state.hasRequirements || !state.hasDesign) {
  return { ok: false, mensaje: `Spec incompleto en ${SPEC}: faltan requirements.md o design.md. El camino es /specify, no este workflow.` }
}
if (!state.designApproved) {
  return { ok: false, mensaje: `design.md no esta aprobado (Estado: ${state.designEstado || 'desconocido'}). Planear sobre un diseno sin aprobar obliga a rehacer tareas. Apruebalo y vuelve a correr.` }
}

// ---- 2. Desde cero ---------------------------------------------------------

let modo = state.hasTasks ? 'iterativo' : 'desde cero + iterativo'
if (!state.hasTasks) {
  phase('Desde cero')
  const created = await agent(createPrompt, { label: 'writer:crear', phase: 'Desde cero', agentType: 'tasks-writer', model: 'sonnet', effort: 'medium' })
  if (!created) return { ok: false, mensaje: 'El planner no pudo crear tasks.md. Reintenta.' }
  state = await agent(scoutPrompt, { label: 'scout:post-crear', phase: 'Router', schema: STATE_SCHEMA, model: 'haiku', effort: 'low', agentType: 'Explore' })
  if (!state || !state.hasTasks) return { ok: false, mensaje: 'tasks.md no quedo con tareas tras la creacion. Revisa a mano.' }
}

// ---- 3. Rondas fan-out -> reducer -> writer -> cierre ---------------------

const juanAll = []
const findingsAll = []
const rondas = []
let targets = pendingIds(state.tasks)
let lastClose = null
let converged = false
let violacion = false

for (let round = 1; round <= MAX_ROUNDS; round++) {
  if (!targets.length) { log('Sin tareas pendientes/bloqueadas por revisar.'); }

  const ph = `Ronda ${round}`
  log(`${ph}: ${targets.length} tareas -> ${targets.join(', ')}`)

  // snapshot de tasks.md antes del fan-out: los planners NO deben escribir
  const before = await agent(hashPrompt, { label: `hash antes r${round}`, phase: ph, schema: HASH_SCHEMA, model: 'haiku', effort: 'low', agentType: 'Explore' })

  // fan-out: un planner por tarea (pipeline, sin barrera innecesaria; el reducer si necesita todos)
  const results = await pipeline(targets, id =>
    agent(reviewPrompt(id, round), {
      label: id, phase: ph, schema: REVIEW_SCHEMA, agentType: 'planner-propone', model: 'sonnet', effort: 'medium',
    }),
  )

  // guard: si tasks.md cambio durante el fan-out, algun planner escribio (viola el contrato)
  const after = await agent(hashPrompt, { label: `hash despues r${round}`, phase: ph, schema: HASH_SCHEMA, model: 'haiku', effort: 'low', agentType: 'Explore' })
  if (before && after && before.sha.toLowerCase() !== after.sha.toLowerCase()) {
    log(`VIOLACION: tasks.md cambio durante el fan-out de la ronda ${round}; un planner escribio. Se detiene sin aplicar mas cambios.`)
    juanAll.push(`Ronda ${round}: tasks.md cambio durante el fan-out (un planner escribio pese a ser solo-lectura). Revisa git diff antes de seguir.`)
    violacion = true
    break
  }
  if (!before || !after) log(`No se pudo verificar el hash de tasks.md en la ronda ${round}.`)

  // reducer
  const red = reduceReviews(results, targets)
  juanAll.push(...red.juan)
  findingsAll.push(...red.findings)
  const hayCambios = red.changedReviews.length > 0 || red.structural.length > 0

  let wr = null
  if (hayCambios) {
    wr = await agent(writerPrompt(red.changedReviews, red.structural, round), {
      label: `writer r${round}`, phase: ph, schema: WRITE_SCHEMA, agentType: 'tasks-writer', model: 'sonnet', effort: 'medium',
    })
    if (!wr) {
      log('El writer fallo: los cambios de esta ronda NO se aplicaron.')
      juanAll.push(`Ronda ${round}: el writer fallo, cambios sin aplicar.`)
    }
  }

  // cierre del plan completo (siempre, tras cada ronda)
  const close = await agent(closePrompt, {
    label: `cierre r${round}`, phase: ph, schema: CLOSE_SCHEMA, agentType: 'planner-propone', model: 'sonnet', effort: 'medium',
  })
  lastClose = close
  if (close) {
    for (const i of close.issues.filter(i => i.needsJuan)) juanAll.push(`[${i.kind}] ${i.description}`)
  }

  const fixable = close ? close.issues.filter(i => !i.needsJuan) : []
  rondas.push({
    ronda: round, revisadas: targets.length, sinVerificar: red.unverified,
    cambiadas: wr ? wr.changedIds : [], nuevas: wr ? wr.newIds : [], cierreOk: !!(close && close.ok),
    sinAplicar: wr ? wr.skipped : [],
  })

  // fin: ninguna tarea cambio/nacio, nada sin verificar, y el cierre pasa
  if (!hayCambios && !red.unverified.length && close && close.ok) { converged = true; break }
  if (!hayCambios && !red.unverified.length && close && !fixable.length) { converged = true; break } // solo quedan temas de Juan

  // siguiente ronda: solo lo que cambio, nacio, quedo sin verificar o lo senalo el cierre
  const refreshed = await agent(scoutPrompt, { label: `scout r${round}`, phase: ph, schema: STATE_SCHEMA, model: 'haiku', effort: 'low', agentType: 'Explore' })
  if (!refreshed) { log('No se pudo releer el estado; se detiene.'); break }
  state = refreshed
  const pend = new Set(pendingIds(state.tasks))
  const next = uniq([
    ...(wr ? [...wr.changedIds, ...wr.newIds] : []),
    ...red.unverified,
    ...fixable.flatMap(i => i.taskIds || []),
  ]).filter(id => pend.has(id))
  targets = next
  if (!targets.length) { converged = !!(close && close.ok); break }
}

// ---- 4. Auditoria ----------------------------------------------------------

phase('Auditoria')
const audit = await agent(auditPrompt, {
  label: 'git audit', phase: 'Auditoria', schema: AUDIT_SCHEMA, model: 'haiku', effort: 'low', agentType: 'Explore',
})
if (!audit) log('La auditoria git fallo: revisa a mano con git status.')
else if (!audit.onlyTasksMd) log(`ATENCION: archivos cambiados ademas de tasks.md -> ${audit.changedFiles.join(', ')}`)

// ---- 5. Reporte (el script no escribe; el reporte es el resultado) --------

const noCerro = !converged
return {
  spec: SPEC,
  modo,
  rondas,
  convergio: converged,
  violacionSoloLectura: violacion,
  aviso: noCerro
    ? `Se llego al maximo de ${MAX_ROUNDS} rondas sin converger: normalmente indica una decision que le toca a Juan, no mas trabajo.`
    : undefined,
  tareas: lastClose ? { total: lastClose.taskCount, bloqueadas: lastClose.blockedCount, resumen: lastClose.summary } : null,
  decisionesParaJuan: uniq(juanAll),
  hallazgos: uniq(findingsAll),
  auditoria: audit || 'fallo',
  siguientePaso: `tasks.md queda en Borrador: Juan debe aprobar el plan en ${SPEC}/tasks.md antes de construir.`,
}
