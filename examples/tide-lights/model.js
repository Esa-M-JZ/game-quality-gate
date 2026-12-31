// Shared by the playable sample and the replay test; no random or wall-clock dependency.
(function(root){
 const targets=['pearl','amber','jade'];
 const fresh=()=>({ids:[],complete:false,pendingEffects:0});
 const advance=(previous,action)=>{
   if(action.type==='start'||action.type==='restart')return fresh();
   if(action.type==='settle')return {...previous,pendingEffects:0};
   if(action.type!=='tap'||!targets.includes(action.target)||previous.ids.includes(action.target))return previous;
   const ids=[...previous.ids,action.target];return {ids,complete:ids.length===targets.length,pendingEffects:previous.pendingEffects+1};
 };
 const model={targets,fresh,advance};if(typeof module!=='undefined'&&module.exports)module.exports=model;else root.TideLights=model;
})(globalThis);
