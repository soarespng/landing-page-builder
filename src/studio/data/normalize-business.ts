import type { AdditionalInfoGroup, ContactSource, NormalizedBusiness, NormalizedOwnerUpdate, NormalizedReview, RawBusiness, ReputationTag, UnknownRecord } from './business-schema.ts'
import { asRecord, bounded, cleanStrings, cleanText, compact, finiteNumber, hasText, nonNegativeInteger, safePhone, safeUrl, unique } from './safe-values.ts'
import { classifyBusinessLink, explicitWhatsappUrl, suggestBusinessName } from './business-briefing.ts'

const arrayRecords=(value:unknown)=>Array.isArray(value)?value.map(asRecord).filter((item):item is UnknownRecord=>Boolean(item)):[]
const firstUrl=(...values:unknown[])=>values.flatMap(value=>Array.isArray(value)?value:[value]).map(value=>safeUrl(value)).find(Boolean)
const coordinates=(raw:RawBusiness)=>{const location=asRecord(raw.location);const lat=finiteNumber(location?.lat);const lng=finiteNumber(location?.lng);return lat!==undefined&&lng!==undefined&&Math.abs(lat)<=90&&Math.abs(lng)<=180?{lat,lng}:undefined}

const safeEmail=(value:unknown)=>{const text=cleanText(value);return text&&/^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i.test(text)?text:undefined}
function contactSources(candidates:Array<{value:unknown;source:string}>,validate:(value:unknown)=>string|undefined):ContactSource[]{
 const result:ContactSource[]=[]
 for(const candidate of candidates){const value=validate(candidate.value);if(!value)continue;const existing=result.find(item=>(validate===safeEmail?item.value.toLowerCase()===value.toLowerCase():item.value===value));if(existing){if(!existing.sources.includes(candidate.source))existing.sources.push(candidate.source)}else result.push({value,sources:[candidate.source],selected:result.length===0,verification:'unverified',publication:'requires-confirmation'})}
 return result
}
const indexedCandidates=(value:unknown,key:string,field?:string)=>Array.isArray(value)?value.map((item,index)=>({value:field?asRecord(item)?.[field]:item,source:`${key}[${index}]${field?`.${field}`:''}`})):[]

function reviews(raw:RawBusiness):NormalizedReview[]{const seen=new Set<string>();return arrayRecords(raw.reviews).flatMap(item=>{if(!hasText(item.text))return[];const text=item.text;const name=hasText(item.name)?item.name:undefined;const stars=finiteNumber(item.stars??item.rating);const key=cleanText(item.reviewId)||JSON.stringify([name,text,stars,item.publishedAtDate]);if(seen.has(key))return[];seen.add(key);return[{name,text,stars:stars!==undefined&&stars>=0&&stars<=5?stars:undefined,publishedAt:cleanText(item.publishedAtDate)||cleanText(item.publishAt),url:safeUrl(item.reviewUrl),likesCount:nonNegativeInteger(item.likesCount)||0}]})}
function tags(raw:RawBusiness):ReputationTag[]{return unique(arrayRecords(raw.reviewsTags).flatMap(item=>{const label=cleanText(item.title);const count=nonNegativeInteger(item.count);return label&&count!==undefined?[{label,count}]:[]}),item=>item.label).sort((a,b)=>b.count-a.count)}
function distribution(raw:RawBusiness){const value=asRecord(raw.reviewsDistribution);if(!value)return undefined;const result={1:nonNegativeInteger(value.oneStar)||0,2:nonNegativeInteger(value.twoStar)||0,3:nonNegativeInteger(value.threeStar)||0,4:nonNegativeInteger(value.fourStar)||0,5:nonNegativeInteger(value.fiveStar)||0};return Object.values(result).some(Boolean)?result:undefined}
function updates(raw:RawBusiness):NormalizedOwnerUpdate[]{return arrayRecords(raw.ownerUpdates).flatMap(item=>{const update={text:cleanText(item.text),buttonText:cleanText(item.buttonText),buttonUrl:safeUrl(item.buttonLink),date:cleanText(item.date)};return Object.values(update).some(Boolean)?[update]:[]})}
function additionalInfo(raw:RawBusiness):AdditionalInfoGroup[]{const groups=asRecord(raw.additionalInfo);if(!groups)return[];return Object.entries(groups).flatMap(([label,value])=>{const items=arrayRecords(value).flatMap(record=>Object.entries(record).flatMap(([itemLabel,itemValue])=>typeof itemValue==='boolean'||typeof itemValue==='string'||typeof itemValue==='number'?[{label:itemLabel,value:itemValue}]:[]));return items.length?[{label,items}]:[]})}

export function normalizeBusiness(input:unknown):NormalizedBusiness{
 const raw=(asRecord(input)||{}) as RawBusiness;const phone=safePhone(raw.phone)||safePhone(raw.phoneUnformatted);const coords=coordinates(raw)
 const ownerUpdates=updates(raw)
 const website=classifyBusinessLink(raw.website)
 const whatsappSources=contactSources([{value:raw.whatsapp,source:'whatsapp'},{value:raw.whatsappUrl,source:'whatsappUrl'},{value:raw.website,source:'website'},...indexedCandidates(raw.ownerUpdates,'ownerUpdates','buttonLink'),...indexedCandidates(raw.bookingLinks,'bookingLinks','url')],explicitWhatsappUrl)
 const emailSources=contactSources([...indexedCandidates(raw.emails,'emails'),...indexedCandidates(raw.facebookProfiles,'facebookProfiles','email'),...indexedCandidates(raw.instagramProfiles,'instagramProfiles','email')],safeEmail)
 const whatsapp=whatsappSources[0]?.value;const email=emailSources[0]?.value
 const regular=arrayRecords(raw.openingHours).flatMap(item=>{const day=cleanText(item.day);const hours=cleanText(item.hours)?.replace(/\s+to\s+/i,' às ');return day&&hours?[{day,hours}]:[]})
 const coordUrl=coords?`https://www.google.com/maps?q=${coords.lat},${coords.lng}`:undefined;const mapsUrl=safeUrl(raw.url)||coordUrl
 const locationValues={address:cleanText(raw.address),street:cleanText(raw.street),neighborhood:cleanText(raw.neighborhood),city:cleanText(raw.city),state:cleanText(raw.state),postalCode:cleanText(raw.postalCode),countryCode:cleanText(raw.countryCode),locatedIn:cleanText(raw.locatedIn),floor:cleanText(raw.floor),...coords,mapsUrl}
 const hasLocation=Object.values(locationValues).some(value=>value!==undefined)
 const normalizedReviews=reviews(raw);const normalizedTags=tags(raw);const rating=bounded(raw.totalScore,0,5);const reviewsCount=nonNegativeInteger(raw.reviewsCount);const dist=distribution(raw)
 const hasReputation=rating!==undefined||reviewsCount!==undefined||normalizedReviews.length>0||normalizedTags.length>0||dist!==undefined
 const name=suggestBusinessName(raw.title);const categories=unique(compact([cleanText(raw.categoryName),...cleanStrings(raw.categories)]))
 const social:NormalizedBusiness['social']={instagram:firstUrl(raw.instagrams,arrayRecords(raw.instagramProfiles).map(profile=>profile.profileURL)),facebook:firstUrl(raw.facebooks,arrayRecords(raw.facebookProfiles).map(profile=>profile.profileURL)),linkedin:firstUrl(raw.linkedIns),youtube:firstUrl(raw.youtubes),tiktok:firstUrl(raw.tiktoks),twitter:firstUrl(raw.twitters)}
 if(website.kind==='social'&&website.social&&!social[website.social])social[website.social]=website.url
 return{id:cleanText(raw.placeId)||`business-${(cleanText(raw.title)||'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g,'-')||'unknown'}`,raw,identity:{name,subtitle:cleanText(raw.subTitle),description:cleanText(raw.description),primaryCategory:cleanText(raw.categoryName),categories},contact:{phoneDisplay:phone?.display,phoneDigits:phone?.international,whatsapp,email,website:website.kind==='website'?website.url:undefined,websiteKind:website.kind,sourceWebsiteUrl:website.url,bookingUrl:firstUrl(...arrayRecords(raw.bookingLinks).map(item=>item.url))},location:hasLocation?locationValues:undefined,reputation:hasReputation?{rating,reviewsCount,distribution:dist,reviews:normalizedReviews,tags:normalizedTags}:undefined,media:{images:[],ownerUpdateImages:[],reviewerImages:[]},hours:{regular,additional:asRecord(raw.additionalOpeningHours)||{}},social,updates:ownerUpdates,additionalInfo:additionalInfo(raw),metadata:{temporarilyClosed:raw.temporarilyClosed===true,permanentlyClosed:raw.permanentlyClosed===true,language:cleanText(raw.language),contactSources:{whatsapp:whatsappSources,email:emailSources}}}
}

export function parseRawBusinesses(json:string){try{const value:unknown=JSON.parse(json);const items=Array.isArray(value)?value:[value];const businesses=items.filter(item=>asRecord(item)).map(normalizeBusiness);return{businesses,error:businesses.length?undefined:'O JSON não contém um objeto de negócio válido.'}}catch{return{businesses:[],error:'Não foi possível interpretar o JSON.'}}}
