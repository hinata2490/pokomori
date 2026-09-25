// 合体対戦パズル：ルールとAI（ゲーム本体とシミュレーションで共用）
(function(root){
'use strict';
const N=6, SZ=N*N;
const EMPTY=0, IMP=20, STONE=21, CHEST=22, CRACK=23, MAXT=8;
const isImp=v=>v===IMP||v===CRACK;
const NB=[];for(let i=0;i<SZ;i++){const r=i/N|0,c=i%N,a=[];if(r>0)a.push(i-N);if(r<N-1)a.push(i+N);if(c>0)a.push(i-1);if(c<N-1)a.push(i+1);NB.push(a)}

// 1ターンの合体で相手に送る「おじゃま」の量（合体してできたコマの段で決まる）
const CONF={w:[.5,.3,.15,.05],ramp:30,rampMax:.8,feverStart:60,feverEvery:3,feverHard:90,dropMax:3,jump5:1,hits:2,lookK:.6,soloA:.32,soloB:.008,soloBonus:15,need:{1:3,2:3,3:3,4:3,5:2,6:2,7:2,8:3},atk:{2:0,3:1,4:2,5:3,6:5,7:7,8:10}};
const ATK=CONF.atk;
const SCORE={2:3,3:10,4:30,5:90,6:270,7:800,8:2400};

function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function pieceFrom(r,i,r2){const w=CONF.w;let t=1,acc=0;for(let k=0;k<w.length;k++){acc+=w[k];if(r<acc){t=k+1;break}t=k+1}
  if(r2<Math.min(CONF.rampMax,i/CONF.ramp))t++;return Math.min(t,6)}

function newPlayer(){return{b:new Int8Array(SZ),hold:1,pending:0,incoming:[],score:0,alive:true,maxT:1,lastAtk:0}}
function newGame(seed){
  const R=rng(seed);
  // キャラの順番は専用の乱数で作る（イタズラの動きに左右されない＝きょうのおだいは全員同じ順）
  return{seed,R,QR:rng(seed*31+7),queue:[],qi:0,turn:0,P:[newPlayer(),newPlayer()],over:false,winner:-1,log:[]};
}
// 2人とも同じ順番でコマが来る（読み合いと公平さのため）
function peek(g,k){while(g.queue.length<=g.qi+k)g.queue.push(pieceFrom(g.QR(),g.queue.length,g.QR()));return g.queue[g.qi+k]}

function flood(b,start,t){
  const seen=new Uint8Array(SZ),st=[start],out=[];seen[start]=1;
  while(st.length){const i=st.pop();out.push(i);for(const j of NB[i])if(!seen[j]&&b[j]===t){seen[j]=1;st.push(j)}}
  return out;
}
// idxに置いたものを起点に合体を解決。結果 {atk, score, merges:[{t,cells,to}]}
function resolve(b,idx,res){
  let t=b[idx],chain=0;
  while(t!==EMPTY&&!isImp(t)){
    const comp=flood(b,idx,t);
    const need=(CONF.need&&CONF.need[t])||3;
    if(comp.length<need)break;
    chain++;
    for(const c of comp)b[c]=EMPTY;
    let to;
    if(t===MAXT||t===CHEST){to=EMPTY}
    else if(t===STONE){to=CHEST}
    else to=Math.min(MAXT,t+(CONF.jump5&&comp.length>=need+2?2:1)); // 必要数より2つ多くまとめると2段とび
    b[idx]=to;
    const extra=comp.length-need;
    let atk=0,sc=0;
    if(t===MAXT){atk=9;sc=8000}
    else if(t===CHEST){atk=6;sc=1500}
    else if(t===STONE){atk=1;sc=120}
    else{atk=CONF.atk[to];sc=SCORE[to]}
    atk+=extra+(chain>=2?chain-1:0);
    sc=Math.round(sc*(1+.5*extra)*(chain));
    // 合体したマスの上下左右にいるイタズラは壊れて消える
    const broke=[];
    const hit=new Set();for(const c of comp)for(const j of NB[c])if(isImp(b[j]))hit.add(j);
    const cracked=[];
    for(const j of hit){if(CONF.hits===1||b[j]===CRACK){b[j]=EMPTY;broke.push(j)}else{b[j]=CRACK;cracked.push(j)}}
    if(res.cracked)res.cracked.push(...cracked);
    if(broke.length){sc+=broke.length*20}
    res.atk+=atk;res.score+=sc;res.merges.push({t,cells:comp,to,at:idx,broke,cracked});
    if(res.broke)res.broke.push(...broke);
    if(to===EMPTY)break;
    t=to;
  }
  return res;
}
function empties(b){const a=[];for(let i=0;i<SZ;i++)if(b[i]===EMPTY)a.push(i);return a}
function freeNb(b,i){let n=0;for(const j of NB[i])if(b[j]===EMPTY)n++;return n}

// 置いた直後に、動けなくなったおじゃまは石になる（置いて囲む＝対応の手）
function petrify(b,res){
  for(let i=0;i<SZ;i++)if(b[i]===IMP&&freeNb(b,i)===0){b[i]=STONE;res.petrified.push(i);resolve(b,i,res)}
}

// 1人ぶんの手を適用。move={cell, useHold}
function applyMove(g,pi,move){
  const p=g.P[pi];
  let cur=peek(g,0);
  const res={atk:0,score:0,merges:[],petrified:[],broke:[],cracked:[],placed:0,cell:move.cell,held:false};
  if(p.b[move.cell]!==EMPTY)throw new Error('occupied');
  if(move.useHold){
    const h=p.hold;p.hold=cur;res.held=true;
    cur=h; // 取り置きは最初から1つ入っている（入れ替えるだけ）
  }
  p.b[move.cell]=cur;res.placed=cur;
  resolve(p.b,move.cell,res);
  p.score+=res.score;
  for(const m of res.merges)if(m.to>=1&&m.to<=MAXT&&m.to>p.maxT)p.maxT=m.to;
  return res;
}

// 自分の攻撃で、自分に来るイタズラを先に消す。予告済み（見えている）分から
function cancelOwn(p,x,res){
  let c=0;
  while(x>0&&p.incoming.length){const cell=p.incoming.pop();if(res)(res.canceled=res.canceled||[]).push(cell);x--;c++}
  const d=Math.min(p.pending,x);p.pending-=d;x-=d;
  if(res)res.cancel=(res.cancel||0)+c+d;
  return x;
}
// ターンの後半：おじゃまの相殺・送信・着地・移動
const DROP_MAX=3;
function endTurn(g,res){
  const [a,b]=[res[0].atk,res[1].atk];
  const P=g.P,R=g.R;
  // 自分の攻撃で、届く予定のおじゃまを先に消す（相殺）
  // 対戦では、予告が出たイタズラは必ず落ちる（まだ予告前の分だけ相殺できる）
  const out=[a,b].map((x,i)=>{const d=Math.min(P[i].pending,x);P[i].pending-=d;res[i].cancel=d;res[i].sent=x-d;return x-d});
  P[0].pending+=out[1];P[1].pending+=out[0];
  P[0].lastAtk=a;P[1].lastAtk=b;
  g.turn++;
  // 終盤は両者に自然におじゃまが増える（必ず決着させる）
  if(g.turn>=CONF.feverStart&&g.turn%CONF.feverEvery===0){P[0].pending++;P[1].pending++}
  if(g.turn>=CONF.feverHard){P[0].pending++;P[1].pending++}
  const ev=[{drops:[],moves:[],petrified:[]},{drops:[],moves:[],petrified:[]}];
  P.forEach((p,i)=>impPhase(g,p,ev[i]));
  g.qi++;
  // 決着：置き場所がない人は負け
  const dead=P.map(p=>empties(p.b).length===0);
  if(dead[0]||dead[1]){
    g.over=true;
    if(dead[0]&&dead[1])g.winner=P[0].score===P[1].score?-1:(P[0].score>P[1].score?0:1);
    else g.winner=dead[0]?1:0;
  }
  return ev;
}


// 予告地点に着地→前からいたイタズラが歩く→次の予告
function impPhase(g,p,e){
  const R=g.R;
  const imps=[];for(let k=0;k<SZ;k++)if(isImp(p.b[k]))imps.push(k);
  for(const c0 of p.incoming){
    let c=c0;
    if(p.b[c]!==EMPTY){const em=empties(p.b);if(!em.length)break;c=em[Math.floor(R()*em.length)]}
    p.b[c]=IMP;e.drops.push(c);
  }
  for(const k of imps){
    if(!isImp(p.b[k]))continue;const kind=p.b[k];
    const fr=NB[k].filter(j=>p.b[j]===EMPTY);
    if(!fr.length)continue;
    const j=fr[Math.floor(R()*fr.length)];p.b[j]=kind;p.b[k]=EMPTY;e.moves.push([k,j]);
  }
  p.incoming=[];
  let n=Math.min(p.pending,CONF.dropMax);
  const em=empties(p.b);
  for(;n>0&&em.length;n--){const k=Math.floor(R()*em.length);p.incoming.push(em[k]);em.splice(k,1);p.pending--}
}
// ひとりモード：時間とともにイタズラが湧く。自分の合体で相殺できる
function soloEndTurn(g,res){
  const p=g.P[0];
  const extra=cancelOwn(p,res.atk,res);if(extra>0){p.score+=extra*CONF.soloBonus;res.bonus=extra*CONF.soloBonus}
  g.turn++;
  g.pressure=(g.pressure||0)+CONF.soloA+CONF.soloB*g.turn;
  while(g.pressure>=1){p.pending++;g.pressure--}
  const e={drops:[],moves:[],petrified:[]};
  impPhase(g,p,e);
  g.qi++;
  if(empties(p.b).length===0){g.over=true;g.winner=-1}
  return e;
}

/* ------------------ AI ------------------ */
// 盤面の良さ（先読みの材料）
function evalBoard(b,pending){
  let s=0,emp=0;
  for(let i=0;i<SZ;i++){
    const t=b[i];
    if(t===EMPTY){emp++;continue}
    if(t===IMP){s-=10;continue}
    if(t===CRACK){s-=5;continue}
    if(t===STONE||t===CHEST){let same=0;for(const j of NB[i])if(b[j]===t)same++;s+=same*3;continue}
    // 同じ段が隣にいる＝次の合体の準備
    let same=0,emptyNb=0;
    for(const j of NB[i]){if(b[j]===t)same++;else if(b[j]===EMPTY)emptyNb++}
    s+=same*(2+t*(CONF.tw||1.2));
    if(same&&emptyNb)s+=2+t;
    if(!emptyNb&&!same)s-=2+t*.8; // 閉じ込められて合体できないコマ
  }
  s+=emp*5.5;
  if(emp<8)s-=(8-emp)*(8-emp)*3;
  s-=pending*4;
  return s;
}
function options(g,pi){
  const p=g.P[pi],e=empties(p.b),opts=[];
  for(const c of e){opts.push({cell:c,useHold:false});opts.push({cell:c,useHold:true})}
  return opts;
}
function simMove(g,pi,m){
  const p=g.P[pi];
  const b=p.b.slice();
  let cur=peek(g,0),hold=p.hold,nextOff=1;
  if(m.useHold){const h=hold;hold=cur;cur=h}
  b[m.cell]=cur;
  const res={atk:0,score:0,merges:[],petrified:[]};
  resolve(b,m.cell,res);
  return{b,hold,res,nextOff};
}
const AI={
  random(g,pi){const e=empties(g.P[pi].b);return{cell:e[Math.floor(Math.random()*e.length)],useHold:false}},
  greedy(g,pi,opt){
    const p=g.P[pi],W=(opt&&opt.atkW)||14;
    let best=null,bv=-1e9;
    for(const m of options(g,pi)){
      const s=simMove(g,pi,m);
      const v=evalBoard(s.b,Math.max(0,p.pending+p.incoming.length-s.res.atk))+s.res.atk*W+s.res.score*.01+(Math.random()*.5);
      if(v>bv){bv=v;best=m}
    }
    return best;
  },
  // 次のコマまで読む
  look(g,pi,opt){
    const p=g.P[pi],W=(opt&&opt.atkW)||14;
    const cands=options(g,pi).map(m=>{const s=simMove(g,pi,m);const v=evalBoard(s.b,Math.max(0,p.pending+p.incoming.length-s.res.atk))+s.res.atk*W+s.res.score*.01;return{m,s,v}});
    cands.sort((a,b)=>b.v-a.v);
    const top=cands.slice(0,(opt&&opt.width)||10);
    let best=top[0].m,bv=-1e9;
    for(const c of top){
      const nb=c.s.b,nx=peek(g,c.s.nextOff);
      let b2=-1e9;
      const e=empties(nb);
      if(!e.length){b2=-5000}
      for(const cell of e){
        for(const useHold of [false,true]){
          const bb=nb.slice();let piece=nx;
          if(useHold){piece=c.s.hold}
          bb[cell]=piece;const r={atk:0,score:0,merges:[],petrified:[]};resolve(bb,cell,r);
          const v=evalBoard(bb,Math.max(0,p.pending+p.incoming.length-c.s.res.atk-r.atk))+r.atk*W+r.score*.01;
          if(v>b2)b2=v;
        }
      }
      const base=evalBoard(nb,Math.max(0,p.pending+p.incoming.length-c.s.res.atk));
      const tot=c.v+(CONF.lookK)*(b2-base)+Math.random()*.5;
      if(tot>bv){bv=tot;best=c.m}
    }
    return best;
  }
};

function playSolo(seed,bot,maxTurns=600){
  const g=newGame(seed);
  while(!g.over&&g.turn<maxTurns){const m=AI[bot](g,0);const r=applyMove(g,0,m);soloEndTurn(g,r)}
  return{turns:g.turn,score:g.P[0].score,maxT:g.P[0].maxT};
}
function playMatch(seed,botA,botB,maxTurns=200){
  const g=newGame(seed);
  while(!g.over&&g.turn<maxTurns){
    const ms=[AI[botA](g,0),AI[botB](g,1)];
    const res=[applyMove(g,0,ms[0]),applyMove(g,1,ms[1])];
    endTurn(g,res);
  }
  if(!g.over){g.winner=g.P[0].score===g.P[1].score?-1:(g.P[0].score>g.P[1].score?0:1)}
  return{winner:g.winner,turns:g.turn,s:[g.P[0].score,g.P[1].score],maxT:[g.P[0].maxT,g.P[1].maxT]};
}

root.Core={CONF,N,SZ,EMPTY,IMP,CRACK,isImp,STONE,CHEST,MAXT,NB,ATK,SCORE,newGame,peek,applyMove,endTurn,soloEndTurn,playSolo,resolve,empties,flood,AI,playMatch,evalBoard,DROP_MAX};
})(typeof window!=='undefined'?window:globalThis);
