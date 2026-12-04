// The ordered schedule is the single source for the board, cards, answer key, and reviews.
const detectiveBaseMinutes=[390,405,435,720,975,1095,1200,1275];
const detectivePools=[[0,1,2,3,6,7],[1,2,3,4,5,6],[0,1,3,4,6,7]];
let detSchedule=[],detCases=[],detLevel=1,detIndex=0,detViewSide='A',detMode='partner',detReviewing=false,detDetailIndex=-1,detQuestionVisible=true,detTeacherVisible=false,detSelected={hour:6,minute:0},detSpokenReady=false,detTimerOn=false,detSeconds=90,detTimerId=null,detMissingAudio=new Set();
function detTime(row){return {hour:Math.floor(row.minutes/60),minute:row.minutes%60}}
function detTimeText(row){return clockDigitalText(detTime(row))}
function detQuestionText(row){return `What time do you ${routines[row.id][0]}?`}
function detAnswerText(row){return `I ${routines[row.id][0]} at ${clockTimeWords(detTime(row))}.`}
function previewDetective(){/* Live rows in the landing preview show the actual investigation mechanic. */}
function enterDetective(){show('detective');detLevel=1;detReplay()}
function detMakeSchedule(){
 detSchedule=detectiveBaseMinutes.map((base,id)=>({id,minutes:base+shuffle([-15,0,15])[0],holder:id%2?'A':'B'}));for(let i=1;i<detSchedule.length;i++)detSchedule[i].minutes=Math.max(detSchedule[i].minutes,detSchedule[i-1].minutes+15);
 const pool=detectivePools[detLevel-1],evens=shuffle(pool.filter(i=>i%2===0)),odds=shuffle(pool.filter(i=>i%2===1));
 let ids=[];for(let i=0;i<3;i++)ids.push(evens[i],odds[i]);
 detCases=ids.map(id=>({id,asker:detSchedule[id].holder==='A'?'B':'A',misses:[],result:''}));
 detIndex=0;detViewSide=detCases[0].asker;detReviewing=false;detDetailIndex=-1;detQuestionVisible=detLevel===1;detTeacherVisible=false;detSpokenReady=false;detSelectInitial();detSeconds=90;detRender();
}
function detReplay(){detMakeSchedule()}
function setDetectiveMode(mode){detMode=mode;detTeacherVisible=false;detRender()}
function switchDetectiveBoard(){detViewSide=detViewSide==='A'?'B':'A';detTeacherVisible=false;detRender()}
function detSelectInitial(){let row=detSchedule[detCases[detIndex].id];let t=detTime(row);detSelected={hour:(t.hour%12||12),minute:(t.minute+15)%60};}
function detAdjustHour(delta){let v=(detSelected.hour-1+delta+12)%12+1;detSelected.hour=v;detRender()}
function detAdjustMinute(delta){detSelected.minute=(detSelected.minute+delta*15+60)%60;detRender()}
function detCheck(){
 let item=detCases[detIndex],row=detSchedule[item.id];if(item.result)return;
 if(detViewSide!==item.asker){$('detFeedback').textContent=`Switch to Schedule ${item.asker} to ask this question.`;return}
 if(detLevel===3&&!detSpokenReady){detRender();$('detFeedback').prepend(document.createTextNode('Say the full answer aloud. '));return}
 let entered=`${detSelected.hour}:${String(detSelected.minute).padStart(2,'0')}`;
 if(detSelected.hour===(Math.floor(row.minutes/60)%12||12)&&detSelected.minute===row.minutes%60){item.result='✓';beep('good')}
 else{item.misses.push(entered);beep('bad');if(item.misses.length>=2)item.result='✗'}
 detTeacherVisible=false;detRender();
}
function detBack(){if(detReviewing){if(detDetailIndex>=0){detDetailIndex=detDetailIndex===0?-1:detDetailIndex-1;detRender()}else{detReviewing=false;detIndex=5;detGoToCase();}return}if(detIndex>0){detIndex--;detGoToCase()}}
function detNext(){if(detReviewing){if(detDetailIndex>=0){detDetailIndex=detDetailIndex===5?-1:detDetailIndex+1;detRender()}else{detLevel=detLevel%3+1;detReplay()}return}if(detIndex<5){detIndex++;detGoToCase()}else{detReviewing=true;detDetailIndex=-1;detRender()}}
function detGoToCase(){detViewSide=detCases[detIndex].asker;detQuestionVisible=detLevel===1;detTeacherVisible=false;detSpokenReady=false;detSelectInitial();detSeconds=90;detRender()}
function detToggleQuestion(){detQuestionVisible=!detQuestionVisible;detRender()}
function detRevealTeacher(){if(detLevel===3&&!detCases[detIndex].misses.length&&!detCases[detIndex].result){$('detFeedback').textContent='Schedule Switch: try an answer before Teacher Reveal.';return}detTeacherVisible=!detTeacherVisible;detRender()}
function detFocusEntry(){$('detEntryTime').scrollIntoView?.({block:'nearest'});$('detTimeEntry').classList.add('attention');setTimeout(()=>$('detTimeEntry').classList.remove('attention'),600)}
function detReviewOnly(){detReviewing=true;detDetailIndex=-1;detRender()}
function detToggleTimer(){detTimerOn=!detTimerOn;detSeconds=90;clearInterval(detTimerId);if(detTimerOn){detTimerId=setInterval(()=>{if(screen==='detective'&&!detReviewing&&detSeconds>0){detSeconds--;detRenderTimer()}},1000)}detRenderTimer()}
function detRenderTimer(){$('detTimerButton').textContent=detTimerOn?'Timer On':'Timer Off';$('detTimerStatus').textContent=detTimerOn?`${Math.floor(detSeconds/60)}:${String(detSeconds%60).padStart(2,'0')}`:'Untimed'}
function detVoice(text,key){speechSynthesis?.cancel();function fallback(){let u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.82;let vs=speechSynthesis.getVoices();u.voice=vs.find(v=>v.lang==='en-US'&&/natural|premium|samantha|ava|google/i.test(v.name))||vs.find(v=>v.lang==='en-US')||null;speechSynthesis.speak(u)}if(detMissingAudio.has(key)){fallback();return}let a=new Audio(`assets/audio/detective/${key}.mp3`);a.onerror=()=>{detMissingAudio.add(key);fallback()};a.play().catch(()=>{detMissingAudio.add(key);fallback()})}
function detAsk(){let row=detSchedule[detCases[detIndex].id];detQuestionVisible=true;detRender();detVoice(detQuestionText(row),`question-${routines[row.id][1]}`)}
function detListen(){let item=detCases[detReviewing&&detDetailIndex>=0?detDetailIndex:detIndex],row=detSchedule[item.id];detVoice(detAnswerText(row),`answer-${routines[row.id][1]}-${String(detTime(row).hour).padStart(2,'0')}${String(detTime(row).minute).padStart(2,'0')}`)}
function detRowHTML(row){let target=detCases.find(c=>c.id===row.id),active=target===detCases[detIndex],done=!!target?.result,show=done||(!target&&row.holder===detViewSide)||(detTeacherVisible&&detMode==='teacher'&&row.holder!==detViewSide),status=done?target.result:target?.misses.length?'✗':'';return `<button class="detective-row ${active?'current':''} ${done?'complete':''}" onclick="detSelectRow(${row.id})"><img src="${image(row.id)}" alt=""><span class="row-word">${routines[row.id][0]}</span><span class="row-time ${show?'good':'masked'} ${target?.misses.length&&!done?'bad':''}">${status} ${show?detTimeText(row):'?'}</span></button>`}
function detSelectRow(id){let found=detCases.findIndex(c=>c.id===id);if(found<0)return;detIndex=found;detGoToCase()}
function detRender(){
 if(!detCases.length)return;let item=detCases[detIndex],row=detSchedule[item.id];$('detProgress').textContent=`Level ${detLevel} · ${detReviewing?'Review':`Case ${detIndex+1} of 6`}`;
 $('detMain').classList.toggle('hidden',detReviewing);$('detReview').classList.toggle('hidden',!detReviewing||detDetailIndex>=0);$('detDetail').classList.toggle('hidden',!detReviewing||detDetailIndex<0);
 $('detPartner').classList.toggle('selected',detMode==='partner');$('detTeacher').classList.toggle('selected',detMode==='teacher');
 $('detModeHint').textContent=detMode==='partner'?'Partners hold separate A/B cards. Board hides mystery answers.':'Teacher may reveal the partner answer when students ask aloud.';
 detRenderTimer();
 if(detReviewing){
  if(detDetailIndex<0){$('detReview').innerHTML=detCases.map((c,k)=>{let r=detSchedule[c.id];return `<button class="detective-review-card" onclick="detDetailIndex=${k};detRender()"><img src="${image(c.id)}" alt="${routines[c.id][0]}"><span class="review-dialogue">${c.result||'○'} ${detQuestionText(r)}<br>${detAnswerText(r)}</span><span class="review-time">${detTimeText(r)}</span></button>`}).join('')}
  else{let c=detCases[detDetailIndex],r=detSchedule[c.id];$('detDetail').innerHTML=`<img src="${image(c.id)}" alt="${routines[c.id][0]}"><div class="detective-detail-copy"><span>${c.result||'○'} ${detQuestionText(r)}</span><strong>${detAnswerText(r)}</strong><span>${detTimeText(r)}</span><button onclick="detListen()">♫ Listen</button><button onclick="detDetailIndex=-1;detRender()">All six rows</button></div>`}return;
 }
 $('detBoardName').textContent=detTeacherVisible&&detMode==='teacher'?`Teacher Reveal · Schedule ${detViewSide==='A'?'B':'A'}`:`Schedule ${detViewSide} · ${item.asker} asks ${item.asker==='A'?'B':'A'}`;
 $('detRows').innerHTML=detSchedule.map(detRowHTML).join('');
 $('detCasePicture').innerHTML=`<img src="${image(row.id)}" alt="${routines[row.id][0]}">`;
 $('detQuestion').textContent=detQuestionVisible?detQuestionText(row):'Ask your partner the full question.';
 $('detAnswer').textContent=item.result||detTeacherVisible?detAnswerText(row):'Listen to your partner. Enter the time.';
 $('detEntryTime').textContent=`${detSelected.hour}:${String(detSelected.minute).padStart(2,'0')}`;
 $('detTeacherReveal').classList.toggle('hidden',!detTeacherVisible);$('detTeacherReveal').textContent=detTeacherVisible?`Teacher answer · Schedule ${item.asker==='A'?'B':'A'}: ${detAnswerText(row)}`:'';
 $('detFeedback').innerHTML=item.result?`${item.result} ${item.result==='✓'?'Correct. Ask and answer again, then press Next.':'The model is shown. Say it, then press Next.'}`:item.misses.length?`✗ Previous try: ${item.misses.join(', ')}. One more check.`:detLevel===3?`<button class="spoken-confirm ${detSpokenReady?'ready':''}" onclick="detSpokenReady=true;detRender()">${detSpokenReady?'✓ Spoken Answer Ready':'Mark Spoken Answer Ready after the full answer'}</button>`:'Ask your partner, set the time, then Check.';
}
function detCardsHTML(){
 let rows=(side)=>detSchedule.map(row=>{let known=row.holder===side;return `<div class="print-row"><img src="${detectiveCardImages[row.id]}" alt=""><span>${routines[row.id][0]}</span><strong>${known?detTimeText(row):'?'}</strong></div>`}).join('');
 let html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Schedule Detective · Partner Cards</title><style>@font-face{font-family:ComicNeue;src:url(data:font/ttf;base64,${detectiveCardFont}) format('truetype');font-weight:700}*{box-sizing:border-box}body{font-family:ComicNeue,sans-serif;margin:0;color:#114b55;background:#fff8e8}.controls{padding:15px;text-align:center}.controls button{font:inherit;padding:10px 18px;background:#ffbb39;border:2px solid #b57e20;border-radius:10px}.cards{display:flex;justify-content:center;gap:18px;padding:12px}.print-card{width:47%;border:8px ridge #c99428;border-radius:20px;background:linear-gradient(#e6fff1,#fff9e8);padding:16px}.print-card h1{text-align:center;color:#086f77;margin:0 0 12px}.print-card p{text-align:center;margin:0 0 9px}.print-row{height:68px;display:grid;grid-template-columns:61px 1fr 75px;align-items:center;gap:7px;border:2px solid #3a949b;border-radius:9px;margin-bottom:5px;padding:3px 8px;background:#fffdf2;font-size:20px}.print-row img{height:100%;width:100%;object-fit:contain}.print-row strong{text-align:center;background:#d8f3ed;padding:8px;border-radius:8px}.notice{text-align:center;font-size:15px;padding:5px}@media print{.controls{display:none}body{background:#fff}.cards{padding:0;gap:12px}.print-card{border-width:5px;page-break-inside:avoid}.print-row{height:60px;font-size:17px}@page{size:landscape;margin:8mm}}</style></head><body><div class="controls"><button onclick="print()">Print A/B Cards</button></div><div class="notice">Give Schedule A and Schedule B to different students. Each card has only the times its holder knows.</div><div class="cards"><section class="print-card"><h1>Schedule A</h1><p>Ask your partner for the ? times.</p>${rows('A')}</section><section class="print-card"><h1>Schedule B</h1><p>Ask your partner for the ? times.</p>${rows('B')}</section></div></body></html>`;
 return html;
}
function downloadDetectiveCards(){let blob=new Blob([detCardsHTML()],{type:'text/html'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`Schedule_Detective_Level_${detLevel}_Partner_Cards.html`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
function printDetectiveCards(){let windowRef=window.open('','_blank');if(!windowRef){downloadDetectiveCards();return}windowRef.document.open();windowRef.document.write(detCardsHTML());windowRef.document.close()}
