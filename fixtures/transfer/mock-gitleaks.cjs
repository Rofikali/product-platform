#!/usr/bin/env node
const fs=require('node:fs');
const args=process.argv.slice(2);
fs.appendFileSync(process.env.MOCK_STATE+'/calls','scanner:'+args[0]+'\n');
if(args[0]==='version'){console.log(process.env.SCENARIO==='scanner-version'?'8.0.0':'8.24.2');process.exit(0);}
if(args[0]!=='dir'||!args.includes('--redact=100')||!args.includes('--exit-code=23')||!args.includes('--config')||!args.includes('--gitleaks-ignore-path')||!args.includes('--ignore-gitleaks-allow'))process.exit(2);
if(process.env.SCENARIO==='scanner'){console.error('synthetic-sensitive-marker');process.exit(23);}
