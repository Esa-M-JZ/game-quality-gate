(function(){
 const {advance,fresh}=globalThis.TideLights;
 const board=document.getElementById('pool'), buttons=[...board.querySelectorAll('button')];
 const counter=document.getElementById('count'),cue=document.getElementById('cue');
 let state=fresh(),timer;
 function dispatch(action){
  const next=advance(state,action);state=next;
  counter.textContent=state.ids.length+' / 3';
  buttons.forEach(b=>{const lit=state.ids.includes(b.dataset.id);b.classList.toggle('lit',lit);b.setAttribute('aria-pressed',String(lit));});
  cue.textContent=state.complete?'潮池已亮。重开可检查上一轮的余光有没有留下。':'轻点三颗潮石。点空和重复点不计数。';
 }
 board.addEventListener('click',e=>{const target=e.target.closest('button')?.dataset.id??null;const before=state;
  dispatch({type:'tap',target});if(before!==state){clearTimeout(timer);timer=setTimeout(()=>dispatch({type:'settle'}),270);}
 });
 document.getElementById('again').addEventListener('click',()=>{clearTimeout(timer);dispatch({type:'restart'})});
 dispatch({type:'start'});
})();
