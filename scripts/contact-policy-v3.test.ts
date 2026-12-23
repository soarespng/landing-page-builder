import {strict as assert} from 'node:assert'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {confirmedContactUrl,WhatsAppActionForContact} from './fixtures/WhatsAppAction.tsx'
import {resolveProductContact,whatsappDestination} from './lib/contact-location.ts'

const url='https://wa.me/5511961734181'
assert.equal(whatsappDestination('+5511961734181'),url)
const brief:any={location:{countryCode:'BR'}}
const fact=(kind:string,value:string,extra:any={})=>({id:'fact',kind,value,sourceId:'input',sourcePath:'phoneUnformatted',status:'source-declared',...extra})
const inferred=resolveProductContact(brief,[fact('phone','+5511961734181')] as any)
assert.equal(inferred.primary?.url,url);assert.equal(inferred.verification,'candidate');assert.equal(inferred.provenance,'scraper-phone')
assert.equal(resolveProductContact(brief,[fact('phone','+5511961734181'),fact('whatsapp','https://wa.me/5511988887777')] as any).primary?.url,'https://wa.me/5511988887777')
assert.equal(resolveProductContact(brief,[fact('phone','+551133332222')] as any).primary,null)
assert.equal(resolveProductContact(brief,[fact('phone','invalid')] as any).primary,null)
assert.equal(resolveProductContact(brief,[fact('phone','+5511961734181',{blocked:true})] as any).primary,null)
for(const status of ['candidate','confirmed'])assert.equal(confirmedContactUrl({status,url}),url)
for(const status of ['blocked','unavailable','restricted'])assert.equal(confirmedContactUrl({status,url}),null)
assert.equal(confirmedContactUrl({status:'candidate',url:'https://wa.me/invalid'}),null)
const markup=renderToStaticMarkup(React.createElement(WhatsAppActionForContact,{position:'hero',value:{status:'candidate',url}}))
assert.match(markup,/href="https:\/\/wa.me\/5511961734181"/);assert.doesNotMatch(markup,/pendente|disabled|tel:/i)
assert.equal(renderToStaticMarkup(React.createElement(WhatsAppActionForContact,{position:'hero',value:{status:'blocked',url}})),'')
console.log('contact-policy-v3: PASS inference, priority, invalid, absent and blocked')
