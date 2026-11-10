import { ApprovedModelsStudio } from './components/ApprovedModelsStudio'
import { EricaSite } from './components/EricaSite'
import { JonatasSite } from './components/JonatasSite'
import { LeticiaSite } from './components/LeticiaSite'
import { SiteBuilder } from './components/SiteBuilder'
import { MixedApprovedSite } from './components/ApprovedDynamicSite'
import { contentFor, demoLead } from './data/defaults'
import type { BuilderDocument } from './types/builder'
import { migrateBuilderDocument } from './types/builder'
import type { ModelId } from './data/component-catalog'
import { resolveStudioPage } from './studio/runtime/resolve-studio-page'
import { identityForFamily } from './data/visual-identities'
import { StudioErrorBoundary } from './components/StudioErrorBoundary'
import type { LegalLead } from './types/project'
import { PreviewCaptureControls } from './components/PreviewCaptureControls'
import { PuckProof } from './puck/PuckProof'
import { PuckPreview } from './puck/PuckPreview'
import { PuckStudio } from './puck/PuckStudio'
import { retargetPuckData } from './puck/runtime'
import { registeredComponent } from './data/component-registry'
import './styles/builder.css'
import './styles/catalog-studio.css'
import './styles/erica.css'
import './styles/jonatas.css'
import './styles/leticia.css'
import './styles/approved-mix.css'
import './styles/leticia-r1.css'
import './styles/component-tokens.css'
import '@puckeditor/core/puck.css'
import './components/library/creative-layouts.css'
import './styles/pilot-fonts.css'
import './styles/puck-editor.css'
import './styles/puck-components.css'

export function App() {
  const params = new URLSearchParams(window.location.search)
  if(params.get('engine')==='puck')return <PuckProof/>
  if (params.has('generatedPreview')) {
    const saved = localStorage.getItem('advocacia-builder-preview')
    const requested=params.get('family')
    const family:ModelId=requested==='jonatas'||requested==='erica'||requested==='leticia'?requested:'leticia'
    if (saved&&params.get('generatedPreview')!=='demo') {
      const data = JSON.parse(saved) as {lead:LegalLead;document:BuilderDocument;content?:ReturnType<typeof contentFor>;puckData?:import('./puck/runtime').PuckPageData}
      const previewContent=data.content||contentFor(data.lead)
      const savedDocument=migrateBuilderDocument(data.document)
      const previewDocument=requested?{...savedDocument,family,identityId:identityForFamily[family],sections:savedDocument.sections.flatMap(section=>{const target=registeredComponent(family,section.kind);return target?[{...section,variant:family,componentId:target.id}]:[]})}:savedDocument
      const payload={lead:data.lead,document:previewDocument,content:previewContent,puckData:requested&&data.puckData?retargetPuckData(data.puckData,family):data.puckData,resolvePuckData:Boolean(requested&&data.puckData)}
      return <StudioErrorBoundary scope="Preview"><>{!params.has('capture')&&<PreviewCaptureControls data={{lead:data.lead,document:previewDocument,content:previewContent}}/>}<PuckPreview payload={payload} identity={requested?identityForFamily[family]:previewDocument.identityId}/></></StudioErrorBoundary>
    }
    const runtime=resolveStudioPage({title:demoLead.name.value,categoryName:demoLead.category.value,categories:demoLead.apparentAreas.value,phone:demoLead.phone.value,address:demoLead.address.value,city:demoLead.city.value},family)
    return <StudioErrorBoundary scope="Preview"><PuckPreview payload={{lead:runtime.lead,content:runtime.content,document:runtime.document}}/></StudioErrorBoundary>
  }
  if (params.has('studio')) return <StudioErrorBoundary scope="Studio">{params.get('studio')==='legacy'?<SiteBuilder/>:<PuckStudio/>}</StudioErrorBoundary>
  if (params.has('catalog')) return <ApprovedModelsStudio />
  const preview = params.get('preview')
  if (preview === 'jonatas') return <JonatasSite />
  if (preview === 'erica') return <EricaSite />
  if (preview === 'leticia') return <LeticiaSite />
  return <StudioErrorBoundary scope="Studio"><PuckStudio/></StudioErrorBoundary>
}
