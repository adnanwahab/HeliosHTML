// Illustrative allocation and a strictly bounded local arithmetic check.
// These functions do not schedule remote work or measure cloud capacity.
export const LOCAL_VECTOR_SIZE=2048;
export const MAX_VECTOR_SIZE=4096;
export function allocateCredits(budget,weights){
 if(!Number.isInteger(budget)||budget<0||budget>10000)throw new RangeError('Use an integer model budget between 0 and 10000.');
 if(!Array.isArray(weights)||!weights.length||weights.length>16||weights.some(weight=>!Number.isInteger(weight)||weight<0||weight>100))throw new RangeError('Use between 1 and 16 integer weights, each from 0 to 100.');
 const totalWeight=weights.reduce((sum,weight)=>sum+weight,0);
 if(!totalWeight)return{shares:weights.map(()=>0),unallocated:budget};
 const exact=weights.map(weight=>budget*weight/totalWeight),shares=exact.map(Math.floor);
 let remainder=budget-shares.reduce((sum,value)=>sum+value,0);
 const order=exact.map((value,index)=>({index,fraction:value-shares[index]})).sort((a,b)=>b.fraction-a.fraction||a.index-b.index);
 for(let i=0;i<remainder;i++)shares[order[i].index]++;
 return{shares,unallocated:0};
}
export function makeVectorInputs(length=LOCAL_VECTOR_SIZE){
 if(!Number.isInteger(length)||length<1||length>MAX_VECTOR_SIZE)throw new RangeError('The local check supports 1 to 4096 elements.');
 const left=new Float32Array(length),right=new Float32Array(length);
 for(let i=0;i<length;i++){left[i]=i%97;right[i]=(length-i)%53;}
 return{left,right};
}
function checkVectors(left,right){
 if(!(left instanceof Float32Array)||!(right instanceof Float32Array)||!left.length||left.length>MAX_VECTOR_SIZE||left.length!==right.length)throw new RangeError('Use matching bounded Float32Array inputs.');
}
export function referenceVectorSum(left,right){
 checkVectors(left,right);const output=new Float32Array(left.length);
 for(let i=0;i<left.length;i++)output[i]=left[i]+right[i];
 return output;
}
export function validateVectorSum(actual,left,right){
 checkVectors(left,right);
 if(!(actual instanceof Float32Array)||actual.length!==left.length)throw new RangeError('Every local output must be present for validation.');
 let mismatches=0;
 for(let i=0;i<actual.length;i++)if(!Number.isFinite(actual[i])||actual[i]!==Math.fround(left[i]+right[i]))mismatches++;
 return{ok:mismatches===0,checked:actual.length,mismatches};
}
