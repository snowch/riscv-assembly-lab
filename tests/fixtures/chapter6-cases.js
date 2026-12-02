// Copyright © 2026 Christopher Snow
// Architect-specified predictions; runtime tests independently observe them.
export const doubling=[[21,42],[0,0],[-7,-14],[99,198],["9223372036854775807",-2],["-9223372036854775808",0]];
export const triple=[[5,15],[-2,-6],[0,0],[9,27]];
export const relocation=[[0,0],[8,-1],[2040,99],[2048,7],[4096,-23]];
export const decrement=[[0,-1],[1,0],[-3,-4],[2147483647,2147483646],[-2147483648,-2147483649]];
export const scratch=[[8,0,0],[16,-3,-6],[32,15,30],[64,99,198]];
export const script=[["0x12000",-1],["0x14000",0],["0x16000",99]];
export const mixed=[[7,5,15],[0,0,3],[-4,2,1],[13,13,29],[100,-5,98],[-100,-20,-117],[123456,654321,777780]];
export const exported=[[9,4,18],[0,0,5],[-3,2,4],[11,12,28]];
export const countedLoop=[[0,3,0,3,0],[1,7,7,14,7],[5,2,10,12,10],[12,4,48,52,48],[1000,1,1000,1001,1000]];
export const countedSum=[[0,0,0],[1,1,0],[5,15,10],[12,78,66],[1000,500500,499500]];
