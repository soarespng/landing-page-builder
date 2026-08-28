import { ApprovedModelsStudio } from './components/ApprovedModelsStudio'
import { EricaSite } from './components/EricaSite'
import { JonatasSite } from './components/JonatasSite'
import { LeticiaSite } from './components/LeticiaSite'
import { SiteBuilder } from './components/SiteBuilder'
import { MixedApprovedSite } from './components/ApprovedDynamicSite'
import { contentFor, demoLead } from './data/defaults'
import type { BuilderDocument } from './types/builder'
import { createBuilderDocument, migrateBuilderDocument } from './types/builder'
import type { ModelId } from './data/component-catalog'
import { resolveStudioPage } from './studio/runtime/resolve-studio-page'
import { StudioErrorBoundary } from './components/StudioErrorBoundary'
import type { LegalLead } from './types/project'
import { PreviewCaptureControls } from './components/PreviewCaptureControls'
import './styles/builder.css'
import './styles/catalog-studio.css'
import './styles/erica.css'
import './styles/jonatas.css'
import './styles/leticia.css'
import './styles/approved-mix.css'
import './styles/leticia-r1.css'

export function App() {
  const params = new URLSearchParams(window.location.search)
  if (params.has('generatedPreview')) {
    const saved = localStorage.getItem('advocacia-builder-preview')
    const requested=params.get('family')
    const family:ModelId=requested==='jonatas'||requested==='erica'||requested==='leticia'?requested:'leticia'
    if (saved&&params.get('generatedPreview')!=='demo') {
      const data = JSON.parse(saved) as {lead:LegalLead;document:BuilderDocument;content?:ReturnType<typeof contentFor>}
      const captureTools=!params.has('capture')&&data.content?<PreviewCaptureControls data={{lead:data.lead,document:migrateBuilderDocument(data.document),content:data.content}}/>:null
      if(requested){
        const raw={...data.lead.raw,title:data.lead.name.value,categoryName:data.lead.category.value,categories:data.lead.apparentAreas.value,phone:data.lead.phone.value,website:data.lead.website.value,address:data.lead.address.value,neighborhood:data.lead.neighborhood.value,city:data.lead.city.value,location:data.lead.coordinates,imageUrl:data.lead.imageUrl.value,totalScore:data.lead.reputation.rating?.value,reviewsCount:data.lead.reputation.reviewsCount?.value}
        const runtime=resolveStudioPage(raw,family)
        return <StudioErrorBoundary scope="Preview"><>{captureTools}<MixedApprovedSite lead={runtime.lead} content={runtime.content} document={runtime.document}/></></StudioErrorBoundary>
      }
      const previewContent=data.content||contentFor(data.lead)
      return <StudioErrorBoundary scope="Preview"><>{!params.has('capture')&&<PreviewCaptureControls data={{lead:data.lead,document:migrateBuilderDocument(data.document),content:previewContent}}/>}<MixedApprovedSite lead={data.lead} content={previewContent} document={migrateBuilderDocument(data.document)}/></></StudioErrorBoundary>
    }
    const runtime=resolveStudioPage({title:demoLead.name.value,categoryName:demoLead.category.value,categories:demoLead.apparentAreas.value,phone:demoLead.phone.value,address:demoLead.address.value,city:demoLead.city.value},family)
    return <StudioErrorBoundary scope="Preview"><MixedApprovedSite lead={runtime.lead} content={runtime.content} document={runtime.document}/></StudioErrorBoundary>
  }
  if (params.has('studio')) return <StudioErrorBoundary scope="Studio"><SiteBuilder /></StudioErrorBoundary>
  if (params.has('catalog')) return <ApprovedModelsStudio />
  const preview = params.get('preview')
  if (preview === 'jonatas') return <JonatasSite />
  if (preview === 'erica') return <EricaSite />
  return <LeticiaSite />
}
