/* Sổ thật – community roll-up. Pure functions, same code runs in the app and the daily server job.
   Input: one summary row per consenting person (no names). Day numbers are integers (days since 1970-01-01, UTC). */
(function(root){
const MIN_N=20, SMALL=5;
function rollup(rows,today){
  const R={n:rows.length,today};
  const active=r=>today-r.last_day<=14;
  R.active14=rows.filter(active).length;
  R.staked=rows.reduce((a,r)=>a+(r.staked||0),0);
  R.net=rows.reduce((a,r)=>a+(r.net||0),0);
  R.exp=rows.reduce((a,r)=>a+(r.exp||0),0);
  const withBets=rows.filter(r=>r.staked>0);
  R.losing={num:withBets.filter(r=>r.net<0).length,den:withBets.length};
  // days bet in last 28 days: first vs latest check, only if ≥28 days apart
  const d28=rows.filter(r=>r.d28_first!=null&&r.d28_last!=null&&r.d28_last_day-r.d28_first_day>=28);
  R.d28={den:d28.length,first:d28.length?d28.reduce((a,r)=>a+r.d28_first,0)/d28.length:null,last:d28.length?d28.reduce((a,r)=>a+r.d28_last,0)/d28.length:null};
  // PGSI change: two scores ≥28 days apart
  const pg=rows.filter(r=>r.pgsi_first!=null&&r.pgsi_last!=null&&r.pgsi_last_day-r.pgsi_first_day>=28);
  R.pgsiImproved={num:pg.filter(r=>r.pgsi_last<r.pgsi_first).length,den:pg.length};
  const pg8=pg.filter(r=>r.pgsi_first>=8);
  R.leftProblem={num:pg8.filter(r=>r.pgsi_last<8).length,den:pg8.length};
  // 28 days without betting: known only for people still logging (active14) who started ≥28 days ago
  const elig=rows.filter(r=>today-r.start_day>=28);
  const known=elig.filter(active);
  const abst=known.filter(r=>r.last_bet_day==null||today-r.last_bet_day>=28).length;
  R.abstinent={num:abst,known:known.length,unknown:elig.length-known.length,den:elig.length};
  // retention: of people who started ≥X days ago, how many logged on or after day X
  R.retention=[30,90,180].map(x=>{const c=rows.filter(r=>today-r.start_day>=x);return{x,num:c.filter(r=>r.last_day-r.start_day>=x).length,den:c.length}});
  return R;
}
const show=(num,den)=>den<MIN_N?null:(num>0&&num<SMALL?'<'+SMALL:num);
const rate=(num,den)=>den<MIN_N||(num>0&&num<SMALL)?null:num/den;
/* clearly-labelled sample rows for testing the report; never mixed with real rows */
function sampleRows(n,today,seed){let s=seed||1;const R=()=>{s=(s*16807)%2147483647;return s/2147483647};const ri=(a,b)=>a+Math.floor(R()*(b-a+1));
  return Array.from({length:n},()=>{const start=today-ri(10,200),stay=R()<.55?today-start:ri(3,Math.max(3,today-start));const last=start+stay;const staked=ri(5,400)*100000,exp=-Math.round(staked*.03),net=exp+Math.round((R()-.5)*staked*.25);
    const p0=ri(6,22),dur=last-start,p1=dur>=28&&R()<.7?Math.max(0,p0-ri(-2,12)):null,d0=ri(6,26),d1=p1!=null?Math.max(0,d0-ri(-2,22)):null,lastBet=R()<.4?null:last-ri(0,Math.min(60,dur));
    return{sample:true,start_day:start,last_day:last,staked,net,exp,pgsi_first:p0,pgsi_first_day:start,pgsi_last:p1,pgsi_last_day:p1!=null?last:null,d28_first:d0,d28_first_day:start,d28_last:d1,d28_last_day:d1!=null?last:null,last_bet_day:lastBet}})}
root.SoThatStats={rollup,show,rate,sampleRows,MIN_N,SMALL};
})(typeof window!=='undefined'?window:globalThis);
