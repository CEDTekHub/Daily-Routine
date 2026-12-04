// Every displayed analog, digital, and spoken time is derived from the same {hour,minute} value.
const clockBank=[
 {id:0,hour:6,minute:30},{id:1,hour:6,minute:45},{id:2,hour:7,minute:15},
 {id:3,hour:12,minute:0},{id:4,hour:16,minute:15},{id:5,hour:18,minute:30},
 {id:6,hour:20,minute:30},{id:7,hour:21,minute:0}
];
const clockNumbers=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const clockMinuteWords={0:'',15:'fifteen',30:'thirty',45:'forty-five'};
const clockTimeWords=t=>`${clockNumbers[t.hour%12||12]}${t.minute?' '+clockMinuteWords[t.minute]:" o’clock"}`;
const clockDigitalText=t=>`${t.hour%12||12}:${String(t.minute).padStart(2,'0')}`;
const clockSentenceText=c=>`I ${routines[c.id][0]} at ${clockTimeWords(c)}.`;
function analogSVG(time,label='Analog clock'){
 const hourAngle=((time.hour%12)+time.minute/60)*30,minuteAngle=time.minute*6;
 const ticks=Array.from({length:12},(_,i)=>{let a=i*30*Math.PI/180,x1=100+75*Math.sin(a),y1=100-75*Math.cos(a),x2=100+86*Math.sin(a),y2=100-86*Math.cos(a);return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0a4752" stroke-width="${i%3===0?4:3}" stroke-linecap="round"/>`}).join('');
 return `<svg viewBox="0 0 200 200" role="img" aria-label="${label}: ${clockDigitalText(time)}" xmlns="http://www.w3.org/2000/svg"><circle cx="100" cy="100" r="96" fill="#b88313" stroke="#fce480" stroke-width="6"/><circle cx="100" cy="100" r="84" fill="#fff7db" stroke="#006c75" stroke-width="6"/>${ticks}<line x1="100" y1="106" x2="100" y2="47" stroke="#087680" stroke-width="7" stroke-linecap="round" transform="rotate(${minuteAngle} 100 100)"/><line x1="100" y1="106" x2="100" y2="63" stroke="#094851" stroke-width="10" stroke-linecap="round" transform="rotate(${hourAngle} 100 100)"/><circle cx="100" cy="100" r="8" fill="#f1af21" stroke="#09515a" stroke-width="2"/></svg>`;
}
let clockLevel=1,clockCases=[],clockIndex=0,clockReviewing=false,clockDetail=-1,clockSelected={hour:7,minute:0},clockShowDigital=true,clockShowSentence=true;
function previewClock(){const img=$('clockPreviewImage');img.src=image(1);$('clockPreviewFace').innerHTML=analogSVG(clockBank[1],'Preview clock');}
previewClock();
function enterClock(){show('clock');clockLevel=1;clockReplay()}
function clockMakeCases(){
 // Six cases per level; together the levels cover all eight routines.
 const pools=[[0,1,2,3,6,7],[1,2,3,4,5,6],[0,2,4,5,6,7]];
 clockCases=shuffle(pools[clockLevel-1]).map(id=>{
  const source=clockBank[id],current={...source};
  if(clockLevel===1){const diffs=[15,30,-15,-30];const times=shuffle(diffs).slice(0,2).map(d=>{let total=(source.hour*60+source.minute+d+1440)%1440;return {hour:Math.floor(total/60),minute:total%60}});current.choices=shuffle([source,...times]).map(t=>({...t}));}
  if(clockLevel===2){const other=shuffle(clockBank.filter(t=>t.id!==id))[0];const altTime=clockBank.find(t=>t.hour!==source.hour||t.minute!==source.minute);current.choices=shuffle([{id,hour:source.hour,minute:source.minute,kind:'right'},{id:other.id,hour:source.hour,minute:source.minute,kind:'routine'},{id,hour:altTime.hour,minute:altTime.minute,kind:'time'}]);}
  current.misses=[];current.result='';return current;
 });clockIndex=0;clockReviewing=false;clockDetail=-1;clockResetSelection();clockRender();
}
function clockReplay(){clockMakeCases()}
function clockResetSelection(){let target=clockCases[clockIndex];if(!target)return;let total=(target.hour*60+target.minute+15)%1440;clockSelected={hour:Math.floor(total/60),minute:total%60};}
function clockCorrect(c){return !!c.result}
function clockBack(){if(clockReviewing){if(clockDetail>=0){clockDetail=clockDetail===0?-1:clockDetail-1;clockRender()}else{clockReviewing=false;clockIndex=clockCases.length-1;clockResetSelection();clockRender()}return}if(clockIndex>0){clockIndex--;clockResetSelection();clockRender()}}
function clockNext(){if(clockReviewing){if(clockDetail>=0){clockDetail=clockDetail===clockCases.length-1?-1:clockDetail+1;clockRender()}else{clockLevel=clockLevel%3+1;clockMakeCases()}return}if(clockIndex<clockCases.length-1){clockIndex++;clockResetSelection();clockRender()}else{clockReviewing=true;clockDetail=-1;clockRender()}}
function clockChoose(k){let c=clockCases[clockIndex];if(clockCorrect(c)||c.misses.includes(k))return;let chosen=c.choices[k],correct=clockLevel===1?chosen.hour===c.hour&&chosen.minute===c.minute:chosen.kind==='right';if(correct){c.result='✓';beep('good')}else{c.misses.push(k);beep('bad');if(c.misses.length>=2)c.result='✗'}clockRender()}
function adjustClock(hours,quarters){let c=clockCases[clockIndex];if(clockCorrect(c))return;let total=(clockSelected.hour*60+clockSelected.minute+hours*60+quarters*15+1440)%1440;clockSelected={hour:Math.floor(total/60),minute:total%60};clockRender()}
function checkClock(){let c=clockCases[clockIndex];if(clockCorrect(c))return;if(clockSelected.hour===c.hour&&clockSelected.minute===c.minute){c.result='✓';beep('good')}else{c.misses.push(clockDigitalText(clockSelected));beep('bad');if(c.misses.length>=2)c.result='✗'}clockRender()}
function clockToggleDigital(){clockShowDigital=!clockShowDigital;clockRender()}
function clockToggleSentence(){clockShowSentence=!clockShowSentence;clockRender()}
function clockReviewOnly(){clockReviewing=true;clockDetail=-1;clockRender()}
const clockMissingRecordings=new Set();
function clockListen(){let c=clockCases[clockDetail>=0&&clockReviewing?clockDetail:clockIndex];if(!c)return;let key=`${routines[c.id][1]}-${String(c.hour).padStart(2,'0')}${String(c.minute).padStart(2,'0')}`,words=clockSentenceText(c);speechSynthesis?.cancel();function fallback(){const voice=new SpeechSynthesisUtterance(words);voice.lang='en-US';voice.rate=.82;let vs=speechSynthesis.getVoices();voice.voice=vs.find(v=>v.lang==='en-US'&&/natural|premium|samantha|ava|google/i.test(v.name))||vs.find(v=>v.lang==='en-US')||null;speechSynthesis.speak(voice)}if(clockMissingRecordings.has(key)){fallback();return}let clip=new Audio(`assets/audio/clock/${key}.mp3`);clip.onerror=()=>{clockMissingRecordings.add(key);fallback()};clip.play().catch(()=>{clockMissingRecordings.add(key);fallback()})}
function clockChoiceText(choice){return clockLevel===1?clockDigitalText(choice):clockSentenceText(choice)}
function clockRender(){
 const c=clockCases[clockIndex];if(!c)return;
 $('clockProgress').textContent=`Level ${clockLevel} · ${clockReviewing?'Review':`Case ${clockIndex+1} of ${clockCases.length}`}`;
 $('clockPlay').classList.toggle('hidden',clockReviewing);$('clockReview').classList.toggle('hidden',!clockReviewing||clockDetail>=0);$('clockReviewDetail').classList.toggle('hidden',!clockReviewing||clockDetail<0);
 $('clockTeacher').classList.remove('hidden');
 if(clockReviewing){
  if(clockDetail<0){$('clockReview').innerHTML=clockCases.map((v,k)=>`<button class="clock-review-card" onclick="clockDetail=${k};clockRender()"><img src="${image(v.id)}" alt="${routines[v.id][0]}">${analogSVG(v,`Case ${k+1} clock`)}<span class="review-sentence">${v.result||'○'} ${clockSentenceText(v)}</span><span class="review-time">${clockDigitalText(v)}</span></button>`).join('')}
  else{let v=clockCases[clockDetail];$('clockReviewDetail').innerHTML=`<img src="${image(v.id)}" alt="${routines[v.id][0]}">${analogSVG(v,'Review clock')}<div class="clock-detail-copy"><div class="clock-sentence">${v.result||'○'} ${clockSentenceText(v)}</div><div class="clock-digital">${clockDigitalText(v)}</div><button onclick="clockListen()">♫ Listen</button><button onclick="clockDetail=-1;clockRender()">All six cards</button></div>`}
  return;
 }
 const won=clockCorrect(c),displayClock=clockLevel===3&&!won?clockSelected:c;
 $('clockRoutineImage').src=image(c.id);$('clockRoutineImage').alt=`Picture of ${routines[c.id][0]}`;
 $('clockPhrase').textContent=routines[c.id][0];$('clockFace').innerHTML=analogSVG(displayClock,'Playable clock');
 $('clockDigital').textContent=(clockShowDigital&&(won||clockLevel===3&&c.misses.length))?clockDigitalText(c):'Digital time hidden';
 $('clockSentence').textContent=clockShowSentence&&(clockLevel===3||won)?clockSentenceText(c):'Say the complete sentence after solving.';
 $('clockQuestion').textContent=clockLevel===1?'Read the clock. Choose the matching digital time.':clockLevel===2?'Power the sentence. Choose the matching routine and time.':'Set the analog clock to match the sentence. Press Check.';
 $('clockAnswers').classList.toggle('hidden',clockLevel===3);$('clockSet').classList.toggle('hidden',clockLevel!==3);
 $('clockAnswers').innerHTML=clockLevel===3?'':c.choices.map((choice,k)=>`<button class="${c.misses.includes(k)?'wrong':won&&(clockLevel===1?choice.hour===c.hour&&choice.minute===c.minute:choice.kind==='right')?'correct':''}" ${won?'disabled':''} onclick="clockChoose(${k})">${clockChoiceText(choice)} ${c.misses.includes(k)?'✗':won&&(clockLevel===1?choice.hour===c.hour&&choice.minute===c.minute:choice.kind==='right')?'✓':''}</button>`).join('');
 $('clockFeedback').textContent=won?`${c.result} ${c.result==='✓'?'Correct! Say the model sentence, then press Next.':'The model is shown. Say it, then press Next.'}`:c.misses.length?`✗ Try once more. ${clockLevel===3?`Previous setting: ${c.misses[0]}`:''}`:clockLevel===3?'Use the large controls, then Check.':'';
 $('clock').querySelector('.clock-stage').classList.toggle('power-one',won&&clockLevel===1);$('clock').querySelector('.clock-stage').classList.toggle('power-all',won&&clockLevel!==1);
}
