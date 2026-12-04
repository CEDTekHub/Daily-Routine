const tcPools=[[0,1,2,3,6,7],[1,2,3,4,5,6],[0,1,4,5,6,7]];
let tcLevel=1,tcSchedule=[],tcCases=[],tcIndex=0,tcReviewing=false,tcDetailIndex=-1,tcQuestionVisible=true,tcPictureVisible=true,tcScheduleVisible=true,tcHighlight=false,tcAudioMissing=new Set();
function tcMinutes(m){return {hour:Math.floor(m/60),minute:m%60}}
function tcTime(m){return clockDigitalText(tcMinutes(m))}
function tcWords(m){return clockTimeWords(tcMinutes(m))}
function tcQuestionText(c){return `Do you ${routines[c.id][0]} at ${tcWords(c.proposed)}?`}
function tcAnswerText(c){return c.truth?'Yes, I do.':`No, I don’t. I ${routines[c.id][0]} at ${tcWords(c.actual)}.`}
function enterTrueChange(){show('truechange');tcLevel=1;tcReplay()}
function tcReplay(){
 tcSchedule=detectiveBaseMinutes.map((t,id)=>({id,minutes:t+shuffle([-15,0,15])[0]}));
 for(let i=1;i<8;i++)tcSchedule[i].minutes=Math.max(tcSchedule[i].minutes,tcSchedule[i-1].minutes+15);
 const ids=shuffle(tcPools[tcLevel-1]),trueIds=new Set(shuffle(ids).slice(0,3));
 tcCases=ids.map(id=>{let actual=tcSchedule[id].minutes,truth=trueIds.has(id),proposed=truth?actual:actual+shuffle([-30,-15,15,30])[0];let choices=shuffle([actual,actual+15,actual-15]);return{id,actual,proposed,truth,choices,selection:null,correction:null,misses:[],result:''}});
 tcIndex=0;tcReviewing=false;tcDetailIndex=-1;tcQuestionVisible=tcLevel===1;tcPictureVisible=true;tcScheduleVisible=true;tcHighlight=tcLevel!==3;tcRender();
}
function tcChoose(choice){let c=tcCases[tcIndex];if(c.result)return;c.selection=choice;c.correction=null;tcRender()}
function tcChooseTime(m){let c=tcCases[tcIndex];if(c.result)return;c.correction=m;tcRender()}
function tcConfirm(){let c=tcCases[tcIndex];if(c.result)return;if(tcLevel===3&&!tcHighlight){$('tcFeedback').textContent='Tap the matching schedule row before Confirm.';return}if(!c.selection){$('tcFeedback').textContent='Choose TRUE or CHANGE first.';return}if(c.selection==='change'&&c.correction===null){$('tcFeedback').textContent='Select the actual schedule time before confirming CHANGE.';return}
 let correct=(c.selection==='true'&&c.truth)||(c.selection==='change'&&!c.truth&&c.correction===c.actual);
 if(correct){c.result='✓';beep('good')}else{c.misses.push(`${c.selection.toUpperCase()}${c.correction!==null?' · '+tcTime(c.correction):''}`);beep('bad');if(c.misses.length>=2)c.result='✗'}
 tcRender();
}
function tcGoCase(){tcQuestionVisible=tcLevel===1;tcHighlight=tcLevel!==3;tcRender()}
function tcBack(){if(tcReviewing){if(tcDetailIndex>=0){tcDetailIndex=tcDetailIndex===0?-1:tcDetailIndex-1;tcRender()}else{tcReviewing=false;tcIndex=5;tcGoCase()}return}if(tcIndex>0){tcIndex--;tcGoCase()}}
function tcNext(){if(tcReviewing){if(tcDetailIndex>=0){tcDetailIndex=tcDetailIndex===5?-1:tcDetailIndex+1;tcRender()}else{tcLevel=tcLevel%3+1;tcReplay()}return}if(tcIndex<5){tcIndex++;tcGoCase()}else{tcReviewing=true;tcDetailIndex=-1;tcRender()}}
function tcReviewOnly(){tcReviewing=true;tcDetailIndex=-1;tcRender()}
function tcToggleQuestion(){tcQuestionVisible=!tcQuestionVisible;tcRender()}
function tcTogglePicture(){tcPictureVisible=!tcPictureVisible;tcRender()}
function tcToggleSchedule(){tcScheduleVisible=!tcScheduleVisible;tcRender()}
function tcSelectEvidence(id){if(tcCases[tcIndex].id===id){tcHighlight=true;tcRender()}}
function tcSpeak(text,key){speechSynthesis?.cancel();function fallback(){let u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.82;let vs=speechSynthesis.getVoices();u.voice=vs.find(v=>v.lang==='en-US'&&/natural|premium|samantha|ava|google/i.test(v.name))||vs.find(v=>v.lang==='en-US')||null;speechSynthesis.speak(u)}if(tcAudioMissing.has(key)){fallback();return}let a=new Audio(`assets/audio/true-change/${key}.mp3`);a.onerror=()=>{tcAudioMissing.add(key);fallback()};a.play().catch(()=>{tcAudioMissing.add(key);fallback()})}
function tcReplayQuestion(){let c=tcCases[tcIndex];tcSpeak(tcQuestionText(c),`question-${routines[c.id][1]}-${tcTime(c.proposed).replace(':','')}`)}
function tcListen(){let c=tcCases[tcReviewing&&tcDetailIndex>=0?tcDetailIndex:tcIndex];tcSpeak(`${tcQuestionText(c)} ${tcAnswerText(c)}`,`model-${routines[c.id][1]}-${tcTime(c.actual).replace(':','')}-${tcTime(c.proposed).replace(':','')}`)}
function tcRender(){
 let c=tcCases[tcIndex];if(!c)return;$('tcProgress').textContent=`Level ${tcLevel} · ${tcReviewing?'Review':`Case ${tcIndex+1} of 6`}`;
 $('tcPlay').classList.toggle('hidden',tcReviewing);$('tcReview').classList.toggle('hidden',!tcReviewing||tcDetailIndex>=0);$('tcDetail').classList.toggle('hidden',!tcReviewing||tcDetailIndex<0);
 if(tcReviewing){
  if(tcDetailIndex<0){$('tcReview').innerHTML=tcCases.map((a,k)=>`<button class="tc-review-card" onclick="tcDetailIndex=${k};tcRender()"><img src="${image(a.id)}" alt="${routines[a.id][0]}"><span class="review-text">${a.result||'○'} ${tcQuestionText(a)}<br>${tcAnswerText(a)}</span><span class="review-times">Proposed ${tcTime(a.proposed)} · Schedule ${tcTime(a.actual)}</span></button>`).join('')}
  else{let a=tcCases[tcDetailIndex];$('tcDetail').innerHTML=`<img src="${image(a.id)}" alt="${routines[a.id][0]}"><div class="tc-detail-copy"><span>${a.result||'○'} ${tcQuestionText(a)}</span><strong>${tcAnswerText(a)}</strong><span>Proposed ${tcTime(a.proposed)} · Actual ${tcTime(a.actual)}</span><button onclick="tcListen()">♫ Listen</button><button onclick="tcDetailIndex=-1;tcRender()">All six cases</button></div>`}
  return;
 }
 $('tcImage').src=image(c.id);$('tcImage').alt=routines[c.id][0];$('tcImage').style.visibility=tcPictureVisible?'visible':'hidden';
 $('tcQuestion').textContent=tcQuestionVisible||c.result?tcQuestionText(c):'Listen, then decide. Use Show Question if needed.';
 let neighbors=[c.id-1,c.id,c.id+1,c.id+2].filter(id=>id>=0&&id<8);while(neighbors.length<4)neighbors.unshift(Math.max(0,neighbors[0]-1));
 $('tcRows').innerHTML=tcScheduleVisible?neighbors.map(id=>`<button class="tc-schedule-row ${c.id===id&&tcHighlight?'target':''}" onclick="tcSelectEvidence(${id})"><img src="${image(id)}" alt=""><span>${routines[id][0]}</span><b>${tcTime(tcSchedule[id].minutes)}</b></button>`).join(''):'<div class="tc-schedule-row">Schedule hidden. Press Show Schedule.</div>';
 $('tcTrue').classList.toggle('selected',c.selection==='true');$('tcChange').classList.toggle('selected',c.selection==='change');
 $('tcCorrection').classList.toggle('hidden',c.selection!=='change'||!!c.result);
 $('tcTimes').innerHTML=c.choices.map(m=>`<button class="${c.correction===m?'selected':''}" onclick="tcChooseTime(${m})">${tcTime(m)}</button>`).join('');
 $('tcAttempts').textContent=`Attempts: ${c.misses.length+(c.result==='✓'?1:0)} of 2 ${c.misses.length?'✗ '+c.misses.join(' / '):''}`;
 $('tcFeedback').textContent=c.result?`${c.result} ${c.result==='✓'?'Correct. Say the complete response.':'Model shown. Discuss the evidence.'}`:c.misses.length?'✗ Try once more. The previous mark stays visible.':tcLevel===3&&!tcHighlight?'Tap the matching schedule row, then decide.':'Inspect the schedule and choose.';
 $('tcModel').textContent=c.result?`${tcQuestionText(c)} ${tcAnswerText(c)}`:'The model appears after Confirm.';
}
