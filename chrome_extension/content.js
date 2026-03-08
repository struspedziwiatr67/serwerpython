(() => {

const clientId = 'solver-' + Math.random().toString(36).slice(2);
const host = location.hostname || '';
let busy = false;

if (window !== window.top) return;
if (!/margonem\.pl$/i.test(host) || /^commons\./i.test(host)) return;

function runtimeSend(message){
  return new Promise((resolve,reject)=>{
    chrome.runtime.sendMessage(message,(response)=>{
      const err = chrome.runtime.lastError;
      if(err) return reject(err);
      resolve(response);
    });
  });
}

async function log(msg){
  return runtimeSend({
    source:'margonem-captcha-solver',
    kind:'log',
    payload:{client_id:clientId,message:msg,url:location.href}
  }).catch(()=>{});
}

async function cdpClickSequence(clicks,delayMs=0){
  const res = await runtimeSend({
    source:'margonem-captcha-solver',
    kind:'cdp-click-sequence',
    clicks,
    delay_ms:delayMs
  });
  if(!res?.ok) throw new Error(res?.error || 'cdp-click-failed');
}

function centerOf(el){
  const r = el.getBoundingClientRect();
  return {
    x:Math.round(r.left + r.width/2),
    y:Math.round(r.top + r.height/2)
  };
}

async function solveTick(){

if(busy) return;

/* ---------------- PRE CAPTCHA ---------------- */

const preCandidates = [
  ...document.querySelectorAll('div.captcha-pre-info__button'),
  ...document.querySelectorAll('#pre-captcha .captcha-pre-info__button'),
  ...document.querySelectorAll('#pre-captcha .btn.btn-wood'),
  ...document.querySelectorAll('#pre-captcha .button'),
  ...document.querySelectorAll('div.button'),
  ...document.querySelectorAll('button'),
];

const pre = preCandidates.find((el) => {
  const txt = (
    el.querySelector('.label')?.innerText ||
    el.querySelector('span.gfont')?.innerText ||
    el.innerText ||
    ''
  ).trim();
  return txt.includes('Rozwiąż teraz');
});

if (pre) {
  busy = true;
  try {
    const preClickTarget =
      pre.closest('.btn.btn-wood') ||
      pre.closest('.captcha-pre-info__button') ||
      pre;

    await cdpClickSequence([{ ...centerOf(preClickTarget), role: 'captcha-pre' }], 500);
    await log('captcha: kliknięto "Rozwiąż teraz"');
  } catch (e) {
    await log('captcha pre error: ' + String(e?.message || e), 'error');
  } finally {
    busy = false;
  }
  return;
}

/* ---------------- NEW UI ---------------- */

let win = document.querySelector("div.captcha-layer div.captcha-window");
let answerButtons = [];
let confirmBtn = null;
let triesEl = null;

if(win){

answerButtons = Array.from(document.querySelectorAll("div.captcha__buttons div.button.small.green"));
confirmBtn = document.querySelector("div.captcha__confirm div.button");
triesEl = document.querySelector("div.captcha__triesleft");

}

/* ---------------- OLD UI ---------------- */

if(!win){

win = document.querySelector(".captcha");

if(win){
answerButtons = Array.from(win.querySelectorAll(".captcha__buttons .btn.btn-wood"));
confirmBtn = win.querySelector(".captcha__confirm .btn.btn-wood");
triesEl = win.querySelector(".captcha__triesleft");
}

}

if(!win) return;

/* ---------------- TRIES CHECK ---------------- */

if(triesEl){
const m = (triesEl.innerText||'').match(/(\d+)/);
if(m && parseInt(m[1]) < 2){
await log("captcha: mało prób");
return;
}
}

/* ---------------- FIND ANSWERS ---------------- */

const clicks=[];
const selected=[];

for(const btn of answerButtons){

const span = btn.querySelector("span.gfont");

const label =
span?.getAttribute("name") ||
span?.innerText ||
btn.querySelector(".label")?.innerText ||
btn.innerText ||
"";

if(label.includes("*")){
clicks.push({...centerOf(btn)});
selected.push(label);
}

}

if(!selected.length) return;

if(confirmBtn){
clicks.push({...centerOf(confirmBtn)});
}

/* ---------------- CLICK VIA CDP ---------------- */

function sleep(ms){
  return new Promise(r=>setTimeout(r,ms));
}

busy=true;

try{

for(const click of clicks){

  await cdpClickSequence([click],0); // jeden klik
  await sleep(1000); // 1 sekunda przerwy

}

await log("captcha solved: "+selected.join(","));

}catch(e){
await log("captcha error: "+e.message);
}finally{
busy=false;
}

}

setInterval(()=>{solveTick().catch(()=>{})},1200);

})();