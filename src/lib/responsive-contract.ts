export type PreviewViewport='mobile'|'tablet'|'desktop'
export const previewViewports:Record<PreviewViewport,{width:string;height:string;label:string}>={
 mobile:{width:'390px',height:'844px',label:'Mobile · 390 × 844'},
 tablet:{width:'820px',height:'1180px',label:'Tablet · 820 × 1180'},
 desktop:{width:'1440px',height:'1000px',label:'Desktop · 1440 × 1000'},
}
export const responsiveBreakpoints={mobile:600,tablet:900,compactDesktop:1100} as const
