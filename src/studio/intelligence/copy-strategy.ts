import type { ModelId } from '../../data/component-catalog.ts'
import type { NormalizedBusiness } from '../data/business-schema.ts'
import type { SiteContent } from '../../types/project.ts'
import type { CopyIntent } from '../runtime/studio-types.ts'
import { fitText, heroConstraints } from './content-fitness.ts'
import { getSupportedPracticeAreas } from '../data/business-selectors.ts'
import { resolvePrimaryCta } from '../data/business-selectors.ts'

const intents:Record<ModelId,CopyIntent>={jonatas:'editorial',erica:'problem-led',leticia:'conversational'}
export const copyIntentFor=(family:ModelId):CopyIntent=>intents[family]
export function adaptContentForFamily(business:NormalizedBusiness,content:SiteContent,family:ModelId):{content:SiteContent;intent:CopyIntent}{const intent=copyIntentFor(family);const area=getSupportedPracticeAreas(business)[0]?.label;const city=business.location?.city;const category=area||business.identity.primaryCategory;const headlines:Record<CopyIntent,string>={direct:[category,city].filter(Boolean).join(' em ')||'Atendimento com análise individual.','problem-led':area?`Precisa de orientação em ${area.replace('Direito ','')}? Comece pelo que aconteceu.`:'Recebeu um documento ou precisa decidir como agir?',editorial:'Algumas decisões pedem contexto antes de qualquer resposta.',institutional:'Orientação com análise individual das informações disponíveis.',authority:'Análise individual antes da definição de qualquer estratégia.',conversational:'Conte o que aconteceu. O primeiro passo é compreender a situação.'};const headline=fitText(headlines[intent],{maxChars:heroConstraints.headline?.maxChars});const copyFamily:NonNullable<SiteContent['editorial']['copyFamily']>=intent==='problem-led'?'problem':intent==='institutional'?'direct':intent;const cta=resolvePrimaryCta(business);return{content:{...content,headline,primaryCta:cta?.label||'',editorial:{...content.editorial,copyFamily}},intent}
}
