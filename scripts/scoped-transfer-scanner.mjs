import {execFileSync} from 'node:child_process';
import {writeFileSync,lstatSync} from 'node:fs';
import {join,resolve} from 'node:path';
export const SCANNER_VERSION='8.24.2';
function execute(args,options={}){
 try{return execFileSync('gitleaks',args,{encoding:'utf8',timeout:120000,maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe'],...options}).trim();}
 catch(e){throw Error(args[0]==='dir'&&e.status===23&&!e.signal?'SCANNER_FINDING':'SCANNER_UNAVAILABLE');}
}
export function verifyScannerVersion(){
 if(execute(['version'])!==SCANNER_VERSION)throw Error('SCANNER_VERSION_MISMATCH');
}
export function scanSnapshot(work,stage){
 work=resolve(work);stage=resolve(stage);
 if(stage!==join(work,'snapshot')||!lstatSync(stage).isDirectory())throw Error('INVALID_SCAN_ROOT');
 const config=join(work,'scanner.toml'),ignore=join(work,'.gitleaksignore');
 writeFileSync(config,'[extend]\nuseDefault = true\n',{flag:'wx',mode:0o600});
 writeFileSync(ignore,'',{flag:'wx',mode:0o600});
 const env={...process.env};delete env.GITLEAKS_CONFIG;delete env.GITLEAKS_CONFIG_TOML;
 execute(['dir','--config',config,'--gitleaks-ignore-path',ignore,'--ignore-gitleaks-allow','--max-target-megabytes=0','--redact=100','--exit-code=23',stage],{cwd:work,env});
}
