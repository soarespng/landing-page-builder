import {referenceFixture,completeReferenceFixture} from './fixtures/reference-fixture.ts'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,mkdirSync,existsSync,symlinkSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {prepareFactory,validateFactory,buildFactory,siteHash,read,factoryPrompt} from './lib/factory.ts'
import {stageVisualAssets,type AssetInput,ASSET_FILE} from './lib/visual-assets.ts'
const root=process.cwd(),base=mkdtempSync(join(tmpdir(),'factory-visual-')),dir=join(base,'run')
prepareFactory(root,dir,{title:'Advocacia visual sintética'},{referenceRepository:referenceFixture()})
const fixture=read('scripts/fixtures/art-direction.json');writeFileSync(join(dir,'ART-DIRECTION.json'),JSON.stringify(fixture));completeReferenceFixture(dir)
writeFileSync(join(dir,'site/src/App.tsx'),"export default function App(){return <main style={{padding:32}}><h1>Advocacia sintética</h1><p>Inline React, no JSON or stylesheet required.</p></main>}")
assert.equal(validateFactory(dir).result,'PASS');assert(!existsSync(join(dir,'site/src/content.json')))
assert(!factoryPrompt(dir).includes('arquivo obrigatório de textos'));assert(factoryPrompt(dir).includes('JSON opcional'));assert(factoryPrompt(dir).includes('VISUAL-ASSETS.json'))
symlinkSync(join(root,'node_modules'),join(dir,'site/node_modules'),'junction')
mkdirSync(join(base,'assets'));writeFileSync(join(base,'assets/pixel.png'),Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64'))
const asset={file:'assets/pixel.png',target:'context/pixel.png',sourceUrl:'https://fixture.example.invalid/source',author:'Synthetic unit test',license:'Synthetic fixture; not a real licensing decision',licenseUrl:'https://fixture.example.invalid/license',verifiedAt:'2026-11-04',usage:'Test local provenance only, not photo quality.',alt:'Synthetic one pixel fixture',kind:'context' as const}
const input:AssetInput={version:1,assets:[asset]};const target=join(base,'stage')
assert.throws(()=>stageVisualAssets(base,target,{version:1,assets:[asset,{...asset,target:'../escape.png'}]}),/Destino/);assert(!existsSync(join(target,'site/public/assets/context/pixel.png')))
assert.throws(()=>stageVisualAssets(base,target,{version:1,assets:[{...asset,sourceUrl:'https://lh3.googleusercontent.com/image'}]}),/Origem/)
assert.throws(()=>stageVisualAssets(base,target,{version:1,assets:[{...asset,kind:'authorized-professional'}]}),/autorização/)
assert.throws(()=>stageVisualAssets(base,target,{version:1,assets:[asset,{...asset,file:'assets/ausente.png',target:'ausente.png'}]}),/Arquivo visual não encontrado: assets\/ausente.png/)
assert(!existsSync(join(target,'site/public/assets/context/pixel.png')))
for(const file of ['../escape.png','C:/escape.png','assets/../../escape.png'])
 assert.throws(()=>stageVisualAssets(base,target,{version:1,assets:[{...asset,file}]}),/Caminho de asset visual inválido/)
for(const file of ['clients/outro-cliente/foto.png','clients/proprio/runs/antiga/foto.png','clients/_audits/foto.png','snapshots/foto.png'])
 assert.throws(()=>stageVisualAssets(base,join(base,'clients/proprio/runs/nova'),{version:1,assets:[{...asset,file}]}),/depende de outro cliente ou de artefato/)
const staged=stageVisualAssets(base,target,input);assert.equal(staged.assets[0].url,'./assets/context/pixel.png');assert.equal(staged.assets[0].sha256.length,64)
assert.equal(staged.assets[0].sourceUrl,asset.sourceUrl)
assert.equal(staged.assets[0].author,asset.author)
assert.equal(staged.assets[0].license,asset.license)
assert.equal(readFileSync(join(base,'assets/pixel.png')).equals(readFileSync(join(target,'site/public/assets/context/pixel.png'))),true)
assert.throws(()=>stageVisualAssets(base,target,input),/existente/)
stageVisualAssets(base,dir,input)
await buildFactory(root,dir)
assert.deepEqual(readFileSync(join(dir,'site/dist/assets/context/pixel.png')),
 readFileSync(join(base,'assets/pixel.png')))
const before=siteHash(dir);writeFileSync(join(dir,ASSET_FILE),JSON.stringify(staged));assert.notEqual(siteHash(dir),before)
console.log('factory-visual: PASS real build without JSON/CSS contract, local asset provenance and bytes, atomic invalid-manifest rejection, forbidden origins, professional permission, immutable destinations and asset hash freshness')
