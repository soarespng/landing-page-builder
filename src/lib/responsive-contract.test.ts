import { previewViewports, responsiveBreakpoints } from './responsive-contract.ts'

function assert(condition:unknown,label:string){if(!condition)throw new Error(label)}
assert(previewViewports.mobile.width==='390px'&&previewViewports.mobile.height==='844px','viewport mobile incorreto')
assert(previewViewports.tablet.width==='820px'&&previewViewports.tablet.height==='1180px','viewport tablet incorreto')
assert(previewViewports.desktop.width==='1440px','viewport desktop incorreto')
assert(responsiveBreakpoints.mobile<responsiveBreakpoints.tablet&&responsiveBreakpoints.tablet<responsiveBreakpoints.compactDesktop,'breakpoints fora de ordem')
console.log('responsive-contract: testes concluídos')
