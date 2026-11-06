import ts from 'typescript';
import {readFileSync} from 'node:fs';
export const moduleURI=s=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64');
export const moderationSharedURI=moduleURI(readFileSync('lib/moderation-shared.ts','utf8'));
export const reportingURI=moduleURI(readFileSync('lib/reporting.ts','utf8'));
export const moderationURI=moduleURI(readFileSync('lib/moderation.ts','utf8').replace("'./reporting'",JSON.stringify(reportingURI)));
