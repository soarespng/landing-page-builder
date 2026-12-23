import type {BusinessBriefing} from '../../src/studio/data/business-briefing.ts'

/** Evidence inventory, not a service resolver or a page schema. Same policy for every segment. */
export function contentPlan(brief:BusinessBriefing,primary?:{channel:string;url:string}|null,product=false) {
  const c=brief.contact
  const action=c.whatsapp?{kind:'whatsapp',href:c.whatsapp}:c.email?{kind:'email',href:`mailto:${c.email}`}:c.website?{kind:'website',href:c.website}:null
  return {
    version:1,businessId:brief.businessId,
    evidence:brief.serviceSignals.map(s=>({text:s.text,source:s.source,status:'unverified-signal',mayAssertService:false})),
    principalAction:primary?{kind:primary.channel,href:primary.url}:primary===null?null:action,
    location:{address:brief.location?.address||null,policy:product?'Use the protected automatic map and route for a sufficiently specific supplied address.':'Route only for a supplied, sufficiently specific address; no automatic iframe or invented key.'},
    reviews:brief.reviews.map((r,i)=>({source:`reviews[${i}]`,characters:r.text?.length||0,presentation:(r.text?.length||0)>420?'full-text-disclosure':'full-text',preserve:['text','name','stars']})),
    missing:brief.pending,
    creativeDecisionsRequired:['Audience and visitor needs as hypotheses.','Value proposition supported by source paths.',
      primary===undefined?'Useful information before the principal action.':'Professional identity and useful next step in the opening. Support contact with distinct institutional and editorial information.',
      product?'Distinguish confirmed offers from category/post signals. Show unconfirmed areas and services as clearly identified proposals pending approval.':'Distinguish business declarations from category/post signals; omit unconfirmed services.',
      product?'Choose section order and density within the V6 substantive roles.':'Choose section order and density from content; no required sections.',
      'Commit a concrete visual thesis, medium, implementation and whole-page rhythm in ART-DIRECTION.json.',
      ...(product?['Use meaningful licensed imagery in distinct regions and meet the V6 minimum.']:['Typography alone must carry a deliberate memorable composition; unavailable photography is not a reason to omit visual invention.','Choose meaningful licensed imagery or authored geometry; no image-count rule.']),
      'Document omissions and regulatory review needs privately.'],
    quality:{minimumSecondaryPx:12,bodyTargetPx:16,contrast:'AA where applicable; record measurement limits',longReviews:'Full literal text, accessible disclosure if needed; no paraphrasing.',emptyContent:'Omit public placeholders; pending content stays private.',layout:'Component breakpoints and content-aware spacing; no global font-size override.'}
  }
}
