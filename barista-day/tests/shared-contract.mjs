// dist/shared 의 복사본이 지금 작업 폴더의 shared/ 와 같은지 보고, 공통 검사(shared/test.mjs)를 돌린다.
// 다른 브랜치를 받아 오지 않는다. shared/ 는 읽기만 한다.
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url);
assert.ok(existsSync(new URL('shared/test.mjs',root)),'작업 폴더에 shared/test.mjs 가 있어야 해요');
for(const name of ['workday.js','collect.js','design.css']){
 const copy=readFileSync(new URL('../dist/shared/'+name,import.meta.url));
 assert.deepEqual(copy,readFileSync(new URL('shared/'+name,root)),`dist/shared/${name} 은 shared/${name} 과 같아야 해요`);
}
execFileSync(process.execPath,['shared/test.mjs'],{cwd:fileURLToPath(root),stdio:'inherit'});
console.log('PASS: dist/shared copies equal the working tree shared/, and shared/test.mjs passes.');
