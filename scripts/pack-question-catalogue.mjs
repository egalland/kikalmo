import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
export function packQuestionCatalogue(){
 const bank=JSON.parse(readFileSync(new URL('../lib/question-bank.json',import.meta.url),'utf8'));
 const json=JSON.stringify(bank);
 const packed={encoding:'gzip-base64',count:bank.length,sha256:createHash('sha256').update(json).digest('hex'),gzip:gzipSync(json,{level:9}).toString('base64')};
 writeFileSync(new URL('../lib/question-catalogue-packed.json',import.meta.url),JSON.stringify(packed)+'\n');
 return packed;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const packed=packQuestionCatalogue();console.log(JSON.stringify({count:packed.count,bytes:packed.gzip.length}));}
