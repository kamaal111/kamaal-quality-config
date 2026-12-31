import { lintWithRule } from './test-utils/lint-with-rule.ts';

test.each([
  'const f = () => new TypeError("bad")',
  'function f(){const failure = new Error(); const copy=failure; return copy}',
  'const f=(e: CustomException)=>e',
  'class Failure extends Error {} class Child extends Failure {} const f=()=>new Child()',
  'const E = RangeError; const f=()=>new E()',
  'const f=()=>ok ? new Error() : new OtherError()',
  'function f():Promise<User | Error>{throw 1}',
  'function f():Error {throw 1}',
  'const f=(): User | Exception => user',
  'items.map(()=>new Error())',
  'R.fromThrowable(()=>new Error(), handle)',
  'R.fromAsyncThrowable(()=>new Error(), handle)',
  'R.fromPromise(()=>new Error(), handle)',
  'x.mapErr(e=>e, ()=>new Error())',
  'x.mapErr(()=>{function inner(){return new Error()} return inner()})',
  'const e=1; function f(){const e=new Error();return e}',
])('reports one raw error in %s', async source => {
  const result = await lintWithRule({ plugin: 'no-return-error.ts', ruleId: 'kamaal-results/no-return-error', source });
  expect(result.reportOutput.match(/kamaal-results\(no-return-error\)/g)).toHaveLength(1);
});

test.each([
  'const f=()=>handleError()',
  'const f=()=>logger.logError()',
  'function f(){throw new Error()}',
  'const f=(e: Error)=>err(e)',
  'const f=(e: Error)=>errAsync(e)',
  'const f=():Result<User, Error>=>result',
  'const f=()=>({error:new Error()})',
  'const e=new Error(); function f(e:string){return e}',
  'const a=b,b=a;const f=()=>a',
  'x.mapErr(()=>new Error())',
  'R.fromPromise(p,()=>new Error())',
  'R.fromThrowable(fn,function(){return new Error()})',
  'R.fromAsyncThrowable(fn,()=>new Error())',
])('allows %s', async source => {
  const result = await lintWithRule({ plugin: 'no-return-error.ts', ruleId: 'kamaal-results/no-return-error', source });
  expect(result.isReported).toBe(false);
});
