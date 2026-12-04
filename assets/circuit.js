const ciPools=[[0,1,2,3,6,7],[1,2,3,4,5,6],[0,1,2,4,6,7]];
const ciPeople=['he','she','they','I','you','she'];
let ciLevel=1,ciCases=[],ciIndex=0,ciReviewing=false,ciDetailIndex=-1,ciPictureVisible=true,ciCueVisible=true,ciMissingAudio=new Set();
const ciTimeFor=id=>clockBank[id];
function ciPossessive(person){return {he:'his',she:'her',they:'their',I:'my',you:'your'}[person]}
function ciAction(person,id,conjugate){
 if(id===6)return `${conjugate?'does':'do'} ${ciPossessive(person)} homework`;
 const base=routines[id][0];if(!conjugate)return base;
 return base.replace(/^get /,'gets ').replace(/^go /,'goes ').replace(/^have /,'has ');
}
function ciQuestion(c){return `What time ${['he','she'].includes(c.person)?'does':'do'} ${c.person} ${ciAction(c.person,c.id,false)}?`}
function ciAnswer(c){let person=ciLevel===3?c.person:'I',third=['he','she'].includes(person),subject=person==='I'?'I':person[0].toUpperCase()+person.slice(1);return `${subject} ${ciAction(person,c.id,third)} at ${clockTimeWords(c.time)}.`}
function ciParts(c,stage){if(stage==='question')return ['What time',`${['he','she'].includes(c.person)?'does':'do'} ${c.person}`,`${ciAction(c.person,c.id,false)}?`];let person=ciLevel===3?c.person:'I',third=['he','she'].includes(person);return [person==='I'?'I':person[0].toUpperCase()+person.slice(1),ciAction(person,c.id,third),`at ${clockTimeWords(c.time)}.`]}
function ciDistractors(c,stage){let wrongId=(c.id+3)%8;if(stage==='question')return [`${ciAction(c.person,wrongId,false)}?`,`do ${c.person}`];let m=(c.time.minute+15)%60;return [`at ${clockTimeWords({hour:c.time.hour,minute:m})}.`,ciAction(ciLevel===3?c.person:'I',wrongId,ciLevel===3&&['he','she'].includes(c.person))]}
function ciNewStage(c){let correct=ciParts(c,c.stage),extras=ciLevel===1?[]:ciDistractors(c,c.stage);c.tiles=shuffle([...correct,...extras].map((text,n)=>({uid:`${c.id}-${c.stage}-${n}`,text})));c.placed=[];c.stageAttempts=0;c.stageDone=false;c.stageOutcome='';c.hint=''}
function enterCircuit(){show('circuit');ciLevel=1;ciReplay()}
function ciReplay(){let ids=shuffle(ciPools[ciLevel-1]);ciCases=ids.map((id,k)=>({id,time:ciTimeFor(id),person:ciLevel===3?ciPeople[k]:'you',stage:ciLevel===1?'answer':'question',result:'',hadMiss:false,stageDone:false,stageAttempts:0,placed:[],tiles:[],hint:''}));ciCases.forEach(ciNewStage);ciIndex=0;ciReviewing=false;ciDetailIndex=-1;ciPictureVisible=true;ciCueVisible=true;ciRender()}
function ciCurrent(){return ciCases[ciIndex]}
function ciPlace(uid){let c=ciCurrent();if(c.stageDone)return;let t=c.tiles.find(x=>x.uid===uid);if(!t||c.placed.includes(uid))return;c.placed.push(uid);ciRender()}
function ciRemove(uid){let c=ciCurrent();if(c.stageDone)return;c.placed=c.placed.filter(x=>x!==uid);ciRender()}
function ciUndo(){let c=ciCurrent();if(c.stageDone)return;c.placed.pop();ciRender()}
function ciClear(){let c=ciCurrent();if(c.stageDone)return;c.placed=[];ciRender()}
function ciHint(){let c=ciCurrent(),n=c.placed.length;c.hint=n===0?'Start with the person or question opener.':n===1?'Choose the action or the helper verb.':'Choose the routine or time phrase.';ciRender()}
function ciCheck(){let c=ciCurrent();if(c.stageDone)return;const attempt=c.placed.map(uid=>c.tiles.find(t=>t.uid===uid).text),correct=ciParts(c,c.stage);
 c.stageAttempts++;if(attempt.length===correct.length&&attempt.every((t,i)=>t===correct[i])){c.stageDone=true;c.stageOutcome='✓';beep('good');$('ciRoute').classList.add('ci-train-pulse');setTimeout(()=>$('ciRoute').classList.remove('ci-train-pulse'),850)}else{c.hadMiss=true;beep('bad');if(c.stageAttempts>=2){c.stageDone=true;c.stageOutcome='✗'}}
 if(c.stageDone&&(ciLevel===1||c.stage==='answer'))c.result=c.hadMiss?'✗':'✓';ciRender();
}
function ciContinue(){let c=ciCurrent();if(!c.stageDone||c.stage!=='question')return;c.stage='answer';ciNewStage(c);ciRender()}
function ciGoCase(){ciRender()}
function ciBack(){if(ciReviewing){if(ciDetailIndex>=0){ciDetailIndex=ciDetailIndex===0?-1:ciDetailIndex-1;ciRender()}else{ciReviewing=false;ciIndex=5;ciGoCase()}return}if(ciIndex>0){ciIndex--;ciGoCase()}}
function ciNext(){if(ciReviewing){if(ciDetailIndex>=0){ciDetailIndex=ciDetailIndex===5?-1:ciDetailIndex+1;ciRender()}else{ciLevel=ciLevel%3+1;ciReplay()}return}if(ciIndex<5){ciIndex++;ciGoCase()}else{ciReviewing=true;ciDetailIndex=-1;ciRender()}}
function ciReviewOnly(){ciReviewing=true;ciDetailIndex=-1;ciRender()}
function ciTogglePicture(){ciPictureVisible=!ciPictureVisible;ciRender()}
function ciToggleCue(){ciCueVisible=!ciCueVisible;ciRender()}
function ciSpeak(text,key){speechSynthesis?.cancel();function fallback(){let u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.82;let vs=speechSynthesis.getVoices();u.voice=vs.find(v=>v.lang==='en-US'&&/natural|premium|samantha|ava|google/i.test(v.name))||vs.find(v=>v.lang==='en-US')||null;speechSynthesis.speak(u)}if(ciMissingAudio.has(key)){fallback();return}let a=new Audio(`assets/audio/circuit/${key}.mp3`);a.onerror=()=>{ciMissingAudio.add(key);fallback()};a.play().catch(()=>{ciMissingAudio.add(key);fallback()})}
function ciListen(){let c=ciCases[ciReviewing&&ciDetailIndex>=0?ciDetailIndex:ciIndex],text=ciLevel===1?ciAnswer(c):`${ciQuestion(c)} ${ciAnswer(c)}`;ciSpeak(text,`model-${ciLevel}-${routines[c.id][1]}-${c.person}-${clockDigitalText(c.time).replace(':','')}`)}
function ciTileHTML(t,placed){return `<button class="ci-tile ${t.text.length>12?'long':''} ${placed?'in-route':''} ${placed&&ciCurrent().stageDone&&ciCurrent().stageOutcome==='✗'?'wrong':''}" draggable="true" ondragstart="event.dataTransfer.setData('text/plain','${t.uid}')" onclick="${placed?`ciRemove('${t.uid}')`:`ciPlace('${t.uid}')`}" data-uid="${t.uid}">${t.text}</button>`}
function ciDrawCables(){if(screen!=='circuit'||ciReviewing)return;let area=$('ciRoute').getBoundingClientRect(),buttons=[...$('ciPlaced').querySelectorAll('.ci-tile')],paths=[];
 for(let i=0;i<buttons.length-1;i++){let a=buttons[i].getBoundingClientRect(),b=buttons[i+1].getBoundingClientRect(),x1=a.right-area.left,y1=a.top+a.height/2-area.top,x2=b.left-area.left,y2=b.top+b.height/2-area.top;let bend=Math.max(16,Math.abs(x2-x1)/2);paths.push(`<path d="M${x1} ${y1} C${x1+bend} ${y1},${x2-bend} ${y2},${x2} ${y2}"/>`)}$('ciCables').innerHTML=paths.join('')}
function ciRender(){let c=ciCurrent();if(!c)return;$('ciProgress').textContent=`Level ${ciLevel} · ${ciReviewing?'Review':`Case ${ciIndex+1} of 6 · ${c.stage==='question'?'Question':'Answer'}`}`;
 $('ciPlay').classList.toggle('hidden',ciReviewing);$('ciReview').classList.toggle('hidden',!ciReviewing||ciDetailIndex>=0);$('ciDetail').classList.toggle('hidden',!ciReviewing||ciDetailIndex<0);
 if(ciReviewing){
  if(ciDetailIndex<0){$('ciReview').innerHTML=ciCases.map((a,k)=>`<button class="ci-review-card" onclick="ciDetailIndex=${k};ciRender()"><img src="${image(a.id)}" alt="${routines[a.id][0]}"><span class="ci-review-text">${a.result||'○'} ${ciLevel===1?ciAnswer(a):`${ciQuestion(a)}<br>${ciAnswer(a)}`}</span><span class="ci-review-person">${ciLevel===3?a.person.toUpperCase():'YOU → I'}</span></button>`).join('')}
  else{let a=ciCases[ciDetailIndex];$('ciDetail').innerHTML=`<img src="${image(a.id)}" alt="${routines[a.id][0]}"><div class="ci-detail-copy"><span>${a.result||'○'} ${a.person.toUpperCase()}</span><span>${ciLevel===1?'':ciQuestion(a)}</span><strong>${ciAnswer(a)}</strong><button onclick="ciListen()">♫ Listen</button><button onclick="ciDetailIndex=-1;ciRender()">All six cases</button></div>`}return;
 }
 $('ciImage').src=image(c.id);$('ciImage').alt=routines[c.id][0];$('ciImage').style.visibility=ciPictureVisible?'visible':'hidden';$('ciPerson').textContent=ciLevel===3?`Person: ${c.person.toUpperCase()} · ${routines[c.id][0]}`:`YOU ask · I answer · ${routines[c.id][0]}`;
 $('ciCue').textContent=ciCueVisible?(c.stage==='question'?'Build the complete question.':'Build the complete answer.'):'Cue hidden';$('ciHint').textContent=c.hint;
 $('ciPlaced').innerHTML=c.placed.length?c.placed.map(uid=>ciTileHTML(c.tiles.find(t=>t.uid===uid),true)).join(''):'<div class="ci-empty-slot">1 · Start</div><div class="ci-empty-slot">2 · Connect</div><div class="ci-empty-slot">3 · Finish</div>';$('ciTray').innerHTML=c.tiles.filter(t=>!c.placed.includes(t.uid)).map(t=>ciTileHTML(t,false)).join('');
 $('ciRoute').classList.toggle('lit',c.stageDone&&c.stageOutcome==='✓');$('ciContinue').classList.toggle('hidden',!(c.stageDone&&c.stage==='question'));
 let model=ciParts(c,c.stage).join(' ');$('ciResult').textContent=c.stageDone?`${c.stageOutcome} ${model} ${c.stage==='question'?'Say it, then Build Answer.':'Say it before Next.'}`:c.stageAttempts?`✗ Attempt ${c.stageAttempts} of 2. Adjust the tiles and Check again.`:'Tap or drag phrase tiles into the circuit, then Check.';
 requestAnimationFrame(ciDrawCables);
}
$('ciRoute').addEventListener('dragover',e=>e.preventDefault());$('ciRoute').addEventListener('drop',e=>{e.preventDefault();ciPlace(e.dataTransfer.getData('text/plain'))});new ResizeObserver(()=>requestAnimationFrame(ciDrawCables)).observe($('ciRoute'));window.addEventListener('resize',()=>requestAnimationFrame(ciDrawCables));
