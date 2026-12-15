import { strict as assert } from 'node:assert'
import { bracketConnection,type BracketBox } from '../src/lib/bracket-routing'
const box=(x:number,y:number):BracketBox=>({x,y,width:310,height:140})
const origin=box(0,120),target=box(780,240),obstacle=box(390,200)
const path=bracketConnection(origin,target,[obstacle],900)
const moves=[...path.matchAll(/([MHV])\s+(-?[\d.]+)(?:\s+(-?[\d.]+))?/g)]
let x=0,y=0
for(const move of moves){const op=move[1],value=Number(move[2]);if(op==='M'){x=value;y=Number(move[3]);continue}const nx=op==='H'?value:x,ny=op==='V'?value:y
 const crosses=op==='H'?y>obstacle.y&&y<obstacle.y+obstacle.height&&Math.max(x,nx)>obstacle.x&&Math.min(x,nx)<obstacle.x+obstacle.width:x>obstacle.x&&x<obstacle.x+obstacle.width&&Math.max(y,ny)>obstacle.y&&Math.min(y,ny)<obstacle.y+obstacle.height
 assert.equal(crosses,false,'Linhas não atravessam o cartão da repescagem intermediária');x=nx;y=ny
}
assert.equal(x,target.x);assert.equal(y,target.y+70)
const vertical=moves.filter(m=>m[1]==='V').map(m=>Number(m[2]))
assert.ok(vertical.every(v=>v>150),'O caminho usa um vão local, sem subir ao topo do gráfico')
const adjacent=bracketConnection(box(0,100),box(390,272),[],900)
assert.equal(adjacent,'M 310 170 H 350 V 342 H 390','Ligação curta em cotovelo entre duas colunas adjacentes')
console.log('Linhas locais entre cartões, sem trilho superior e sem atravessar a repescagem: OK')
