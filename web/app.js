(function(){
const api=window.DT_API,L=window.DT_LOGIC,S=window.DT_STORE,CUR=['TRY','USD','EUR'],SYM={TRY:'₺',USD:'$',EUR:'€'};
const ICON=(window.DT_ICON||'icons/icon-192.png');
const st={lang:S.get('dt_lang')||((navigator.language||'').toLowerCase().startsWith('tr')?'tr':'en'),warn:+(S.get('dt_warn')||7),view:'home',q:'',me:null,data:null,rep:{kind:'monthly',at:L.today()},authMode:'login',msg:''};
const t=(k,v)=>{let s=(DT_I18N[st.lang]||{})[k]??DT_I18N.en[k]??k;if(v){for(const a in v)s=s.replace('{'+a+'}',v[a]);s=s.replace('(s)',v.n==1?'':'s');}return s;};
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const loc=()=>st.lang==='tr'?'tr-TR':'en-GB';
const money=(n,c)=>new Intl.NumberFormat(loc(),{style:'currency',currency:c,currencyDisplay:'narrowSymbol',minimumFractionDigits:2}).format(n);
const fdate=s=>s?s.split('-').reverse().join('.'):'';
const mon=s=>L.parse(s).toLocaleDateString(loc(),{month:'short'});
const bankName=n=>n==='Others'?t('Others'):n;
const can={add:()=>['admin','user'].includes(st.me.role),pay:()=>['admin','user'].includes(st.me.role),edit:()=>st.me.role==='admin'};
const $=q=>document.querySelector(q);
const svg=p=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC={pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',book:'<path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M4 17a3 3 0 0 1 3-3h12M8 8h7"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',checks:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 11h7M6 14h4M17 14h1"/>',loans:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8 14h3M14 14h2"/>',taxes:'<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',paid:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',reports:'<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',plus:'<path d="M12 5v14M5 12h14"/>',left:'<path d="M15 6l-6 6 6 6"/>',right:'<path d="M9 6l6 6-6 6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',xl:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 13l5 5M14 13l-5 5"/>'};

/* ---------- derived data ---------- */
const pd=r=>L.payDay(r.due_date);
const movedNote=r=>pd(r)!==r.due_date?t('movedFrom',{d:fdate(r.due_date),w:L.parse(r.due_date).toLocaleDateString(loc(),{weekday:'long'})}):'';
const openChecks=()=>st.data.checks.filter(c=>!c.paid_on).sort((a,b)=>pd(a).localeCompare(pd(b)));
const kindOf=l=>l.section==='tax'?'tax':'loan';
const openInst=()=>st.data.loans.filter(l=>l.remaining>0).sort((a,b)=>pd(a).localeCompare(pd(b)));
const openLoans=()=>openInst().filter(l=>kindOf(l)==='loan');
const openTaxes=()=>openInst().filter(l=>kindOf(l)==='tax');
function totals(){const r={};CUR.forEach(c=>r[c]={check:0,loan:0,tax:0});openChecks().forEach(c=>r[c.currency].check+=+c.amount);openInst().forEach(l=>r[l.currency][kindOf(l)]+=l.amount*l.remaining);return r;}
const amounts=(o)=>{const a=CUR.filter(c=>Math.abs(o[c])>0.004).map(c=>money(o[c],c));return a;};
const urgency=d=>{const n=L.diff(d,L.today());return{n,near:n<=st.warn,late:n<0};};
const whenText=d=>{const{n}=urgency(d);return n<0?t('overdue',{n:-n}):n===0?t('today'):n===1?t('tomorrow'):t('daysLeft',{n});};
const paidList=()=>{const lo=Object.fromEntries(st.data.loans.map(l=>[l.id,l]));
  const a=st.data.checks.filter(c=>c.paid_on).map(c=>({kind:'check',id:c.id,rec:c,paid_on:c.paid_on,due_date:c.due_date,amount:+c.amount,currency:c.currency}));
  const b=st.data.payments.filter(p=>lo[p.loan_id]).map(p=>({kind:kindOf(lo[p.loan_id]),id:p.id,rec:lo[p.loan_id],paid_on:p.paid_on,due_date:p.due_date,amount:+p.amount,currency:lo[p.loan_id].currency}));
  return[...a,...b].sort((x,y)=>y.paid_on.localeCompare(x.paid_on));};
const checkTitle=c=>c.payee||c.check_no;
const loanTitle=l=>l.section==='tax'?t('tx_'+l.loan_type):t(l.loan_type==='other'?'other':l.loan_type);

/* ---------- rendering ---------- */
const delays=c=>{try{return JSON.parse(c.delay_log||'[]')}catch(e){return[]}};
const delayNote=c=>{const d=delays(c);return d.length?t('delayedNote',{n:d.length,d:fdate(c.original_date||d[0].from)}):'';};
function rowCheck(c){const u=urgency(pd(c)),dt=L.parse(pd(c)),mv=movedNote(c),dn=delayNote(c);
  return `<div class="row${u.near?' near':''}" data-row="check:${c.id}"><div class="cal is-check"><b>${dt.getDate()}</b><span>${esc(mon(pd(c)))}</span></div>
  <div class="mid" data-act="open" data-k="check" data-id="${c.id}" role="button" tabindex="0"><strong>${esc(checkTitle(c))}</strong><small>${t('check')} ${esc(c.check_no)} · ${esc(bankName(c.bank))}</small>${c.owner?`<small>${t('ownerShort')}: ${esc(c.owner)}</small>`:''}<small class="when">${esc(whenText(pd(c)))}</small>${mv?`<small>${esc(mv)}</small>`:''}${dn?`<small class="delay">${esc(dn)}</small>`:''}</div>
  <div class="end"><span class="amt">${money(c.amount,c.currency)}</span>${can.pay()?`<button class="pay" data-act="pay" data-k="check" data-id="${c.id}">${t('payBtn')}</button>`:''}</div></div>`;}
function rowLoan(l){const u=urgency(pd(l)),dt=L.parse(pd(l)),mv=movedNote(l);
  return `<div class="row${u.near?' near':''}" data-row="loan:${l.id}"><div class="cal is-${kindOf(l)}"><b>${dt.getDate()}</b><span>${esc(mon(pd(l)))}</span></div>
  <div class="mid" data-act="open" data-k="${kindOf(l)}" data-id="${l.id}" role="button" tabindex="0"><strong>${esc(loanTitle(l))}</strong><small>${esc(bankName(l.bank))} · ${t('installmentsLeft',{n:l.remaining})}</small><small class="when">${esc(whenText(pd(l)))}</small>${mv?`<small>${esc(mv)}</small>`:''}</div>
  <div class="end"><span class="amt">${money(l.amount,l.currency)}</span>${can.pay()?`<button class="pay" data-act="pay" data-k="${kindOf(l)}" data-id="${l.id}">${t('payBtn')}</button>`:''}</div></div>`;}
function rowPaid(p){const dt=L.parse(p.paid_on),r=p.rec;
  return `<div class="row"><div class="cal is-${p.kind}"><b>${dt.getDate()}</b><span>${esc(mon(p.paid_on))}</span></div>
  <div class="mid" data-act="openpaid" data-k="${p.kind}" data-id="${p.id}" role="button" tabindex="0"><strong>${esc(p.kind==='check'?checkTitle(r):loanTitle(r))}</strong><small>${p.kind==='check'?t('check')+' '+esc(r.check_no):t(p.kind)} · ${esc(bankName(r.bank))}</small></div>
  <div class="end"><span class="amt">${money(p.amount,p.currency)}</span></div></div>`;}
const match=(o,extra)=>{const q=st.q.trim().toLocaleLowerCase('tr');if(!q)return true;return[o.check_no,o.owner,o.payee,o.bank,o.given_bank,o.note,bankName(o.bank),extra].join(' ').toLocaleLowerCase('tr').includes(q);};
function hero(){const T=totals();const tot={},chk={},ln={},tx={};CUR.forEach(c=>{tot[c]=T[c].check+T[c].loan+T[c].tax;chk[c]=T[c].check;ln[c]=T[c].loan;tx[c]=T[c].tax;});
  const a=amounts(tot),line=o=>amounts(o).join('<br>')||'—';
  const dates=[...openChecks().map(pd),...openInst().map(pd)];
  const late=dates.filter(d=>urgency(d).late).length,soon=dates.filter(d=>{const u=urgency(d);return u.near&&!u.late;}).length;
  const al=[soon?t('dueSoonCount',{n:soon,d:st.warn}):'',late?t('overdueCount',{n:late}):''].filter(Boolean).join(' · ');
  return `<section class="hero" aria-label="${t('totalDebt')}"><div><h2>${t('totalDebt')}</h2><div class="big">${a.length?a.map(x=>`<b>${x}</b>`).join(''):`<b>${t('noDebt')}</b>`}</div></div>
  <div class="split"><div><h3>${t('checkDebt')}</h3><p>${line(chk)}</p></div><div><h3>${t('loanDebt')}</h3><p>${line(ln)}</p></div><div><h3>${t('taxDebt')}</h3><p>${line(tx)}</p></div></div>${al?`<div class="alert">${esc(al)}</div>`:''}</section>`;}
const addBtn=(k,l)=>can.add()?`<button class="fab" data-act="new" data-k="${k}">${svg(IC.plus)}${t(l)}</button>`:'';
function vHome(){const it=[...openChecks().map(c=>({d:pd(c),h:rowCheck(c)})),...openInst().map(l=>({d:pd(l),h:rowLoan(l)}))].sort((a,b)=>a.d.localeCompare(b.d));
  return hero()+(can.add()?`<div class="addrow">${addBtn('check','shCheck')}${addBtn('loan','shLoan')}${addBtn('tax','shTax')}</div>`:'')+`<div class="sec"><h2>${t('upcoming')}</h2></div>`+(it.length?`<div class="list">${it.slice(0,30).map(x=>x.h).join('')}</div>`:`<div class="list"><div class="empty">${t('emptyUp')}</div></div>`);}
function sumLine(list,f){const o={};CUR.forEach(c=>o[c]=0);list.forEach(x=>o[x.currency]+=f(x));return amounts(o).join(' · ');}
/* ---------- Cheque books (çek karnesi) ---------- */
const snum=v=>{const d=String(v??'').replace(/\D/g,'');return d?parseInt(d,10):NaN;};
const books=()=>(st.data.books||[]).slice().sort((a,b)=>a.bank.localeCompare(b.bank,'tr')||snum(a.first)-snum(b.first));
const voided=b=>{try{return JSON.parse(b.voided||'[]')}catch(e){return[]}};
const padS=(n,b)=>String(n).padStart(String(b.first).length,'0');
const usedSet=bank=>new Set(st.data.checks.filter(c=>c.bank===bank).map(c=>snum(c.check_no)).filter(n=>!isNaN(n)));
function bookInfo(b){const used=usedSet(b.bank),vo=new Set(voided(b)),f=snum(b.first),l=snum(b.last),all=[],un=[];
  for(let n=f;n<=l&&all.length<2000;n++){all.push(n);if(!used.has(n)&&!vo.has(n))un.push(n);}
  return{all,unused:un,used:all.filter(n=>used.has(n)).length,voided:all.filter(n=>vo.has(n)&&!used.has(n)).length};}
const unusedFor=bank=>books().filter(b=>b.bank===bank).flatMap(b=>bookInfo(b).unused.map(n=>padS(n,b)));
function vBooks(){const list=books();
  const card=b=>{const i=bookInfo(b),pct=x=>(100*x/Math.max(1,i.all.length)).toFixed(1)+'%';const vo=new Set(voided(b)),used=usedSet(b.bank),paidN=new Set(st.data.checks.filter(c=>c.bank===b.bank&&c.paid_on).map(c=>snum(c.check_no)));
    const chips=i.all.map(n=>used.has(n)?`<button class="chip${paidN.has(n)?' paid':''}" data-act="usedserial" data-id="${b.id}" data-n="${n}" title="${t(paidN.has(n)?'payBtn':'usedPages')}">${paidN.has(n)?'✓ ':''}${padS(n,b)}</button>`:`<button class="chip ${vo.has(n)?'void':'free'}" data-act="serial" data-id="${b.id}" data-n="${n}">${padS(n,b)}</button>`).join('');
    return `<section class="book"><header><div><h3>${esc(bankName(b.bank))}</h3>${b.owner?`<p class="bowner">${t('ownerShort')}: <b>${esc(b.owner)}</b></p>`:''}<p>${t('serialRange',{a:esc(b.first),b:esc(b.last),n:i.all.length})}${b.received_on?' · '+t('receivedOn')+' '+fdate(b.received_on):''}</p>${b.note?`<p>${esc(b.note)}</p>`:''}</div>${can.edit()?`<div class="bk-act"><button class="iconbtn" data-act="editbook" data-id="${b.id}" aria-label="${t('edit')}">${svg(IC.pen)}</button><button class="iconbtn" data-act="delbook" data-id="${b.id}" aria-label="${t('delete')}">${svg(IC.x)}</button></div>`:''}</header>
    <div class="bar" role="img" aria-label="${t('bookStats',{u:i.used,v:i.voided,f:i.unused.length})}"><i class="u" style="width:${pct(i.used)}"></i><i class="v" style="width:${pct(i.voided)}"></i></div>
    <p class="stats"><span><b>${i.unused.length}</b> ${t('unusedPages')}</span><span>${i.used} ${t('usedPages')}</span>${i.voided?`<span>${i.voided} ${t('voidPages')}</span>`:''}</p>
    ${i.unused.length===0&&!i.voided?`<p class="hint">${t('bookFull')}</p>`:''}<div class="chips">${chips}</div></section>`;};
  return `<div class="sec"><h2>${t('chequeBooks')}</h2><button class="btn ghost small" data-act="nav" data-k="checks">${t('checks')}</button></div><p class="hint">${t('booksHelp')}</p><p class="legend"><span class="chip free">${t('unusedPages')}</span><span class="chip">${t('usedPages')}</span><span class="chip paid">✓ ${t('payBtn')}</span><span class="chip void">${t('voidPages')}</span></p>${can.add()?`<button class="fab" data-act="newbook">${svg(IC.plus)}${t('addBook')}</button>`:''}`+
    (list.length?list.map(card).join(''):`<div class="list"><div class="empty">${t('emptyBooks')}</div></div>`);}
function bookForm(bk){const ed=!!bk;bk=bk||{bank:'',received_on:L.today(),pages:'',first:'',last:'',owner:'',note:''};
  const owners=[...new Set([...st.data.checks.map(x=>x.owner),...books().map(x=>x.owner)].filter(Boolean))].sort((a,c)=>a.localeCompare(c,'tr'));
  sheet(head(t(ed?'editBook':'addBook'))+`<form id="bfrm" novalidate class="sheet" style="padding:0;max-height:none;overflow:visible;border-radius:0">
  ${fld('b_bank',t('checkBank')+' *',`<select id="b_bank">${bankOpts(bk.bank)}</select>`)}
  ${fld('b_date',t('receivedOn'),`<input id="b_date" type="date" value="${bk.received_on||''}">`)}
  ${fld('b_owner',t('owner'),`<input id="b_owner" list="b-owner-list" autocomplete="off" value="${esc(bk.owner||'')}"><datalist id="b-owner-list">${owners.map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`)}
  ${fld('b_pages',t('pagesCount')+' *',`<input id="b_pages" inputmode="numeric" autocomplete="off" value="${bk.pages||''}">`)}
  <div class="two">${fld('b_first',t('firstSerial')+' *',`<input id="b_first" inputmode="numeric" autocomplete="off" value="${esc(bk.first)}">`)}${fld('b_last',t('lastSerial')+' *',`<input id="b_last" inputmode="numeric" autocomplete="off" value="${esc(bk.last)}">`)}</div>
  <p class="hint" id="bhint"></p>${fld('b_note',t('note'),`<input id="b_note" autocomplete="off" value="${esc(bk.note||'')}">`)}
  <p class="err" id="ferr" hidden></p><button class="btn block" type="submit">${t('save')}</button></form>`);
  let lastTouched=ed;const auto=()=>{const p=parseInt($('#b_pages').value,10),f=snum($('#b_first').value);if(!lastTouched&&p>0&&!isNaN(f))$('#b_last').value=String(f+p-1).padStart($('#b_first').value.replace(/\D/g,'').length,'0');
    const l=snum($('#b_last').value);$('#bhint').textContent=!isNaN(f)&&!isNaN(l)&&l>=f?t('rangeHas',{n:l-f+1}):'';};
  $('#b_pages').oninput=auto;$('#b_first').oninput=auto;$('#b_last').oninput=()=>{lastTouched=true;auto();};
  $('#bfrm').onsubmit=e=>{e.preventDefault();document.querySelectorAll('.bad').forEach(x=>x.classList.remove('bad'));
    const bank=$('#b_bank').value,pages=parseInt($('#b_pages').value,10),first=$('#b_first').value.replace(/\D/g,''),last=$('#b_last').value.replace(/\D/g,'');
    const bad=id=>{$('#w-'+id).classList.add('bad');};
    if(!bank)bad('b_bank');if(!(pages>0))bad('b_pages');if(!first)bad('b_first');if(!last)bad('b_last');if(!bank||!(pages>0)||!first||!last)return ferr(t('errRequired'));
    const f=snum(first),l=snum(last);if(l<f){bad('b_last');return ferr(t('errRangeOrder'));}
    if(l-f+1!==pages){bad('b_pages');bad('b_last');return ferr(t('errRangePages',{n:l-f+1,p:pages}));}
    if(pages>500){bad('b_pages');return ferr(t('errRangeBig'));}
    const clash=books().find(b=>b.id!==bk.id&&b.bank===bank&&snum(b.first)<=l&&f<=snum(b.last));if(clash)return ferr(t('errRangeOverlap',{a:clash.first,b:clash.last}));
    const v={bank,pages,first,last,received_on:$('#b_date').value||'',owner:$('#b_owner').value.trim(),note:$('#b_note').value.trim()};
    run(()=>ed?api.updateBook(bk.id,v):api.addBook({...v,voided:'[]'}),t('saved'));};auto();}

function serialSheet(b,n){const vo=voided(b),isV=vo.includes(n);
  sheet(head(t('serialNo',{n:padS(n,b)}))+`<dl class="det"><dt>${t('checkBank')}</dt><dd>${esc(bankName(b.bank))}</dd>${b.owner?`<dt>${t('owner')}</dt><dd>${esc(b.owner)}</dd>`:''}<dt>${t('status')}</dt><dd class="${isV?'':'free-t'}">${t(isV?'serialIsVoid':'serialEmpty')}</dd></dl>
  ${can.add()&&!isV?`<button class="btn block" id="usenow">${t('writeCheque')}</button>`:''}
  ${can.edit()?`<div class="actions"><button class="btn ${isV?'ghost':'danger'}" id="yes">${t(isV?'restoreSerial':'voidSerial')}</button></div>`:''}`);
  const u=$('#usenow');if(u)u.onclick=()=>{closeSheet();checkForm();$('#bank').value=b.bank;$('#bank').dispatchEvent(new Event('change'));$('#check_no').value=padS(n,b);const bp=$('#book_no');if(bp)bp.value=padS(n,b);if(b.owner)$('#owner').value=b.owner;};
  const y=$('#yes');if(y)y.onclick=()=>run(()=>api.updateBook(b.id,{voided:JSON.stringify(isV?vo.filter(x=>x!==n):[...vo,n].sort((a,c)=>a-c))}),t('saved'));}

function vChecks(){const a=openChecks().filter(c=>match(c));
  return `<div class="sec"><h2>${t('checks')}</h2><span class="sum">${sumLine(openChecks(),c=>+c.amount)}</span></div><div class="addrow two-up">${addBtn('check','addCheck')}<button class="btn ghost" data-act="nav" data-k="books">${svg(IC.book)}${t('chequeBooks')}</button></div><input id="q" class="search" type="search" value="${esc(st.q)}" placeholder="${t('search')}" aria-label="${t('search')}">`+(a.length?`<div class="list">${a.map(rowCheck).join('')}</div>`:`<div class="list"><div class="empty">${t('emptyChecks')}</div></div>`);}
function vLoans(){const a=openLoans().filter(l=>match(l,loanTitle(l)));
  return `<div class="sec"><h2>${t('loans')}</h2><span class="sum">${sumLine(openLoans(),l=>l.amount*l.remaining)}</span></div>${addBtn('loan','addLoan')}<input id="q" class="search" type="search" value="${esc(st.q)}" placeholder="${t('search')}" aria-label="${t('search')}">`+(a.length?`<div class="list">${a.map(rowLoan).join('')}</div>`:`<div class="list"><div class="empty">${t('emptyLoans')}</div></div>`);}
function vTaxes(){const a=openTaxes().filter(l=>match(l,loanTitle(l)));
  return `<div class="sec"><h2>${t('taxes')}</h2><span class="sum">${sumLine(openTaxes(),l=>l.amount*l.remaining)}</span></div>${addBtn('tax','addTax')}<input id="q" class="search" type="search" value="${esc(st.q)}" placeholder="${t('search')}" aria-label="${t('search')}">`+(a.length?`<div class="list">${a.map(rowLoan).join('')}</div>`:`<div class="list"><div class="empty">${t('emptyTaxes')}</div></div>`);}
function vPaid(){const a=paidList().filter(p=>match(p.rec,p.kind!=='check'?loanTitle(p.rec):''));
  return `<div class="sec"><h2>${t('paid')}</h2><span class="sum">${sumLine(paidList(),p=>p.amount)}</span></div><input id="q" class="search" type="search" value="${esc(st.q)}" placeholder="${t('search')}" aria-label="${t('search')}">`+(a.length?`<div class="list">${a.map(rowPaid).join('')}</div>`:`<div class="list"><div class="empty">${t('emptyPaid')}</div></div>`);}
function range(){const{kind,at}=st.rep,d=L.parse(at);
  if(kind==='daily')return{from:at,to:at,label:fdate(at)};
  if(kind==='weekly'){const m=L.addDays(at,-((d.getDay()+6)%7)),s=L.addDays(m,6);return{from:m,to:s,label:fdate(m)+' – '+fdate(s)};}
  const from=L.iso(new Date(d.getFullYear(),d.getMonth(),1)),to=L.iso(new Date(d.getFullYear(),d.getMonth()+1,0));
  const lab=d.toLocaleDateString(loc(),{month:'long',year:'numeric'});return{from,to,label:lab.charAt(0).toLocaleUpperCase(loc())+lab.slice(1)};}
function moveRep(n){const{kind,at}=st.rep,d=L.parse(at);st.rep.at=kind==='daily'?L.addDays(at,n):kind==='weekly'?L.addDays(at,7*n):L.iso(new Date(d.getFullYear(),d.getMonth()+n,1));}
function repData(){const{from,to}=range(),inR=d=>d>=from&&d<=to;
  const due=[...openChecks().filter(c=>inR(pd(c))).map(c=>({kind:'check',date:pd(c),orig:c.due_date,amount:+c.amount,currency:c.currency,rec:c})),
    ...openInst().flatMap(l=>L.installments(l).filter(i=>inR(i.date)).map(i=>({kind:kindOf(l),date:i.date,orig:i.orig,amount:+l.amount,currency:l.currency,rec:l})))].sort((a,b)=>a.date.localeCompare(b.date));
  const paid=paidList().filter(p=>inR(p.paid_on));return{due,paid};}
function split(list){const z=()=>Object.fromEntries(CUR.map(c=>[c,0]));const o={check:z(),loan:z(),tax:z(),all:z(),n:{check:0,loan:0,tax:0}};
  list.forEach(x=>{o[x.kind][x.currency]+=x.amount;o.all[x.currency]+=x.amount;o.n[x.kind]++;});o.cur=CUR.filter(c=>Math.abs(o.all[c])>0.004);return o;}
function breakdown(h,list){const o=split(list),cur=o.cur.length?o.cur:['TRY'];const cell=(v,c)=>v>0.004?(Number.isInteger(Math.round(v*100)/100)?new Intl.NumberFormat(loc(),{style:'currency',currency:c,currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).format(v):money(v,c)):'—';
  const row=(lab,k,n,cls='')=>`<tr class="${cls}"><th scope="row">${lab}${n!=null?` <span>(${n})</span>`:''}</th>${cur.map(c=>`<td>${cell(o[k][c],c)}</td>`).join('')}</tr>`;
  return `<section class="bd"><h3>${h}</h3><div class="bd-scroll"><table><thead><tr><th></th>${cur.map(c=>`<th>${c==='TRY'?'TL':c}</th>`).join('')}</tr></thead><tbody>
  ${row(t('checks'),'check',o.n.check,'is-check')}${row(t('loans'),'loan',o.n.loan,'is-loan')}${row(t('taxes'),'tax',o.n.tax,'is-tax')}${row(t('total'),'all',null,'tot')}</tbody></table></div></section>`;}
function vReports(){const r=range(),{due,paid}=repData();
  const rowR=(x,paidRow)=>{const d=paidRow?x.paid_on:x.date,u=urgency(d),dt=L.parse(d),near=!paidRow&&u.near,r=x.rec,mv=!paidRow&&x.orig&&x.orig!==x.date?t('movedFrom',{d:fdate(x.orig),w:L.parse(x.orig).toLocaleDateString(loc(),{weekday:'long'})}):'';
    return `<div class="row${near?' near':''}"><div class="cal is-${x.kind}"><b>${dt.getDate()}</b><span>${esc(mon(d))}</span></div><div class="mid"><strong>${esc(x.kind==='check'?checkTitle(r):loanTitle(r))}</strong><small>${x.kind==='check'?t('check')+' '+esc(r.check_no):t(x.kind)} · ${esc(bankName(r.bank))}</small>${mv?`<small>${esc(mv)}</small>`:''}</div><div class="end"><span class="amt">${money(x.amount,x.currency)}</span></div></div>`;};
  return `<div class="sec"><h2>${t('reports')}</h2></div><div class="seg" role="group">${['daily','weekly','monthly'].map(k=>`<button data-act="repkind" data-k="${k}" aria-pressed="${st.rep.kind===k}">${t(k)}</button>`).join('')}</div>
  <div class="nav"><button class="iconbtn" data-act="repmove" data-n="-1" aria-label="‹">${svg(IC.left)}</button><b>${esc(r.label)}</b><button class="iconbtn" data-act="repmove" data-n="1" aria-label="›">${svg(IC.right)}</button></div>
  ${breakdown(t('dueInPeriod'),due)}${breakdown(t('paidInPeriod'),paid)}
  <div class="sec"><h2>${t('dueInPeriod')}</h2></div>${due.length?`<div class="list">${due.map(x=>rowR(x,false)).join('')}</div>`:`<div class="list"><div class="empty">${t('emptyReport')}</div></div>`}
  <div class="sec"><h2>${t('paidInPeriod')}</h2></div>${paid.length?`<div class="list">${paid.map(x=>rowR(x,true)).join('')}</div>`:`<div class="list"><div class="empty">${t('emptyReport')}</div></div>`}
  <button class="btn block" data-act="xlreport">${t('exportReport')}</button>`;}
function renderApp(){const V={home:vHome,books:vBooks,checks:vChecks,loans:vLoans,taxes:vTaxes,paid:vPaid,reports:vReports}[st.view]();
  const nav=[['home',IC.home],['checks',IC.checks],['loans',IC.loans],['taxes',IC.taxes],['paid',IC.paid],['reports',IC.reports]];
  const a=document.activeElement&&document.activeElement.id==='q'?document.activeElement.selectionStart:null;
  $('#app').innerHTML=`<div class="wrap"><div class="top"><img src="${ICON}" alt=""><h1>${t('appName')}</h1><button class="langbtn" data-act="lang" aria-label="${t('language')}">${st.lang==='tr'?'EN':'TR'}</button><button class="iconbtn" data-act="xlall" aria-label="${t('exportExcel')}" title="${t('exportExcel')}">${svg(IC.xl)}</button><button class="iconbtn" data-act="settings" aria-label="${t('settings')}">${svg(IC.gear)}</button></div>${api.demo?`<div class="banner">${t('demoBanner')} · ${t('role_'+st.me.role)}</div>`:''}${V}</div>
  <nav class="tabs"><div>${nav.map(([k,i])=>`<button data-act="nav" data-k="${k}" ${st.view===k||(k==='checks'&&st.view==='books')?'aria-current="page"':''}>${svg(i)}<span>${t(k)}</span></button>`).join('')}</div></nav>`;
  document.documentElement.lang=st.lang;
  if(a!==null){const q=$('#q');if(q){q.focus();try{q.setSelectionRange(a,a)}catch(e){}}}
}
function renderAuth(){const demo=api.demo;
  $('#app').innerHTML=`<div class="auth"><div class="card"><img src="${ICON}" alt=""><h1>${t('appName')}</h1>${demo?`<p>${t('demoText')}</p>${['admin','user','observer'].map(r=>`<button class="btn block ${r==='admin'?'':'ghost'}" data-act="demo" data-k="${r}">${t('role_'+r)}</button>`).join('')}<p class="hint">${t('roleHelp')}</p>`:
  `<form id="authf" class="card" style="padding:0;gap:10px"><label class="f">${t('email')}<input id="au-email" type="email" autocomplete="username" required></label><label class="f">${t('password')}<input id="au-pass" type="password" autocomplete="${st.authMode==='login'?'current-password':'new-password'}" minlength="6" required></label>${st.msg?`<p class="err">${esc(st.msg)}</p>`:''}<button class="btn block" type="submit">${t(st.authMode==='login'?'login':'signup')}</button></form><button class="link" data-act="authswap">${t(st.authMode==='login'?'toSignup':'toLogin')}</button>${st.authMode==='signup'?`<p class="hint">${t('loginHint')}</p>`:''}`}
  <button class="link" data-act="lang">${st.lang==='tr'?'English':'Türkçe'}</button></div></div>`;document.documentElement.lang=st.lang;}
function renderPending(){$('#app').innerHTML=`<div class="auth"><div class="card"><img src="${ICON}" alt=""><h1>${t('pendingTitle')}</h1><p>${t('pendingText')}</p><p>${esc(st.me.email)}</p><button class="btn block" data-act="recheck">${t('checkAgain')}</button><button class="link" data-act="signout">${t('signOut')}</button></div></div>`;}
/* ---------- PIN lock (kept on this device only) ---------- */
const PIN={key:()=>'dt_pin_'+(st.me&&st.me.id),get(){try{return st.me?JSON.parse(S.get(this.key())||'null'):null}catch(e){return null}},set(v){v?S.set(this.key(),JSON.stringify(v)):S.del(this.key())}};
async function hashPin(salt,pin){const d=new TextEncoder().encode(salt+':'+pin);
  if(window.crypto&&crypto.subtle){try{const h=await crypto.subtle.digest('SHA-256',d);return[...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');}catch(e){}}
  let h=2166136261;for(const b of d){h^=b;h=Math.imul(h,16777619)>>>0;}return 'f'+h.toString(16);}
const newSalt=()=>Array.from((window.crypto&&crypto.getRandomValues)?crypto.getRandomValues(new Uint8Array(12)):[...Array(12)].map(()=>Math.random()*256|0),b=>b.toString(16).padStart(2,'0')).join('');
let padState=null;
function pad(o){padState={...o,entered:''};let r=$('#pinroot');if(!r){r=document.createElement('div');r.id='pinroot';document.body.appendChild(r);}
  const keys=[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-pin="${n}">${n}</button>`).join('')+
    (o.forgot?`<button type="button" class="txt" data-pin="forgot">${t('forgotPin')}</button>`:o.cancel?`<button type="button" class="txt" data-pin="cancel">${t('cancel')}</button>`:'<span></span>')+
    `<button type="button" data-pin="0">0</button><button type="button" class="txt" data-pin="del" aria-label="${t('delete')}">⌫</button>`;
  r.innerHTML=`<div class="pin" role="dialog" aria-modal="true" aria-label="${esc(o.title)}"><img src="${ICON}" alt=""><h1>${esc(o.title)}</h1>${o.sub?`<p>${esc(o.sub)}</p>`:''}<div class="dots" aria-hidden="true">${'<i></i>'.repeat(4)}</div><p class="err" role="alert"></p><div class="keys">${keys}</div></div>`;document.body.style.overflow='hidden';}
function hidePad(){const r=$('#pinroot');if(r)r.remove();padState=null;if(!$('#sheet-root').innerHTML)document.body.style.overflow='';}
async function padKey(k){const p=padState;if(!p||p.busy)return;const r=$('#pinroot');
  if(k==='cancel'){hidePad();return;}if(k==='forgot'){hidePad();st.locked=false;return signOutNow();}
  if(k==='del')p.entered=p.entered.slice(0,-1);else if(p.entered.length<4)p.entered+=k;
  r.querySelectorAll('.dots i').forEach((d,i)=>d.classList.toggle('on',i<p.entered.length));
  if(p.entered.length<4)return;p.busy=true;const res=await p.onPin(p.entered);
  if(padState!==p)return;p.busy=false;p.entered='';r.querySelectorAll('.dots i').forEach(d=>d.classList.remove('on'));
  if(res){r.querySelector('.err').textContent=res;const b=r.querySelector('.pin');b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pin]');if(b)padKey(b.dataset.pin);});
document.addEventListener('keydown',e=>{if(!padState)return;if(/^[0-9]$/.test(e.key))padKey(e.key);else if(e.key==='Backspace')padKey('del');});
function showUnlock(){if(padState&&padState.unlock)return;pad({unlock:true,title:t('enterPin'),sub:st.me.email,forgot:true,onPin:async x=>{const v=PIN.get();if(!v){st.locked=false;hidePad();render();return;}
  if(await hashPin(v.salt,x)===v.hash){v.fails=0;PIN.set(v);st.locked=false;hidePad();if(st.data)render();else await refresh();return;}
  v.fails=(v.fails||0)+1;PIN.set(v);if(v.fails>=5){hidePad();st.locked=false;await signOutNow();toast(t('pinTooMany'));return;}return t('pinWrong',{n:5-v.fails});}});}
function lockNow(){if(!st.me||st.me.role==='pending'||!PIN.get())return;st.locked=true;closeSheet();render();}
function askCurrent(then){pad({title:t('currentPin'),cancel:true,onPin:async x=>{const v=PIN.get();if(v&&await hashPin(v.salt,x)===v.hash){hidePad();then();return;}return t('pinWrongShort');}});}
function setPinFlow(){pad({title:t('newPin'),sub:t('pinHelp'),cancel:true,onPin:async a=>{pad({title:t('confirmPin'),cancel:true,onPin:async b=>{
  if(a!==b){setPinFlow();setTimeout(()=>{const e=$('#pinroot .err');if(e)e.textContent=t('pinMismatch');},0);return;}
  const salt=newSalt();PIN.set({salt,hash:await hashPin(salt,a),fails:0});hidePad();toast(t('pinSaved'));settings();}});}});}
const lockAfter=()=>+(S.get('dt_lock_after')||0);
let hiddenAt=0;
window.dtHidden=()=>{if(!hiddenAt)hiddenAt=Date.now();};
// Taking a cheque photo opens the camera outside the app: that does not count as leaving.
let pickingAt=0;const photoDone=()=>{pickingAt=Date.now();setTimeout(()=>{pickingAt=0;},4000);};
window.dtShown=()=>{if(pickingAt&&Date.now()-pickingAt<15*60000){pickingAt=0;hiddenAt=0;return;}if(!hiddenAt)return;const away=Date.now()-hiddenAt;hiddenAt=0;if(away>=lockAfter()*1000)lockNow();};
document.addEventListener('visibilitychange',()=>document.visibilityState==='hidden'?window.dtHidden():window.dtShown());
async function signOutNow(){if(st.me)PIN.set(null);await api.signOut();st.me=null;st.data=null;st.view='home';st.hist=[];st.locked=false;closeSheet();hidePad();render();}

function render(){if(!st.me){hidePad();return renderAuth();}if(st.me.role==='pending')return renderPending();if(st.locked&&PIN.get()){$('#app').innerHTML='';return showUnlock();}if(st.data)renderApp();}

/* ---------- helpers ---------- */
let toastT;function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2600);}
function errMsg(e){const m=e&&e.message;const k={net:'errNet',perm:'errPerm',login:'errLogin',exists:'errExists',short:'errShort',stale:'errStale',quota:'errQuota'}[m];return k?t(k):t('errGeneric',{m});}
async function refresh(){try{st.data=await api.load();render();}catch(e){if(e.message==='login'){st.me=null;render();}else toast(errMsg(e));}}
async function run(fn,okMsg){try{await fn();closeSheet();await refresh();if(okMsg)toast(okMsg);return true;}catch(e){if(e.message==='stale'){closeSheet();await refresh();}toast(errMsg(e));return false;}}
function sheet(html){if(!$('#sheet-root').innerHTML)pushH();$('#sheet-root').innerHTML=`<div class="overlay" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;document.body.style.overflow='hidden';}
function closeSheet(){$('#sheet-root').innerHTML='';document.body.style.overflow='';}
const head=h=>`<header><h2>${h}</h2><button class="iconbtn" data-act="close" aria-label="${t('close')}">${svg(IC.x)}</button></header>`;
function confirmSheet(msg,fn,danger){sheet(`<h2>${esc(msg)}</h2><div class="actions"><button class="btn ghost" data-act="close">${t('no')}</button><button class="btn" id="yes" ${danger?'style="background:var(--danger);color:#fff"':''}>${t('yes')}</button></div>`);$('#yes').onclick=fn;}
function parseAmount(s){s=String(s).replace(/[\s₺$€]/g,'');if(!s)return NaN;const c=s.lastIndexOf(','),d=s.lastIndexOf('.');
  if(c>=0&&d>=0)s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');else if(c>=0)s=s.replace(/\./g,'').replace(',','.');else if(st.lang==='tr'&&/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
  return /^\d*\.?\d*$/.test(s)?Math.round(parseFloat(s)*100)/100:NaN;}
const fmtInput=n=>n==null?'':(st.lang==='tr'?String(n).replace('.',','):String(n));
const bankOpts=(sel,blank)=>{const list=[...st.data.banks].sort((a,b)=>(a.sort-b.sort));const names=list.map(b=>b.name);if(sel&&!names.includes(sel))list.unshift({name:sel});
  return `<option value="">${blank?'—':''}</option>`+list.map(b=>`<option value="${esc(b.name)}" ${b.name===sel?'selected':''}>${esc(bankName(b.name))}</option>`).join('');};
const curSeg=sel=>`<div class="seg" role="group" aria-label="${t('currency')}" id="cur" data-v="${sel}">${CUR.map(c=>`<button type="button" data-act="cur" data-k="${c}" aria-pressed="${c===sel}">${SYM[c]} ${c==='TRY'?'TL':c}</button>`).join('')}</div>`;
const fld=(id,lab,inner,cls='')=>`<label class="f ${cls}" id="w-${id}">${lab}${inner}</label>`;
function checkForm(c){const n=!c;c=c||{currency:'TRY',due_date:'',check_no:'',bank:'',payee:'',given_bank:'',note:''};
  sheet(head(t(n?'addCheck':'editCheck'))+`<form id="frm" novalidate class="sheet" style="padding:0;max-height:none;overflow:visible;border-radius:0">
  ${n?`<div class="scanbox"><button type="button" class="btn ghost block" data-act="scan">${svg(IC.cam)}${t('scanCheque')}</button><input type="file" id="scanfile" accept="image/*" hidden><p class="hint" id="scanst">${t('scanHelp')}</p></div>`:''}
  ${fld('due_date',t('checkDay')+' *',`<input id="due_date" type="date" value="${c.due_date}">`)}
  ${fld('amount',t('checkAmount')+' *',`<input id="amount" inputmode="decimal" autocomplete="off" value="${esc(fmtInput(c.amount))}">`)}${curSeg(c.currency)}
  ${fld('bank',t('checkBank')+' *',`<select id="bank">${bankOpts(c.bank)}</select>`)}
  <div id="bookpick"></div>
  ${fld('check_no',t('checkNo')+' *',`<input id="check_no" list="serial-list" inputmode="numeric" autocomplete="off" value="${esc(c.check_no)}"><datalist id="serial-list"></datalist>`)}
  ${fld('owner',t('owner'),`<input id="owner" list="owner-list" autocomplete="off" value="${esc(c.owner||'')}"><datalist id="owner-list">${[...new Set(st.data.checks.map(x=>x.owner).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr')).map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`)}
  ${fld('payee',t('payee')+' *',`<input id="payee" autocomplete="off" value="${esc(c.payee)}">`)}
  ${fld('given_bank',t('givenBank'),`<select id="given_bank">${bankOpts(c.given_bank,true)}</select>`)}
  ${fld('note',t('note'),`<textarea id="note" rows="2">${esc(c.note)}</textarea>`)}
  <p class="err" id="ferr" hidden></p><button class="btn block" type="submit">${t('save')}</button></form>`);
  const pick=()=>{const bank=$('#bank').value,list=unusedFor(bank),cur=$('#check_no').value;
    $('#serial-list').innerHTML=list.map(x=>`<option value="${x}">`).join('');
    $('#bookpick').innerHTML=list.length?fld('book_no',t('pickSerial',{n:list.length}),`<select id="book_no"><option value="">—</option>${list.map(x=>`<option value="${x}" ${snum(x)===snum(cur)?'selected':''}>${x}</option>`).join('')}</select>`):(bank&&books().some(b=>b.bank===bank)?`<p class="hint">${t('bookAllUsed')}</p>`:'');
    const bp=$('#book_no');if(bp)bp.onchange=()=>{if(bp.value){$('#check_no').value=bp.value;$('#w-check_no').classList.remove('bad');fillOwner();}};};
  const fillOwner=()=>{const bank=$('#bank').value,n=snum($('#check_no').value),bk=books().find(b=>b.bank===bank&&snum(b.first)<=n&&n<=snum(b.last));if(bk&&bk.owner&&!$('#owner').value.trim())$('#owner').value=bk.owner;};
  $('#check_no').addEventListener('change',fillOwner);
  $('#bank').addEventListener('change',pick);pick();
  const sf=$('#scanfile');if(sf){sf.addEventListener('cancel',photoDone);sf.addEventListener('change',photoDone);}if(sf)sf.onchange=()=>{const file=sf.files[0];sf.value='';if(file)scanInto(file,pick);};
  $('#frm').onsubmit=e=>{e.preventDefault();const v=read(['due_date','check_no','owner','bank','payee','given_bank','note'],['due_date','check_no','bank','payee']);if(!v)return;
    const dup=st.data.checks.find(x=>x.id!==c.id&&x.bank===v.bank&&snum(x.check_no)===snum(v.check_no));if(dup){$('#w-check_no').classList.add('bad');return ferr(t('errDupSerial',{p:checkTitle(dup)}));}
    run(()=>n?api.addCheck(v):api.updateCheck(c.id,v),t('saved'));};}
async function scanInto(file,pick){const stl=$('#scanst'),btn=document.querySelector('[data-act=scan]');const say=(m,bad)=>{if(stl){stl.textContent=m;stl.classList.toggle('err',!!bad);}};
  btn.disabled=true;say(t('scanCode'));
  try{const r=await DT_SCAN.scan(file,s=>say(t(s==='code'?'scanCode':'scanText')));if(!$('#frm'))return;const got=[];
    const mark=id=>{const w=$('#w-'+id);if(w){w.classList.remove('bad');w.classList.add('auto');}};
    if(r.bankName){const o=[...$('#bank').options].find(x=>x.value.toLocaleLowerCase('tr')===r.bankName.toLocaleLowerCase('tr'));
      if(o){$('#bank').value=o.value;mark('bank');got.push(bankName(o.value));pick();}else got.push(t('bankNotListed',{b:r.bankName}));}
    if(r.serial){const bk=books().find(b=>b.bank===$('#bank').value&&snum(b.first)<=snum(r.serial)&&snum(r.serial)<=snum(b.last));$('#check_no').value=bk?padS(snum(r.serial),bk):r.serial;mark('check_no');got.push(t('checkNo')+' '+$('#check_no').value);
      const bp=$('#book_no');if(bp)bp.value=[...bp.options].some(o=>o.value===$('#check_no').value)?$('#check_no').value:'';}
    const ob=books().find(b=>b.bank===$('#bank').value&&r.serial&&snum(b.first)<=snum(r.serial)&&snum(r.serial)<=snum(b.last));if(ob&&ob.owner){$('#owner').value=ob.owner;mark('owner');got.push(ob.owner);}else if(r.owner){$('#owner').value=r.owner;mark('owner');got.push(r.owner);}else if(r.taxId){$('#owner').value='VKN '+r.taxId;mark('owner');got.push('VKN '+r.taxId);}
    if(r.taxId&&r.owner&&!$('#note').value)$('#note').value='VKN/TCKN '+r.taxId;
    say(t('scanDone',{x:got.join(' · ')}));
  }catch(e){say(t(e.message==='net'?'scanNet':'scanFail'),true);}finally{if(btn)btn.disabled=false;}}

function loanForm(l,kind){kind=kind||(l?kindOf(l):'loan');const tx=kind==='tax';const n=!l;l=l||{currency:'TRY',due_date:'',loan_type:tx?'vat':'vehicle',remaining:tx?12:'',bank:'',note:''};
  const types=tx?['income','vat','corporate','sgk','withholding','mtv','other']:['vehicle','machine','commercial','other'],tl=k=>tx?t('tx_'+k):t(k);
  sheet(head(t(tx?(n?'addTax':'editTax'):(n?'addLoan':'editLoan')))+`<form id="frm" novalidate class="sheet" style="padding:0;max-height:none;overflow:visible;border-radius:0">
  ${fld('due_date',t(tx?'taxDay':'loanDay')+' *',`<input id="due_date" type="date" value="${l.due_date}">`)}
  ${fld('amount',t(tx?'taxAmount':'loanAmount')+' *',`<input id="amount" inputmode="decimal" autocomplete="off" value="${esc(fmtInput(l.amount))}">`)}${curSeg(l.currency)}
  ${fld('loan_type',t(tx?'taxType':'loanType')+' *',`<select id="loan_type">${types.map(k=>`<option value="${k}" ${k===l.loan_type?'selected':''}>${tl(k)}</option>`).join('')}</select>`)}
  ${fld('remaining',t('remaining')+' *',`<input id="remaining" inputmode="numeric" pattern="[0-9]*" value="${l.remaining}">`)}
  <p class="hint" id="ltotal"></p>
  ${tx?fld('bank',t('taxOffice')+' *',`<input id="bank" autocomplete="off" value="${esc(l.bank)}">`):fld('bank',t('payBank')+' *',`<select id="bank">${bankOpts(l.bank)}</select>`)}
  ${fld('note',t('note'),`<textarea id="note" rows="2">${esc(l.note)}</textarea>`)}
  <p class="err" id="ferr" hidden></p><button class="btn block" type="submit">${t('save')}</button></form>`);
  const upd=()=>{const a=parseAmount($('#amount').value),r=parseInt($('#remaining').value,10);$('#ltotal').textContent=a>0&&r>0?`${t('totalRemaining')}: ${money(a*r,$('#cur').dataset.v)}`:'';};
  $('#amount').oninput=upd;$('#remaining').oninput=upd;$('#cur').addEventListener('click',()=>setTimeout(upd));upd();
  $('#frm').onsubmit=e=>{e.preventDefault();const v=read(['due_date','loan_type','bank','note'],['due_date','bank']);if(!v)return;
    const r=parseInt($('#remaining').value,10);if(!(r>=1)){$('#w-remaining').classList.add('bad');return ferr(t('errRemaining'));}v.remaining=r;if(n&&tx)v.section='tax';
    run(()=>n?api.addLoan(v):api.updateLoan(l.id,v),t('saved'));};}
function ferr(m){const e=$('#ferr');e.textContent=m;e.hidden=false;}
function read(fields,req){const v={};let bad=false;document.querySelectorAll('.bad').forEach(x=>x.classList.remove('bad'));
  for(const f of fields){v[f]=$('#'+f).value.trim();if(req.includes(f)&&!v[f]){$('#w-'+f).classList.add('bad');bad=true;}}
  const a=parseAmount($('#amount').value);if(!(a>0)){$('#w-amount').classList.add('bad');ferr(t(bad?'errRequired':'errAmount'));return null;}
  if(bad){ferr(t('errRequired'));return null;}v.amount=a;v.currency=$('#cur').dataset.v;return v;}
function delayForm(c){const cur=c.due_date;
  sheet(head(t('delayCheck'))+`<dl class="det"><dt>${esc(checkTitle(c))}</dt><dd>${money(c.amount,c.currency)}</dd><dt>${t('currentDay')}</dt><dd>${fdate(cur)}</dd>${delays(c).length?`<dt>${t('originalDay')}</dt><dd>${fdate(c.original_date||delays(c)[0].from)}</dd>`:''}</dl>
  <form id="dfrm" novalidate class="sheet" style="padding:0;max-height:none;overflow:visible;border-radius:0">
  <div class="seg" role="group" aria-label="${t('delayBy')}">${[7,15,30,60].map(n=>`<button type="button" data-act="dplus" data-n="${n}" aria-pressed="false">+${n} ${t('days')}</button>`).join('')}</div>
  ${fld('new_date',t('newDay')+' *',`<input id="new_date" type="date" min="${L.addDays(cur,1)}" value="">`)}
  <p class="hint" id="dhint"></p>
  ${fld('dnote',t('delayReason'),`<textarea id="dnote" rows="2"></textarea>`)}
  <p class="err" id="ferr" hidden></p><button class="btn block" type="submit">${t('saveDelay')}</button></form>`);
  const hint=()=>{const v=$('#new_date').value;$('#dhint').textContent=v?t('delayHint',{n:L.diff(v,cur),d:fdate(L.payDay(v))}):'';document.querySelectorAll('[data-act=dplus]').forEach(b=>b.setAttribute('aria-pressed',v===L.addDays(cur,+b.dataset.n)));};
  $('#new_date').oninput=hint;$('#dfrm').addEventListener('click',e=>{const b=e.target.closest('[data-act=dplus]');if(!b)return;e.stopPropagation();$('#new_date').value=L.addDays(cur,+b.dataset.n);$('#w-new_date').classList.remove('bad');$('#ferr').hidden=true;hint();});
  $('#dfrm').onsubmit=e=>{e.preventDefault();const v=$('#new_date').value;if(!v||v<=cur){$('#w-new_date').classList.add('bad');return ferr(t('errDelay'));}
    const log=[...delays(c),{from:cur,to:v,on:L.today(),note:$('#dnote').value.trim()}];
    run(()=>api.updateCheck(c.id,{due_date:v,original_date:c.original_date||cur,delay_log:JSON.stringify(log)}),t('delaySaved'));};}
function detail(kind,id,paidEntry){const r=kind==='check'?st.data.checks.find(c=>c.id===id):st.data.loans.find(l=>l.id===id);if(!r)return;
  const rows=kind==='check'?[[t('checkDay'),fdate(pd(r))+(movedNote(r)?' ('+movedNote(r)+')':'')],[t('checkAmount'),money(r.amount,r.currency)],[t('checkNo'),r.check_no],[t('owner'),r.owner||'—'],[t('checkBank'),bankName(r.bank)],[t('payee'),r.payee],[t('givenBank'),bankName(r.given_bank)||'—'],[t('note'),r.note||'—'],...(delays(r).length?[[t('originalDay'),fdate(r.original_date||delays(r)[0].from)],...delays(r).map((x,i)=>[t('delayN',{n:i+1}),`${fdate(x.from)} → ${fdate(x.to)}${x.note?' · '+x.note:''} (${fdate(x.on)})`])]:[])]
   :(()=>{const tx=kindOf(r)==='tax';return[[t(tx?'taxDay':'loanDay'),fdate(pd(r))+(movedNote(r)?' ('+movedNote(r)+')':'')],[t(tx?'taxAmount':'loanAmount'),money(r.amount,r.currency)],[t(tx?'taxType':'loanType'),loanTitle(r)],[t('remaining'),r.remaining],[t('totalRemaining'),money(r.amount*r.remaining,r.currency)],[t(tx?'taxOffice':'payBank'),bankName(r.bank)],[t('note'),r.note||'—']];})();
  if(paidEntry)rows.unshift([t('paidOn'),fdate(paidEntry.paid_on)]);
  const isPaid=kind==='check'?!!r.paid_on:!!paidEntry;
  let b='';if(!isPaid&&can.pay())b+=`<button class="btn" data-act="pay" data-k="${kind}" data-id="${id}">${t('markPaid')}</button>`;
  if(!isPaid&&kind==='check'&&can.edit())b+=`<button class="btn ghost" data-act="delay" data-id="${id}">${t('delayCheck')}</button>`;
  if(can.edit()){if(isPaid)b+=`<button class="btn ghost" data-act="undo" data-k="${kind}" data-id="${paidEntry?paidEntry.id:id}">${t('undoPaid')}</button>`;
    b+=`<button class="btn ghost" data-act="edit" data-k="${kind}" data-id="${id}">${t('edit')}</button><button class="btn danger" data-act="del" data-k="${kind}" data-id="${id}">${t('delete')}</button>`;}
  sheet(head(kind==='check'?checkTitle(r):loanTitle(r))+`<dl class="det">${rows.map(([a,c])=>`<dt>${esc(a)}</dt><dd>${esc(c)}</dd>`).join('')}</dl>${b?`<div class="actions">${b}</div>`:''}`);}
async function settings(){const adm=can.edit();let users=[];if(adm&&!api.demo){try{users=await api.listUsers();}catch(e){}}
  const banks=[...st.data.banks].sort((a,b)=>a.sort-b.sort);
  sheet(head(t('settings'))+`<label class="f">${t('language')}<select id="s-lang"><option value="en" ${st.lang==='en'?'selected':''}>English</option><option value="tr" ${st.lang==='tr'?'selected':''}>Türkçe</option></select></label>
  <label class="f">${t('warnDays')}<select id="s-warn">${[3,5,7,10,14,30].map(n=>`<option value="${n}" ${n===st.warn?'selected':''}>${n} ${t('days')}</option>`).join('')}</select></label>
  <button class="btn ghost block" data-act="xlall">${t('exportExcel')}</button>
  <h3>${t('banksAdmin')}</h3>${adm?`<form id="bankf" class="two" style="grid-template-columns:1fr auto;align-items:end"><label class="f">${t('addBank')}<input id="b-name" autocomplete="off" placeholder="${t('bankName')}"></label><button class="btn" type="submit">${t('add')}</button></form>`:`<p class="hint">${t('adminOnly')}</p>`}
  <div class="list">${banks.map(b=>`<div class="item"><span>${esc(bankName(b.name))}</span>${adm&&!b.is_other?`<button class="iconbtn" style="width:32px;height:32px" data-act="delbank" data-id="${b.id}" aria-label="${t('delete')} ${esc(b.name)}">${svg(IC.x)}</button>`:''}</div>`).join('')}</div>
  ${adm&&!api.demo?`<h3>${t('users')}</h3><p class="hint">${t('roleHelp')}</p><div class="list">${users.map(u=>`<div class="item"><span>${esc(u.email)}</span><select data-user="${u.id}" aria-label="${t('role')}" ${u.owner?'disabled':''}>${['admin','user','observer','pending'].map(r=>`<option value="${r}" ${r===u.role?'selected':''}>${t('role_'+r)}</option>`).join('')}</select></div>`).join('')}</div>`:''}
  <h3>${t('pinLock')}</h3>${PIN.get()?`<label class="f">${t('lockAfter')}<select id="s-lock">${[[0,'lockNow'],[60,'lock1'],[300,'lock5']].map(([v,k])=>`<option value="${v}" ${v===lockAfter()?'selected':''}>${t(k)}</option>`).join('')}</select></label><div class="actions"><button class="btn ghost" data-act="pinchange">${t('changePin')}</button><button class="btn danger" data-act="pinoff">${t('pinOff')}</button></div>`:`<p class="hint">${t('pinIntro')}</p><button class="btn ghost block" data-act="pinset">${t('setPin')}</button>`}
  <h3>${t('account')}</h3><p class="hint">${esc(st.me.email)} · ${t('role_'+st.me.role)}</p>
  ${api.demo?`<button class="btn ghost block" data-act="resetdemo">${t('resetDemo')}</button>`:''}<button class="btn danger block" data-act="signout">${t('signOut')}</button>`);
  $('#s-lang').onchange=e=>{st.lang=e.target.value;S.set('dt_lang',st.lang);render();settings();};
  const sl=$('#s-lock');if(sl)sl.onchange=e=>S.set('dt_lock_after',e.target.value);
  $('#s-warn').onchange=e=>{st.warn=+e.target.value;S.set('dt_warn',st.warn);render();};
  const bf=$('#bankf');if(bf)bf.onsubmit=async e=>{e.preventDefault();const n=$('#b-name').value.trim();if(!n)return;try{await api.addBank(n);await refresh();settings();toast(t('bankAdded'));}catch(x){toast(errMsg(x));}};
  document.querySelectorAll('[data-user]').forEach(s=>s.onchange=async()=>{try{await api.setRole(s.dataset.user,s.value);toast(t('saved'));}catch(x){toast(errMsg(x));settings();}});}

/* ---------- Excel ---------- */
const H=a=>a.map(v=>({v,s:1}));
const cellD=(d,red)=>({v:d,date:true,s:red?6:3});const cellM=(n,red)=>({v:n,s:red?5:2});const cellT=(s,red)=>({v:s==null?'':String(s),s:red?4:0});
const symN=c=>c==='TRY'?'TL':c;
function sheetsAll(){const T=totals();
  const sum=[H([t('currency'),t('checkDebt'),t('loanDebt'),t('taxDebt'),t('totalDebt')]),...CUR.map(c=>[symN(c),{v:T[c].check,s:2},{v:T[c].loan,s:2},{v:T[c].tax,s:2},{v:T[c].check+T[c].loan+T[c].tax,s:8}])];
  const ch=[H([t('checkDay'),t('checkAmount'),t('currency'),t('checkNo'),t('owner'),t('checkBank'),t('payee'),t('givenBank'),t('note'),t('originalDay'),t('delays')]),...openChecks().map(c=>{const r=urgency(pd(c)).near;return[cellD(pd(c),r),cellM(+c.amount,r),symN(c.currency),c.check_no,c.owner||'',bankName(c.bank),c.payee,bankName(c.given_bank),c.note,delays(c).length?cellD(c.original_date||delays(c)[0].from):'',delays(c).length||''];})];
  const lo=[H([t('loanDay'),t('loanAmount'),t('currency'),t('loanType'),t('remaining'),t('totalRemaining'),t('payBank'),t('note')]),...openLoans().map(l=>{const r=urgency(pd(l)).near;return[cellD(pd(l),r),cellM(+l.amount,r),symN(l.currency),loanTitle(l),{v:l.remaining,s:7},cellM(l.amount*l.remaining,r),bankName(l.bank),l.note];})];
  const tx=[H([t('taxDay'),t('taxAmount'),t('currency'),t('taxType'),t('remaining'),t('totalRemaining'),t('taxOffice'),t('note')]),...openTaxes().map(l=>{const r=urgency(pd(l)).near;return[cellD(pd(l),r),cellM(+l.amount,r),symN(l.currency),loanTitle(l),{v:l.remaining,s:7},cellM(l.amount*l.remaining,r),l.bank,l.note];})];
  const pa=[H([t('paidOn'),t('dueDate'),t('kind'),t('amount'),t('currency'),t('bank'),t('checkNo'),t('payee'),t('loanType'),t('note')]),...paidList().map(p=>{const r=p.rec;return[cellD(p.paid_on),cellD(p.due_date),t(p.kind),cellM(p.amount),symN(p.currency),bankName(r.bank),r.check_no||'',r.payee||'',p.kind!=='check'?loanTitle(r):'',r.note];})];
  const bk=[H([t('checkBank'),t('owner'),t('firstSerial'),t('lastSerial'),t('pagesCount'),t('colUsed'),t('colVoid'),t('colUnused'),t('receivedOn'),t('unusedList')]),...books().map(b=>{const i=bookInfo(b);return[bankName(b.bank),b.owner||'',b.first,b.last,{v:i.all.length,s:7},i.used,i.voided,{v:i.unused.length,s:7},b.received_on?cellD(b.received_on):'',i.unused.map(n=>padS(n,b)).join(', ')];})];
  return[{name:t('sheetSummary'),rows:sum,widths:[12,20,24,26,20],freeze:1},{name:t('sheetChecks'),rows:ch,widths:[14,16,8,14,24,18,26,18,30,14,9],freeze:1},{name:t('chequeBooks'),rows:bk,widths:[16,30,12,12,9,9,9,10,13,60],freeze:1},{name:t('sheetLoans'),rows:lo,widths:[14,16,8,18,12,18,18,30],freeze:1},{name:t('taxes'),rows:tx,widths:[14,16,8,22,12,18,22,30],freeze:1},{name:t('sheetPaid'),rows:pa,widths:[13,13,16,16,8,18,14,26,18,30],freeze:1}];}
function sheetsReport(){const r=range(),{due,paid}=repData();
  const sumRows=(h,list)=>{const o=split(list);return[[{v:h,s:7}],H([t('kind'),t('count'),...CUR.map(symN)]),[t('checks'),o.n.check,...CUR.map(c=>({v:o.check[c],s:2}))],[t('loans'),o.n.loan,...CUR.map(c=>({v:o.loan[c],s:2}))],[t('taxes'),o.n.tax,...CUR.map(c=>({v:o.tax[c],s:2}))],[{v:t('total'),s:7},o.n.check+o.n.loan+o.n.tax,...CUR.map(c=>({v:o.all[c],s:8}))],[]];};
  const summary={name:t('sheetSummary'),rows:[[{v:t('period')+': '+r.label,s:7}],[],...sumRows(t('dueInPeriod'),due),...sumRows(t('paidInPeriod'),paid)],widths:[22,10,18,18,18]};const head=d=>[t(d),t('kind'),t('amount'),t('currency'),t('bank'),t('checkNo'),t('payee'),t('loanType')];
  const line=(x,d)=>{const q=x.rec;return[cellD(d),t(x.kind),cellM(x.amount),symN(x.currency),bankName(q.bank),q.check_no||'',q.payee||'',x.kind!=='check'?loanTitle(q):''];};
  return[summary,{name:t('dueInPeriod'),rows:[[{v:t('period')+': '+r.label,s:7}],H(head('dueDate')),...due.map(x=>line(x,x.date))],widths:[14,16,16,8,18,14,26,18],freeze:2},{name:t('paidInPeriod'),rows:[[{v:t('period')+': '+r.label,s:7}],H(head('paidOn')),...paid.map(x=>line(x,x.paid_on))],widths:[14,16,16,8,18,14,26,18],freeze:2}];}
async function saveXlsx(sheets,name){if(window.DT_PREVIEW){toast(st.lang==='tr'?'Excel, bu önizlemede değil, kurulu uygulamada çalışır.':'Excel export works in the installed app, not in this preview.');return;}const blob=DT_XLSX.build(sheets);window.DT_LAST_XLSX=blob;
  if(window.DebtAndroid){const b=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));window.DebtAndroid.saveFile(name,btoa(s));toast(t('exported'));return;}
  const ios=/iP(hone|ad|od)/.test(navigator.userAgent);const f=typeof File==='function'?new File([blob],name,{type:blob.type}):null;
  if(ios&&f&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:name});return;}catch(e){if(e.name==='AbortError')return;}}
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);toast(t('exported'));}

/* ---------- events ---------- */
document.addEventListener('click',async ev=>{const el=ev.target.closest('[data-act]');if(!el)return;const{act,k,id}=el.dataset;
  if(act==='scrim'){if(ev.target===el)closeSheet();return;}
  const A={
   nav(){go(k);},
   lang(){st.lang=st.lang==='tr'?'en':'tr';S.set('dt_lang',st.lang);render();},
   close:closeSheet,settings,
   xlall(){return saveXlsx(sheetsAll(),`Debt-Tracking-${L.today()}.xlsx`);},
   xlreport(){return saveXlsx(sheetsReport(),`Debt-Tracking-${t('reports')}-${st.rep.kind}-${range().from}.xlsx`);},
   new(){k==='check'?checkForm():loanForm(null,k);},
   newbook(){bookForm();},
   editbook(){const b=books().find(x=>x.id===id);if(b)bookForm(b);},
   usedserial(){const b=books().find(x=>x.id===id),n=+el.dataset.n,c=b&&st.data.checks.find(x=>x.bank===b.bank&&snum(x.check_no)===n);if(c)detail('check',c.id);},
   scan(){const f=$('#scanfile');if(f){pickingAt=Date.now();f.click();}},
   serial(){const b=books().find(x=>x.id===id);if(b)serialSheet(b,+el.dataset.n);},
   delbook(){confirmSheet(t('confirmDelBook'),()=>run(()=>api.deleteBook(id),t('deleted')),true);},
   cur(){const w=$('#cur');w.dataset.v=k;w.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));},
   open(){detail(k,id);},
   openpaid(){const p=paidList().find(x=>x.kind===k&&x.id===id);if(p)detail(k,p.rec.id,p);},
   pay(){confirmSheet(t(k==='check'?'confirmPayCheck':'confirmPayLoan'),()=>run(()=>k==='check'?api.payCheck(id):api.payLoan(id,st.data.loans.find(l=>l.id===id)),t('movedPaid')));},
   undo(){confirmSheet(t('confirmUndo'),()=>run(()=>{if(k==='check')return api.undoCheck(id);const p=st.data.payments.find(x=>x.id===id);return api.undoLoanPayment(id,p,st.data.loans.find(l=>l.id===p.loan_id));},t('movedBack')));},
   pinset(){setPinFlow();},
   pinchange(){askCurrent(setPinFlow);},
   pinoff(){askCurrent(()=>{PIN.set(null);toast(t('pinRemoved'));settings();});},
   delay(){delayForm(st.data.checks.find(c=>c.id===id));},
   dplus(){},
   edit(){k==='check'?checkForm(st.data.checks.find(c=>c.id===id)):loanForm(st.data.loans.find(c=>c.id===id));},
   del(){confirmSheet(t(k==='check'?'confirmDelete':'confirmDeleteLoan'),()=>run(()=>k==='check'?api.deleteCheck(id):api.deleteLoan(id,st.data.payments.filter(p=>p.loan_id===id).map(p=>p.id)),t('deleted')),true);},
   async delbank(){try{await api.deleteBank(id);await refresh();settings();}catch(x){toast(errMsg(x));}},
   repkind(){st.rep.kind=k;render();},
   repmove(){moveRep(+el.dataset.n);render();},
   async demo(){st.me=await api.demoSignIn(k);await refresh();},
   async resetdemo(){api.reset();closeSheet();await refresh();},
   authswap(){st.authMode=st.authMode==='login'?'signup':'login';st.msg='';render();},
   async signout(){await signOutNow();},
   async recheck(){await boot();}
  };
  if(A[act])await A[act]();
});
document.addEventListener('input',e=>{const w=e.target.closest('label.bad');if(w){w.classList.remove('bad');const f=$('#ferr');if(f)f.hidden=true;}if(e.target.id==='q'){st.q=e.target.value;render();}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[role=button]'))e.target.click();if(e.key==='Escape')closeSheet();});
document.addEventListener('submit',async e=>{if(e.target.id!=='authf')return;e.preventDefault();const em=$('#au-email').value.trim(),pw=$('#au-pass').value;st.msg='';
  try{const me=st.authMode==='login'?await api.signIn(em,pw):await api.signUp(em,pw);if(!me){st.authMode='login';st.msg=t('confirmEmail');render();return;}st.me=me;if(me.role!=='pending')await refresh();else render();}catch(x){st.msg=errMsg(x);render();}});
/* ---------- Back button / back swipe ----------
   Back returns through the pages you opened. Only on Overview does it leave the app. */
st.hist=[];
function pushH(){try{history.pushState({dt:1},'');}catch(e){}}
function go(v){if(v===st.view){scrollTo(0,0);return;}if(v==='home')st.hist=[];else{st.hist.push(st.view);if(st.hist.length>40)st.hist.shift();}st.view=v;st.q='';scrollTo(0,0);render();pushH();}
function goBack(){if(padState){if(padState.unlock)return false;hidePad();return true;}
  if($('#sheet-root').innerHTML){closeSheet();return true;}
  if(st.me&&st.me.role!=='pending'&&st.view!=='home'){st.view=st.hist.pop()||'home';st.q='';scrollTo(0,0);render();return true;}return false;}
window.dtBack=goBack;
// Web and iPhone/Android browsers: each page step is a history step.
window.addEventListener('popstate',()=>{if(!goBack())try{history.back();}catch(e){}});
async function boot(){try{st.me=await api.restore();}catch(e){st.me=null;toast(errMsg(e));}if(st.me&&PIN.get())st.locked=true;if(st.me&&st.me.role!=='pending')await refresh();else render();}
setInterval(()=>{if(st.me&&st.me.role!=='pending'&&!api.demo&&document.visibilityState==='visible'&&!$('#sheet-root').innerHTML&&document.activeElement.id!=='q')refresh();},300000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&st.me&&st.me.role!=='pending'&&!api.demo&&!$('#sheet-root').innerHTML)refresh();});
if('serviceWorker' in navigator&&location.protocol==='https:'&&!window.DT_NO_SW)navigator.serviceWorker.register('sw.js').catch(()=>{});
window.DT_APP={st,parseAmount,refresh};
boot();
})();
