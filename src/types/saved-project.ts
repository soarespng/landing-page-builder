import type { BuilderDocument } from './builder.ts'
import type { LegalLead, SiteContent } from './project.ts'

export type SavedProject={id:string;name:string;createdAt:string;updatedAt:string;lead:LegalLead;content:SiteContent;document:BuilderDocument}
