export interface BracketBox {x:number;y:number;width:number;height:number}

// Conexões locais: usa o vão mais próximo entre cartões intermediários,
// sem mandar todas as linhas para um trilho no topo do gráfico.
export function bracketConnection(origin:BracketBox,target:BracketBox,boxes:BracketBox[],canvasHeight:number,lane=0):string {
 const sx=origin.x+origin.width,sy=origin.y+origin.height/2,tx=target.x,ty=target.y+target.height/2
 const obstacles=boxes.filter(b=>b.x>=sx&&b.x+b.width<=tx)
 if(!obstacles.length){const mid=sx+(tx-sx)/2;return `M ${sx} ${sy} H ${mid} V ${ty} H ${tx}`}
 const padding=14,minY=90,maxY=canvasHeight-12
 const intervals=obstacles.map(b=>({start:Math.max(minY,b.y-padding),end:Math.min(maxY,b.y+b.height+padding)})).filter(b=>b.end>=b.start).sort((a,b)=>a.start-b.start)
 const merged:{start:number;end:number}[]=[]
 for(const interval of intervals){const last=merged.at(-1);if(last&&interval.start<=last.end)last.end=Math.max(last.end,interval.end);else merged.push({...interval})}
 const gaps:{start:number;end:number}[]=[];let cursor=minY
 for(const interval of merged){if(interval.start>cursor)gaps.push({start:cursor,end:interval.start});cursor=Math.max(cursor,interval.end)}
 if(cursor<maxY)gaps.push({start:cursor,end:maxY})
 const wanted=(sy+ty)/2
 const corridor=gaps.map(g=>Math.max(g.start+1,Math.min(g.end-1,wanted))).sort((a,b)=>Math.abs(a-wanted)-Math.abs(b-wanted))[0]??maxY
 const left=sx+26+lane*4,right=tx-26-lane*4
 return `M ${sx} ${sy} H ${left} V ${corridor} H ${right} V ${ty} H ${tx}`
}
