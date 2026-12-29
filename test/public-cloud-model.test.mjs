import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allocateCredits,LOCAL_VECTOR_SIZE,MAX_VECTOR_SIZE,makeVectorInputs,referenceVectorSum,validateVectorSum} from '../public/public-cloud-model.js';
test('allocation preserves the model budget and follows proportional weights',()=>{
 assert.deepEqual(allocateCredits(100,[50,30,20]),{shares:[50,30,20],unallocated:0});
 assert.deepEqual(allocateCredits(7,[1,1,1]),{shares:[3,2,2],unallocated:0});
 for(const budget of [0,12,137,240]){const result=allocateCredits(budget,[62,0,38]);assert.equal(result.shares.reduce((a,b)=>a+b,0)+result.unallocated,budget);assert.equal(result.shares[1],0);}
});
test('an all-zero priority setting leaves the entire model budget unallocated',()=>{
 assert.deepEqual(allocateCredits(137,[0,0,0]),{shares:[0,0,0],unallocated:137});
});
test('invalid or unbounded allocation inputs are rejected',()=>{
 for(const budget of [-1,1.5,Infinity,10001])assert.throws(()=>allocateCredits(budget,[1,1,1]),RangeError);
 for(const weights of [[],[-1,1],[NaN,1],[1.5,1],[101],Array(17).fill(1)])assert.throws(()=>allocateCredits(100,weights),RangeError);
});
test('the local check verifies every bounded vector output and detects corruption',()=>{
 assert.equal(LOCAL_VECTOR_SIZE,2048);const {left,right}=makeVectorInputs();
 const result=referenceVectorSum(left,right);assert.deepEqual(validateVectorSum(result,left,right),{ok:true,checked:2048,mismatches:0});
 result[103]+=1;result[107]=NaN;assert.deepEqual(validateVectorSum(result,left,right),{ok:false,checked:2048,mismatches:2});
 assert.throws(()=>validateVectorSum(result.subarray(1),left,right),RangeError);
});
test('the local arithmetic workload cannot exceed the declared array bound',()=>{
 for(const size of [0,-1,1.5,MAX_VECTOR_SIZE+1,Infinity])assert.throws(()=>makeVectorInputs(size),RangeError);
 assert.equal(makeVectorInputs(MAX_VECTOR_SIZE).left.byteLength,16384);
});
