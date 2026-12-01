// Copyright © 2026 Christopher Snow
// Exact binary representation fixtures; no CPU execution or host floating arithmetic.
export function decode(hex,bits){
 const width=bits===32?8:bits===64?16:0;if(!width||typeof hex!=="string"||!new RegExp(`^[0-9a-fA-F]{${width}}$`).test(hex))throw Error("invalid hexadecimal pattern");
 const raw=BigInt("0x"+hex),f=bits===32?23:52,e=bits===32?8:11,bias=bits===32?127:1023,
 fraction=raw&((1n<<BigInt(f))-1n),exponent=Number((raw>>BigInt(f))&((1n<<BigInt(e))-1n)),sign=Number(raw>>BigInt(f+e));
 let kind,coefficient=null,power=null;
 if(exponent===(1<<e)-1)kind=fraction===0n?"infinity":fraction&(1n<<BigInt(f-1))?"quiet NaN":"signaling NaN";
 else if(exponent===0){kind=fraction===0n?"zero":"subnormal";coefficient=sign?-fraction:fraction;power=1-bias-f;}
 else{kind="normal";coefficient=(sign?-1n:1n)*((1n<<BigInt(f))+fraction);power=exponent-bias-f;}
 return {sign,exponent,fraction,kind,coefficient,power};
}
// exact halfway neighbor selection for adjacent finite same-sign values
export function halfway(lowerMagnitude,nextMagnitude,sign,mode){
 const a=BigInt("0x"+lowerMagnitude),b=BigInt("0x"+nextMagnitude);
 if(b-a!==1n||![0,1].includes(sign)||!["rne","rtz","rdn","rup","rmm"].includes(mode))throw Error("invalid midpoint");
 const choose=mode==="rne"?(a&1n?b:a):mode==="rtz"?a:mode==="rmm"?b:mode==="rdn"?(sign?b:a):(sign?a:b);
 const signBit=1n<<BigInt(lowerMagnitude.length*4-1);return (choose|(sign?signBit:0n)).toString(16).padStart(lowerMagnitude.length,"0");
}
