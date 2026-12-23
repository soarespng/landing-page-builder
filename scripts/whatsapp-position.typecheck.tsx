import React from 'react'
import WhatsAppAction from './fixtures/WhatsAppAction.tsx'
export const valid=<WhatsAppAction position="flutuante" />
// @ts-expect-error Invalid positions must fail the TypeScript build before runtime.
export const invalid=<WhatsAppAction position="floating" />
