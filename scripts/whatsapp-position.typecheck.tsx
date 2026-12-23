import React from 'react'
import WhatsAppAction from './fixtures/WhatsAppAction.tsx'
export const valid=<WhatsAppAction position="flutuante" />
// @ts-expect-error Invalid positions must fail the TypeScript build before runtime.
export const invalid=<WhatsAppAction position="floating" />
// @ts-expect-error Only the protected contact file supplies the destination.
export const invalidHref=<WhatsAppAction position="hero" href="https://example.org" />
export const hero=<WhatsAppAction position="hero" className="cta">Conversar pelo WhatsApp</WhatsAppAction>
