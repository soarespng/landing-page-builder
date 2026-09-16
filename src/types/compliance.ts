export type ComplianceSeverity='blocker'|'review'|'info'
export type ComplianceIssue={id:string;severity:ComplianceSeverity;field:string;title:string;description:string}
export type ComplianceReport={issues:ComplianceIssue[];blockers:number;reviews:number;readyToExport:boolean}
