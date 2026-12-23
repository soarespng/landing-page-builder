import {inspectCreationPlans} from './lib/factory.ts'

const issues=inspectCreationPlans(process.cwd())
console.log(JSON.stringify({status:issues.length?'FAIL':'PASS',issues},null,2))
if(issues.length)process.exitCode=1
