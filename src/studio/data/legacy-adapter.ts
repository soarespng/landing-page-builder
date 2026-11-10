import type { NormalizedBusiness } from './business-schema.ts'
import type { LegalLead, SourcedValue } from '../../types/project.ts'
import {buildBusinessBriefing} from './business-briefing.ts'

const sourced=<T,>(value:T,missing=false):SourcedValue<T>=>({value,status:missing?'missing':'imported',source:'google-places'})
export function normalizedBusinessToLegalLead(business:NormalizedBusiness):LegalLead{
 const location=business.location;const category=business.identity.primaryCategory||business.identity.categories[0]||''
 return{id:business.id,name:sourced(business.identity.name,!business.identity.name),category:sourced(category,!category),apparentAreas:sourced(business.identity.categories,business.identity.categories.length===0),phone:sourced(business.contact.phoneDisplay||'',!business.contact.phoneDisplay),website:sourced(business.contact.website||'',!business.contact.website),address:sourced(location?.address||'',!location?.address),neighborhood:sourced(location?.neighborhood||'',!location?.neighborhood),city:sourced(location?.city||'',!location?.city),coordinates:location?.lat!==undefined&&location.lng!==undefined?{lat:location.lat,lng:location.lng}:undefined,openingHours:sourced(business.hours.regular,business.hours.regular.length===0),googleUrl:sourced(location?.mapsUrl||'',!location?.mapsUrl),imageUrl:sourced('',true),reputation:{rating:business.reputation?.rating===undefined?undefined:sourced(business.reputation.rating),reviewsCount:business.reputation?.reviewsCount===undefined?undefined:sourced(business.reputation.reviewsCount),publish:Boolean(business.reputation?.rating)},warnings:buildBusinessBriefing(business).pending,raw:business.raw}
}
