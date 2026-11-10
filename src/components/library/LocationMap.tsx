import { mapEmbedHref } from './location-contact'

/** Address and directions live outside the frame, so they also work if Google is blocked. */
export function LocationMap({ address, mapEmbed, name }: { address: string; mapEmbed?: string; name: string }) {
  const src = mapEmbedHref(address, mapEmbed)
  if (!src) return null
  return <div className="location-map-frame">
    <iframe
      src={src}
      title={`Localização de ${name} no Google Maps`}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      allowFullScreen
    />
    <p>Se o mapa não aparecer, use o endereço e o link de rotas.</p>
  </div>
}
