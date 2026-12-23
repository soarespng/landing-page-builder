import {requireCommercialCoverage} from './commercial-plan.ts'
import {createHash} from 'node:crypto'
import {existsSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync} from 'node:fs'
import {basename, dirname, isAbsolute, join, relative, resolve} from 'node:path'
import {files, read, siteHash} from './factory.ts'
import {requireArtApproval, validateArtDirection} from './art-direction.ts'
import {LEGAL_FILE, validateLegalReview} from './legal-factory.ts'
import {requireDemoContentApproval} from './demo-content.ts'
import {validateReferenceCritique, validateReferenceUsage} from './visual-references.ts'

type EvidenceStatus = 'passed' | 'failed' | 'pending' | 'not-applicable'
type Evidence = {status: EvidenceStatus; reason: string; artifact?: string; recordedHash?: string}
export const RUN_EVIDENCE_VERSION = 1
const evidence = (status: EvidenceStatus, reason: string, artifact?: string, recordedHash?: string): Evidence =>
  ({status, reason, artifact, recordedHash})
const pending = (reason = 'Not executed or no evidence recorded.') => evidence('pending', reason)
const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')

function verify(check: () => void, artifact?: string, hash?: string): Evidence {
  try {
    check()
    return evidence('passed', 'Evidence verified for the current version.', artifact, hash)
  } catch {
    return evidence('failed', 'Evidence failed validation or its artifact is unavailable.', artifact, hash)
  }
}

function scoped(record: any, hash: string | null, result: EvidenceStatus, artifact?: string): Evidence {
  if (!record) return pending()
  if (!hash || record.hash !== hash) return evidence('pending', 'Previous evidence does not match the current version.', artifact, record.hash)
  return evidence(result, result === 'passed' ? 'Recorded for the current version.' : 'Review or execution requires action.', artifact, hash)
}

function approval(record: any, hash: string | null, check: () => void): Evidence {
  const result = scoped(record, hash, record?.decision && record.decision !== 'approve' ? 'failed' : 'passed', record?.path)
  return result.status === 'passed' ? verify(check, record.path, hash!) : result
}

function findBatchJobs(root: string, directory: string) {
  const batches = join(root, 'clients', '_factory-batches')
  if (!existsSync(batches)) return []
  return readdirSync(batches, {withFileTypes:true}).filter(entry => entry.isDirectory()).flatMap(entry => {
    const path = join(batches, entry.name, 'batch.json')
    if (!existsSync(path)) return []
    const batch = read(path)
    return (batch.jobs ?? []).filter((job: any) => typeof job.directory === 'string' && resolve(job.directory) === resolve(directory))
      .map((job: any) => ({job, artifact: relative(root, path)}))
  })
}

function draftArchive(directory: string, path: string) {
  const actual = realpathSync(resolve(directory, path))
  const local = relative(realpathSync(directory), actual)
  if (local.startsWith('..') || isAbsolute(local) || !/\.zip$/i.test(local) || !statSync(actual).isFile())
    throw Error('Draft ZIP must be an existing file inside the run.')
  const bytes = readFileSync(actual)
  if (bytes.length < 4 || bytes.readUInt32LE(0) !== 0x04034b50) throw Error('Draft archive does not start with a ZIP file header.')
  return {path: local.replaceAll('\\','/'), sha256: digest(bytes)}
}

/** Private receipt only. Does not create or approve an archive, or assert source/archive parity. */
export function recordDraftExport(directory: string, path: string) {
  read(join(directory, 'factory.json'))
  if (!existsSync(join(directory, 'site/src/App.tsx'))) throw Error('Draft export requires an authored App.')
  const hash = siteHash(directory)
  const archive = draftArchive(directory, path)
  if (siteHash(directory) !== hash) throw Error('Run changed while recording draft export.')
  const receipt = {version:1, mode:'local-draft', hash, archive, recordedAt:new Date().toISOString()}
  const receiptFile = join(directory, 'draft-export-' + hash + '-' + digest(JSON.stringify(archive)) + '.json')
  try { writeFileSync(receiptFile, JSON.stringify(receipt,null,2)+'\n', {flag:'wx'}) }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    const existing = read(receiptFile)
    if (existing.hash !== hash || existing.mode !== receipt.mode ||
        existing.archive?.sha256 !== archive.sha256 || existing.archive?.path !== archive.path) throw error
    return existing
  }
  return receipt
}

export function describeRun(directory: string, batch?: {job: any; artifact: string}) {
  const state = read(join(directory, 'factory.json'))
  const job = batch?.job
  if (job && resolve(job.directory) !== resolve(directory)) throw Error('Batch job belongs to another run.')
  const hash = existsSync(join(directory, 'site')) ? siteHash(directory) : null
  const authored = existsSync(join(directory, 'site/src/App.tsx'))
  const generation = state.generation?.status
  const origin = generation === 'imported-existing' ? 'imported-existing'
    : ['running','completed','interrupted-or-failed'].includes(generation) ? 'automatic'
    : state.authorship?.origin === 'direct-authorship' ? 'direct-authorship'
    : authored ? (generation === 'not-started' ? 'direct-authorship' : 'unknown-authorship')
    : 'preparation'
  const buildRecord = state.build ?? job?.stages?.build?.result
  const qaRecord = state.qa ?? job?.stages?.qa?.result
  const build = buildRecord?.result === 'FAIL' || job?.stages?.build?.status === 'failed'
    ? evidence('failed','Build failed. Inspect the run or batch logs.')
    : buildRecord?.result === 'PASS' ? scoped(buildRecord, hash, 'passed', job?.stages?.build ? batch?.artifact : 'factory.json')
    : pending('Build has not passed for this version.')
  const qa = qaRecord?.status === 'FAIL' || job?.stages?.qa?.status === 'failed'
    ? evidence('failed','Technical QA failed. Inspect the report.', qaRecord?.report)
    : qaRecord?.status === 'PASS' || job?.stages?.qa?.status === 'done'
      ? scoped(qaRecord, hash, 'passed', qaRecord?.report)
      : pending('Technical QA has not passed for this version.')
  const technicalQA = qa.status === 'passed' ? verify(() => {
    if (build.status !== 'passed' || !/^qa\/[a-z0-9-]+\/report\.json$/.test(qaRecord?.report ?? '')) throw Error()
    const report = read(join(directory, qaRecord.report))
    if (report.hash !== hash || report.result !== 'PASS') throw Error()
  }, qa.artifact, hash!) : qa

  let commercialCoverage = evidence('not-applicable','Historical run predates the commercial coverage contract.')
  if (state.commercialMatrixHash) {
    commercialCoverage = pending('Current browser QA and commercial coverage are required.')
    if (technicalQA.status === 'passed') {
      const report = read(join(directory,qaRecord.report))
      commercialCoverage = report.commercial?.status === 'pending' ? pending(report.commercial.reason ?? 'Commercial plan not recorded.')
        : verify(()=>requireCommercialCoverage(directory,hash!,qaRecord.report),qaRecord.report,hash!)
    }
  }
  const planning = state.mode === 'factory-lite'
    ? evidence('not-applicable','Lite uses one reference briefing and direct implementation.')
    : state.artDirectionRequired === false && state.referenceRequired === false
    ? evidence('not-applicable','Historical run explicitly exempts direction and references.')
    : !existsSync(join(directory,'ART-DIRECTION.json'))
      ? pending('No authored direction recorded. Prepared reference material is not an authored plan.')
      : verify(() => {
        validateArtDirection(directory)
        if (state.referenceRequired) validateReferenceUsage(directory)
      }, 'ART-DIRECTION.json', hash ?? undefined)

  const critique = state.referenceCritique
  const critiqueState = scoped(critique, hash, critique?.disposition === 'ship' ? 'passed' : 'failed', critique?.path)
  const visualCritique = critiqueState.status === 'passed'
    ? verify(() => {
      if (!/^visual-critiques\/[a-z0-9-]+\.json$/.test(critique.path)) throw Error()
      const record = read(join(directory,critique.path))
      if (record.disposition !== 'ship') throw Error()
      validateReferenceCritique(directory,record,hash!)
    }, critique.path, hash!)
    : !critique && state.referenceRequired === false
      ? evidence('not-applicable','Historical run explicitly exempts reference critique.')
      : critiqueState
  const contentApproval = state.pipelineVersion === 3
    ? approval(state.contentApproval, hash, () => requireDemoContentApproval(directory,hash!))
    : state.pipelineVersion || state.legalReviewRequired === false
      ? evidence('not-applicable','This contract does not require the demo V3 content approval.')
      : pending('No content approval contract documented in the historical manifest.')
  const professionalApproval = state.legalReviewRequired === false
    ? evidence('not-applicable','Historical run explicitly exempts professional review.')
    : approval(state.legalReview, hash, () => {
      if (!/^legal-reviews\/[a-z0-9-]+\.json$/.test(state.legalReview.path)) throw Error()
      const record = read(join(directory,state.legalReview.path))
      if (record.decision !== 'approve' || read(join(directory,LEGAL_FILE)).pending.length) throw Error()
      validateLegalReview(directory,record,hash!)
    })
  const artApproval = state.artDirectionRequired === false
    ? evidence('not-applicable','Historical run explicitly exempts art review.')
    : state.artDirectionRequired === true
      ? approval(state.artReview, hash, () => requireArtApproval(directory,hash!))
      : pending('No art approval contract documented in the historical manifest.')
  const preparation = state.sourceHash ? verify(() => {
    if (digest(readFileSync(join(directory,'entrada.json'))) !== state.sourceHash) throw Error()
  }, 'entrada.json',state.sourceHash) : pending('Historical manifest has no input hash.')
  const review = scoped(job?.review, hash, job?.review?.decision === 'approve' ? 'passed' : 'failed', batch?.artifact)
  const acceptable = (entry: Evidence) => entry.status === 'passed' || entry.status === 'not-applicable'
  const commercialReview = review.status === 'passed' ? verify(() => {
    if (preparation.status === 'failed' || job.validatedHash !== hash || technicalQA.status !== 'passed' || !acceptable(commercialCoverage) || !acceptable(contentApproval) ||
        !acceptable(professionalApproval) || !acceptable(artApproval) ||
        job.review.factualChecked !== true || job.review.privacyChecked !== true ||
        job.review.unofficialDemoChecked !== true || job.review.findings?.length !== 0) throw Error()
  }, batch?.artifact, hash!) : review

  const exportStage = job?.stages?.export
  let commercialExport = pending('No commercial export for this version.')
  if (exportStage?.status === 'failed') commercialExport = evidence('failed','Commercial export failed. Inspect the batch stage.',batch?.artifact)
  if (exportStage?.status === 'done' && commercialReview.status === 'passed') {
    const result = exportStage.result
    commercialExport = verify(() => {
      const receipt = read(join(result.output,'export.json'))
      const payloadHash = digest(files(result.payload).map(file =>
        relative(result.payload,file)+'\0'+digest(readFileSync(file))).join('\n'))
      if (receipt.hash !== hash || receipt.payloadHash !== result.payloadHash || receipt.payloadHash !== payloadHash) throw Error()
    }, batch?.artifact, hash!)
  }

  const draftExports = readdirSync(directory).filter(name => /^draft-export-[a-f0-9]{64}-[a-f0-9]{64}\.json$/.test(name)).sort().map(name => {
    try {
      const record = read(join(directory,name))
      const current = scoped(record,hash,'passed',name)
      if (current.status !== 'passed') return current
      const verified = verify(() => {
        if (record.version !== 1 || record.mode !== 'local-draft' ||
            draftArchive(directory,record.archive.path).sha256 !== record.archive.sha256) throw Error()
      },name,hash!)
      return verified.status === 'passed'
        ? {...verified, reason:'Local draft archive and receipt verified. Content parity and commercial approval are not implied.'}
        : verified
    } catch {
      return evidence('failed','Draft receipt cannot be read.',name)
    }
  })
  if (draftExports.length === 0 && existsSync(join(directory,'projeto.zip')))
    draftExports.push(evidence('pending','Historical local ZIP exists without a version-bound receipt.','projeto.zip'))

  const auth = job?.authorization
  const publicationAuthorization = auth?.authorized === true && auth.job === job.id && auth.mode === 'preview' &&
    !!auth.authorizedBy && !!auth.note && ['scope','projectId','orgId'].every(key => typeof auth[key] === 'string' && /^[a-zA-Z0-9_-]+$/.test(auth[key])) &&
    commercialReview.status === 'passed'
    ? scoped(auth,hash,'passed',batch?.artifact)
    : pending('No current, explicit preview authorization recorded.')
  const deployment = job?.stages?.deploy
  const verification = job?.stages?.verify
  const publication = publicationAuthorization.status !== 'passed' ? pending('Preview authorization is missing or stale.')
    : deployment?.status === 'failed' || verification?.status === 'failed'
      ? evidence('failed','Preview deployment or verification failed.',batch?.artifact)
      : commercialExport.status === 'passed' && deployment?.status === 'done' && verification?.status === 'done' &&
        !!job.url && job.url === deployment.result?.url && job.url === verification.result?.url
        ? evidence('passed','Preview deployment and verification recorded.',batch?.artifact,hash!)
        : pending('Deployment or URL verification not completed.')

  const stages = {
    preparation,
    planning,
    generation: origin !== 'automatic' ? pending(authored ? 'App authored outside factory generate.' : 'Automatic generation not executed.')
      : evidence(generation === 'completed' && authored ? 'passed' : generation === 'interrupted-or-failed' || generation === 'completed' ? 'failed' : 'pending',
        generation === 'completed' && authored ? 'Automatic generation recorded; current source may include later edits.'
          : generation === 'completed' ? 'Generation recorded but App is missing.' : generation),
    build, technicalQA, commercialCoverage, visualCritique, artApproval, professionalApproval, contentApproval,
    commercialReview, commercialExport, publicationAuthorization, publication,
  }
  const commercialBlockers = Object.entries({preparation,planning,build,technicalQA,commercialCoverage,visualCritique,artApproval,professionalApproval,contentApproval,commercialReview})
    .filter(([,entry]) => !acceptable(entry)).map(([stage,entry]) => ({stage,status:entry.status,reason:entry.reason}))
  return {
    version: RUN_EVIDENCE_VERSION,
    execution: {client: basename(dirname(dirname(directory))), run: basename(directory), origin, hash},
    recordedStatus: {factory:state.status ?? null,batch:job?.status ?? null},
    directAuthorshipEvidence: origin === 'direct-authorship'
      ? (state.authorship?.origin === 'direct-authorship' ? state.authorship : {origin, source:'App exists without a factory generation attempt'})
      : undefined,
    batch: batch && {job:job.id, artifact:batch.artifact},
    stages, draftExports, commercialBlockers,
  }
}

export function runDiagnostics(root: string, directory: string) {
  const batches = findBatchJobs(root,directory)
  return batches.length ? batches.map(batch => describeRun(directory,batch)) : [describeRun(directory)]
}
