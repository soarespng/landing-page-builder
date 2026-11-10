export type UnknownRecord=Record<string,unknown>

export interface RawBusiness extends UnknownRecord{
 title?:string|null;subTitle?:string|null;description?:string|null;categoryName?:string|null;categories?:string[]|null
 address?:string|null;neighborhood?:string|null;street?:string|null;city?:string|null;postalCode?:string|null;state?:string|null;countryCode?:string|null;locatedIn?:string|null;floor?:string|null;plusCode?:string|null
 location?:{lat?:number|null;lng?:number|null}|null;website?:string|null;phone?:string|null;phoneUnformatted?:string|null;emails?:string[]|null
 totalScore?:number|null;reviewsCount?:number|null;reviewsDistribution?:{oneStar?:number|null;twoStar?:number|null;threeStar?:number|null;fourStar?:number|null;fiveStar?:number|null}|null
 reviewsTags?:Array<{title?:string|null;count?:number|null}>|null
 reviews?:Array<{name?:string|null;reviewerPhotoUrl?:string|null;text?:string|null;textTranslated?:string|null;publishAt?:string|null;publishedAtDate?:string|null;likesCount?:number|null;stars?:number|null;rating?:number|null;reviewUrl?:string|null;reviewOrigin?:string|null;isLocalGuide?:boolean|null;responseFromOwnerDate?:string|null;responseFromOwnerText?:string|null}>|null
 openingHours?:Array<{day?:string|null;hours?:string|null}>|null;additionalOpeningHours?:UnknownRecord|null
 imageUrl?:string|null;imageUrls?:string[]|null;imagesCount?:number|null;imageCategories?:string[]|null
 ownerUpdates?:Array<{text?:string|null;buttonText?:string|null;buttonLink?:string|null;date?:string|null;imageUrl?:string|null}>|null
 url?:string|null;placeId?:string|null;bookingLinks?:Array<{name?:string|null;url?:string|null}>|null
 instagrams?:string[]|null;facebooks?:string[]|null;linkedIns?:string[]|null;youtubes?:string[]|null;tiktoks?:string[]|null;twitters?:string[]|null
 instagramProfiles?:Array<{profileName?:string|null;profilePictureURL?:string|null;description?:string|null;username?:string|null;followersCount?:number|null;followingCount?:number|null;profileURL?:string|null;isBusinessAccount?:boolean|null}>|null
 facebookProfiles?:UnknownRecord[]|null;additionalInfo?:Record<string,Array<Record<string,boolean|string|number|null>>>|null
 temporarilyClosed?:boolean|null;permanentlyClosed?:boolean|null;language?:string|null
}

export type NormalizedReview={name?:string;text:string;stars?:number;publishedAt?:string;url?:string;likesCount:number}
export type ReputationTag={label:string;count:number}
export type NormalizedOwnerUpdate={text?:string;buttonText?:string;buttonUrl?:string;date?:string;imageUrl?:string}
export type AdditionalInfoGroup={label:string;items:Array<{label:string;value:boolean|string|number}>}
export type SupportedPracticeArea={label:string;source:'category'|'primary-category'|'user'|'supported-signal';confidence:number}
export type BusinessLinkKind='website'|'social'|'whatsapp'|'aggregator'|'missing'|'invalid'
/** Transport provenance only: presence and valid syntax are not verification or permission to publish. */
export type ContactSource={value:string;sources:string[];selected:boolean;verification:'unverified';publication:'requires-confirmation'}

export interface NormalizedBusiness{
 id:string;raw:RawBusiness
 identity:{name:string;subtitle?:string;description?:string;primaryCategory?:string;categories:string[]}
 contact:{phoneDisplay?:string;phoneDigits?:string;whatsapp?:string;email?:string;website?:string;bookingUrl?:string;websiteKind?:BusinessLinkKind;sourceWebsiteUrl?:string}
 location?:{address?:string;street?:string;neighborhood?:string;city?:string;state?:string;postalCode?:string;countryCode?:string;locatedIn?:string;floor?:string;lat?:number;lng?:number;mapsUrl?:string}
 reputation?:{rating?:number;reviewsCount?:number;distribution?:Record<1|2|3|4|5,number>;reviews:NormalizedReview[];tags:ReputationTag[]}
 media:{primaryImage?:string;images:string[];ownerUpdateImages:string[];reviewerImages:string[]}
 hours:{regular:Array<{day:string;hours:string}>;additional:UnknownRecord}
 social:{instagram?:string;facebook?:string;linkedin?:string;youtube?:string;tiktok?:string;twitter?:string}
 updates:NormalizedOwnerUpdate[];additionalInfo:AdditionalInfoGroup[]
 metadata:{temporarilyClosed:boolean;permanentlyClosed:boolean;language?:string;contactSources?:{whatsapp:ContactSource[];email:ContactSource[]}}
}

export interface MediaAvailability{hasPrimaryImage:boolean;hasBusinessGallery:boolean;hasOwnerUpdateImage:boolean;hasReviewerImages:boolean;hasAnyImage:boolean}
export interface ContentAvailability extends MediaAvailability{
 hasBusinessName:boolean;hasPhone:boolean;hasWhatsapp:boolean;hasEmail:boolean;hasWebsite:boolean;hasFullAddress:boolean;hasCity:boolean;hasCoordinates:boolean;hasMapsLink:boolean;hasGallery:boolean;hasRating:boolean;hasMeaningfulRating:boolean;hasReviewCount:boolean;hasStrongSocialProof:boolean;hasReviews:boolean;hasReviewDistribution:boolean;hasReviewTags:boolean;hasOpeningHours:boolean;hasBooking:boolean;hasCategories:boolean;hasOwnerUpdates:boolean;hasInstagram:boolean;hasFacebook:boolean;hasLinkedin:boolean;hasYoutube:boolean;isTemporarilyClosed:boolean;isPermanentlyClosed:boolean
}
