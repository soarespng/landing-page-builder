// Report only signature names, never matched credential material.
export function secretKinds(value:string):string[] {
  const signatures:[string,RegExp][]=[
    ['private-key',/-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
    ['openai-token',/\bsk-proj-[A-Za-z0-9_-]{15,}\b/],
    ['github-token',/\b(?:ghp_|github_pat_)[A-Za-z0-9_]{15,}\b/],
    ['aws-access-key-id',/(?<![A-Za-z0-9])(?:AKIA|ASIA)[A-Z0-9]{16}(?![A-Za-z0-9])/],
    ['aws-secret-access-key',/(?:["']?(?:aws[_-]?)?secret[_-]?access[_-]?key["']?)\s*[:=]\s*["']?[A-Za-z0-9/+]{40}(?![A-Za-z0-9/+])/i]
  ]
  return signatures.filter(([,pattern])=>pattern.test(value)).map(([kind])=>kind)
}
export function assertNoSecrets(value:string,location:string){
  const kinds=secretKinds(value)
  if(kinds.length)throw Error(`Arquivo sensível: ${secretKinds(location).length?'[caminho omitido]':location}; assinaturas: ${kinds.join(', ')}; valores omitidos.`)
}
