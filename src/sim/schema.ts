import { z } from 'zod'

/** Şərt dili: "predikat:arqument:arqument" və ya all/any/not. Predikatlar: conditions.ts */
export type Cond = string | { all: Cond[] } | { any: Cond[] } | { not: Cond }
export const zCond: z.ZodType<Cond> = z.lazy(() =>
  z.union([
    z.string().regex(/^[a-zA-Z]+(:.+)?$/),
    z.strictObject({ all: z.array(zCond) }),
    z.strictObject({ any: z.array(zCond) }),
    z.strictObject({ not: zCond }),
  ]),
)

export const METERS = ['business', 'data', 'trust'] as const
export type Meter = (typeof METERS)[number]
const zMeters = z.strictObject({ business: z.number().optional(), data: z.number().optional(), trust: z.number().optional() })

export const SKILLS = ['log', 'mail', 'account', 'network', 'endpoint', 'decision'] as const
export type Skill = (typeof SKILLS)[number]

export const PHASES = ['detect', 'analyze', 'contain', 'eradicate', 'recover', 'lessons'] as const
export type Phase = (typeof PHASES)[number]

/** Rollar: hər seed-də kimin və nəyin seçiləcəyi. Şablonda {rol}, {rol.name}, {rol.email}, {rol.host}, {rol.ip}, {rol.first} */
const zCast = z.discriminatedUnion('pick', [
  z.strictObject({ pick: z.literal('user'), dept: z.array(z.string()).optional() }),
  z.strictObject({ pick: z.literal('carryUser'), from: z.array(z.string()), dept: z.array(z.string()).optional() }),
  z.strictObject({ pick: z.literal('door'), order: z.array(z.string()), else: z.string() }),
  z.strictObject({ pick: z.literal('ip') }),
  z.strictObject({ pick: z.literal('from'), list: z.array(z.string()).min(1) }),
  z.strictObject({ pick: z.literal('num'), min: z.number(), max: z.number() }),
  z.strictObject({ pick: z.literal('hash') }),
  z.strictObject({ pick: z.literal('map'), of: z.string(), map: z.record(z.string(), z.string()), else: z.string() }),
])
export type CastSpec = z.infer<typeof zCast>

/** Dəqiqə. Mənfi: növbədən əvvəl. "30+{lag}" kimi cəm də olar. */
const zAt = z.union([z.number(), z.string()])

const base = {
  id: z.string().optional(),
  at: zAt,
  jitter: z.number().optional(),
  repeat: z.strictObject({ every: z.number().positive(), count: z.number().int().positive(), jitter: z.number().optional() }).optional(),
  /** Bu şərt ödənməsə, addım ümumiyyətlə baş vermir. */
  when: zCond.optional(),
  hostile: z.boolean().optional(),
  /** Yekun hesabatda hücumçunun vaxt xəttində görünən cümlə. */
  truth: z.string().optional(),
  /** Addım bunlara söykənir: sessiya bağlıdırsa, cihaz ayrılıbsa və s. alınmır. */
  via: z.strictObject({ session: z.string().optional(), device: z.string().optional(), proc: z.string().optional(), user: z.string().optional(), mail: z.string().optional() }).optional(),
  meters: zMeters.optional(),
  sets: z.string().optional(),
}

export const LOG_SOURCES = ['auth', 'proxy', 'mail', 'edr', 'firewall', 'door', 'server', 'backup', 'web'] as const
export type LogSource = (typeof LOG_SOURCES)[number]

const zMail = z.strictObject({
  ...base,
  type: z.literal('mail'),
  mail: z.string(),
  from: z.string(),
  fromName: z.string(),
  replyTo: z.string().optional(),
  ip: z.string(),
  to: z.array(z.string()).min(1),
  subject: z.string(),
  body: z.string(),
  spf: z.enum(['pass', 'fail', 'none']),
  dkim: z.enum(['pass', 'fail', 'none']),
  dmarc: z.enum(['pass', 'fail', 'none']),
  links: z.array(z.strictObject({ text: z.string(), url: z.string() })).default([]),
  attachments: z.array(z.strictObject({ name: z.string(), hash: z.string() })).default([]),
})

export const zEvent = z.discriminatedUnion('type', [
  z.strictObject({
    ...base, type: z.literal('login'), user: z.string(), service: z.string(),
    ip: z.string().optional(), device: z.string().optional(), target: z.string().optional(),
    ok: z.boolean().default(true), reason: z.string().default('bad_password'),
    /** Oğurlanmış parol: sıfırlanma və MFA bunu dayandırır. */
    stolen: z.boolean().default(false),
    session: z.string().optional(), agent: z.string().optional(), geo: z.string().optional(),
  }),
  zMail,
  z.strictObject({
    ...base, type: z.literal('web'), user: z.string(), domain: z.string(), ip: z.string(),
    path: z.string().default('/'), method: z.enum(['GET', 'POST']).default('GET'), mb: z.number().default(0.1),
    /** Müdaxilə olunmayan brauzer: cihaz ofis cihazı deyil (sessiya ilə bulud xidməti) */
    fromIp: z.string().optional(),
  }),
  z.strictObject({
    ...base, type: z.literal('proc'), device: z.string(), proc: z.string(), name: z.string(), parent: z.string().optional(),
    cmd: z.string(), user: z.string(), hash: z.string(), signed: z.boolean().default(true), path: z.string().optional(),
  }),
  z.strictObject({ ...base, type: z.literal('file'), device: z.string(), path: z.string(), action: z.enum(['create', 'modify', 'delete', 'read']), hash: z.string().optional(), user: z.string().optional() }),
  z.strictObject({
    ...base, type: z.literal('net'), device: z.string(), dst: z.string(), domain: z.string().optional(), port: z.number(),
    mb: z.number().default(0.01), proc: z.string().optional(), user: z.string().optional(), what: z.string().optional(),
  }),
  z.strictObject({ ...base, type: z.literal('usb'), device: z.string(), label: z.string(), serial: z.string(), user: z.string() }),
  z.strictObject({ ...base, type: z.literal('card'), user: z.string(), door: z.string(), ok: z.boolean().default(true) }),
  z.strictObject({
    ...base, type: z.literal('log'), source: z.enum(LOG_SOURCES), event: z.string(), msg: z.string(),
    user: z.string().optional(), host: z.string().optional(), ip: z.string().optional(), domain: z.string().optional(),
  }),
  z.strictObject({ ...base, type: z.literal('ticket'), ticket: z.string(), title: z.string(), body: z.string(), prio: z.enum(['P1', 'P2', 'P3', 'P4']), real: z.boolean() }),
  z.strictObject({ ...base, type: z.literal('call'), who: z.string(), text: z.string() }),
  z.strictObject({ ...base, type: z.literal('infect'), device: z.string() }),
  z.strictObject({ ...base, type: z.literal('encrypt'), device: z.string() }),
  z.strictObject({ ...base, type: z.literal('wipeBackups'), server: z.string() }),
  z.strictObject({ ...base, type: z.literal('step') }),
  /** Bir mənbədən çox hesaba az cəhd */
  z.strictObject({ ...base, type: z.literal('spray'), ip: z.string(), service: z.string(), target: z.string().optional(), count: z.number().int(), minutes: z.number(), skip: z.array(z.string()).default([]), agent: z.string().optional(), geo: z.string().optional() }),
  z.strictObject({
    ...base, type: z.literal('traffic'), flow: z.string(), label: z.string(), ips: z.string(), ipCount: z.number(), sample: z.array(z.string()).min(1),
    agent: z.string(), path: z.string(), rps: z.number(), minutes: z.number(),
  }),
])
export type EventSpec = z.infer<typeof zEvent>

const zNode = z.strictObject({
  id: z.string(), q: z.string(), a: z.string(),
  /** Yanına gələndə verilən cavab (telefondakından fərqli ola bilər) */
  aPerson: z.string().optional(),
  when: zCond.optional(),
  ev: z.string().optional(),
  /** ev yalnız üz-üzə söhbətdə üzə çıxır */
  evPerson: z.boolean().optional(),
  sets: z.string().optional(),
  meters: zMeters.optional(),
})
export const zDialog = z.strictObject({ who: z.string(), open: z.string(), nodes: z.array(zNode).min(1) })
export type DialogSpec = z.infer<typeof zDialog>

export const zScenario = z.strictObject({
  id: z.string(),
  order: z.number().int(),
  day: z.number().int(),
  title: z.string(),
  level: z.string(),
  brief: z.string(),
  startHour: z.number(),
  minutes: z.number(),
  playbook: z.string().nullable(),
  tutorial: z.boolean().default(false),
  attack: z.array(z.string()).default([]),
  cast: z.record(z.string(), zCast),
  noise: z.strictObject({ web: z.number(), night: z.boolean().default(false) }),
  events: z.array(zEvent),
  reputation: z.array(z.strictObject({ key: z.string(), kind: z.enum(['domain', 'ip', 'hash']), verdict: z.enum(['clean', 'unknown', 'suspicious', 'malicious']), age: z.string().optional(), note: z.string(), ev: z.string().optional() })).default([]),
  dialogs: z.array(zDialog).default([]),
  /** Fiziki baxışda masada/ekranda görünən şeylər */
  looks: z.array(z.strictObject({ device: z.string(), text: z.string(), ev: z.string().optional(), when: zCond.optional() })).default([]),
  backups: z.array(z.strictObject({ id: z.string(), server: z.string(), daysAgo: z.number(), tainted: z.boolean(), lossData: z.number().default(0) })).default([]),
  evidence: z.array(z.strictObject({
    ev: z.string(), label: z.string(), where: z.string(), skill: z.enum(SKILLS), key: z.boolean().default(true), when: zCond.optional(),
  })),
  tasks: z.array(z.strictObject({ text: z.string(), how: z.string(), done: zCond })).default([]),
  goals: z.array(z.strictObject({ id: z.string(), label: z.string(), why: z.string(), when: zCond, must: z.boolean(), phase: z.enum(PHASES), skill: z.enum(SKILLS), skipIf: zCond.optional() })),
  lose: z.array(z.strictObject({ when: zCond, text: z.string() })),
  /** Doğrudursa, bərpa olunan server yenidən şifrələnir */
  foothold: zCond.optional(),
  carry: z.array(z.strictObject({ flag: z.string(), when: zCond, user: z.string().optional(), device: z.string().optional() })).default([]),
  hints: z.array(z.strictObject({ until: zCond, ask: z.string(), tool: z.string(), place: z.string() })),
  report: z.strictObject({
    story: z.array(z.strictObject({ text: z.string(), when: zCond.optional() })),
    why: z.string(), real: z.string(), sample: z.string(),
  }),
})
export type ScenarioInput = z.input<typeof zScenario>
export type Scenario = z.infer<typeof zScenario>
