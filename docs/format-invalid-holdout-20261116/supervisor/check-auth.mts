/** Existing authorized credential, no secret or response body is retained. */
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {extractOpenAIKey} from '../../../server/ai/terraGameReader';
const phase=process.argv[2];assert(['holdout'].includes(phase));
const file='/Users/jeonggyuju/.paseo/uploads/upload_9830b85d-b6dc-4082-a29d-ffdbbc2eb0e9/KeepBoard_OpenAI_API';
let result:any={at:new Date().toISOString(),phase,endpoint:'GET /v1/models',authenticated:false,httpStatus:null,photoCalls:0,retries:0};
try{const key=extractOpenAIKey(await fs.readFile(file,'utf8'));const r=await fetch('https://api.openai.com/v1/models',{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(20000)});result.httpStatus=r.status;result.authenticated=r.status===200;await r.body?.cancel();if(result.authenticated)await fs.writeFile('/private/tmp/kb-format-invalid-credential-reference',file+'\n',{mode:0o600});}catch{result.error='credential validation unavailable; no retry';}
await fs.writeFile(path.join(import.meta.dirname,'credential-check-'+phase+'.json'),JSON.stringify(result,null,2)+'\n',{mode:0o600});
console.log(JSON.stringify(result));if(!result.authenticated)process.exitCode=1;
