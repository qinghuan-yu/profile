(() => {
 const films = {mcmer: ['MCMer','One Constraint II','01:28'], dialograph: ['Dialograph','After the Pause II','01:17'], pianalysis:['Pianalysis','Paper Kite','00:57']};
 const btn = document.createElement('button');
 btn.type='button'; btn.className='rhine-image-button pv-watch'; btn.hidden=true;
 btn.setAttribute('aria-haspopup','dialog');
 const box = document.createElement('dialog'); box.className='pv-theatre';box.setAttribute('aria-labelledby','film-heading');
 box.innerHTML='<div class="pv-top"><span id="film-heading"></span><button type="button" aria-label="Close film">CLOSE ×</button></div><div class="pv-screen"></div><div class="pv-note"></div>';
 document.body.append(btn,box);
 let key='';
 const sync=()=>{
   const trigger=document.querySelector('.rhine-image-button:not(.pv-watch)');
   const k=trigger?.dataset.project || '';
   const meta=films[k];
   if(box.open && (key!==k || trigger?.hidden)) box.close();
   key=k;
   const hide=!meta || trigger.hidden; if(btn.hidden!==hide)btn.hidden=hide;
   if(meta && !btn.textContent.endsWith(meta[2]))btn.textContent='▶  WATCH FILM   '+meta[2];
 };
 new MutationObserver(sync).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','data-project']});
 sync();
 function release(){
   const v=box.querySelector('video');
   if(v){v.pause();window.setMCMerTracks(v,false);v.removeAttribute('src');v.load();v.remove()}
 }
 box.addEventListener('close',release);
 box.querySelector('button').onclick=()=>box.close();
 box.addEventListener('click',e=>{if(e.target===box)box.close()});
 window.addEventListener('keydown',e=>{if(box.open && e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();box.close()}},true);
 btn.addEventListener('click',()=>{
   if(!films[key])return;
   const [title,film]=films[key]; release();
   box.querySelector('#film-heading').textContent=title+'   /   '+film;
   box.querySelector('.pv-note').innerHTML=key==='mcmer'?'One missing constraint changes the optimum from 23 to 22. English and Chinese subtitles are available in the player.':key==='pianalysis'?"<a href=\"https://github.com/qinghuan-yu/Pianalysis\" target=\"_blank\" rel=\"noopener\">Paper Kite / 纸鸢 — Pianalysis 清棫</a> · Music licensed under <a href=\"https://creativecommons.org/licenses/by-nc/4.0/\" target=\"_blank\" rel=\"noopener\">CC BY-NC 4.0</a>. GeneralUser GS. Excerpted, edited, resampled and mixed with spatial effects and original sound design. Re-encoded for web playback.":'Fictional conversation. Original score and sound design. The mechanical sequence illustrates the analysis process.';
   const v=document.createElement('video');
   v.setAttribute('aria-label',film);v.controls=true;v.playsInline=true;
   window.setMCMerTracks(v,key==='mcmer');
   v.src=window.rhineBoot.asset('/pv/'+title+'.mp4');
   box.querySelector('.pv-screen').append(v);box.showModal();
   v.play().catch(()=>{});
 });
 window.addEventListener('pagehide',release);
})();