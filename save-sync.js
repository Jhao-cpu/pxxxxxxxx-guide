'use strict';
// 只读游戏本地数据，保留旧加载器入口。
document.currentScript.runSaveSync = function saveBookmarklet() {
  if(!['https://pokecatch-online.app','https://pokecatch-online.pages.dev'].includes(location.origin))return alert('请在游戏页面点击书签');
  const D=document,Q=s=>D.querySelector(s),save=()=>localStorage.getItem('gachamon-save-v1');
  if(!save())return alert('请先进入游戏');
  const owner=s=>s.trainer?.id?JSON.stringify([s.trainer.id,s.trainer.since]):null;
  const json=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}};
  const account=()=>json('pokecatch-cloud-user')?.user;
  const player=owner(JSON.parse(save())),user=account();
  const old=Q('#pcg-imp');old?.cancel?.();old?.remove();
  const d=D.createElement('div'),b=D.createElement('button');
  d.id='pcg-imp';d.style.cssText='position:fixed;z-index:2147483647;left:50%;top:16px;transform:translateX(-50%);width:max-content;max-width:92vw;padding:12px;border-radius:14px;background:#145c50;color:white;font:600 14px/1.5 sans-serif';
  b.style.cssText='margin-left:8px;color:#143;background:white;padding:5px;border-radius:8px';
  D.body.append(d);
  const tip=(x,n,fn)=>{d.textContent=x;if(n){b.textContent=n;b.onclick=fn;d.append(b);}};
  let timer;
  d.cancel=()=>clearTimeout(timer);
  const cp=(s,n)=>{
    d.cancel();
    const ok=()=>{
      tip('✅ 已复制存档（'+n+'），回攻略页点导入',n==='未同步好友'?null:'重新同步好友',()=>wait(Date.now(),true));
      timer=setTimeout(()=>d.remove(),10000);
    };
    const leg=()=>{const t=D.createElement('textarea');t.value=s;d.append(t);t.select();let a;try{a=D.execCommand('copy');}catch{}t.remove();if(a)ok();else tip(n,'点此复制',()=>cp(s,n));};
    try{navigator.clipboard.writeText(s).then(ok,leg);}catch{leg();}
  };
  const plain=()=>{const raw=save();if(raw)cp(raw,'未同步好友');else tip('请先进入游戏');};
  // 游戏先合并增量响应再写入本机。只复制借出所需字段，不带出云账号信息。
  function wait(start,again){
    d.cancel();
    if(!d.isConnected)return;
    const x=json('pokecatch-cloud-friends'),id=account();
    if(user&&id!==user)return tip('账号已切换，请重新点书签');
    if(player&&id&&x?.user===id&&Number.isSafeInteger(x.at)&&x.at>0&&x.at<=Date.now()&&
       (!again||x.at>=start)&&Array.isArray(x.friends)&&x.friends.every(f=>f?.uid&&f.status&&!f.same)){
      const current=json('gachamon-save-v1');
      if(!current||owner(current)!==player)return tip('存档已切换，请重新点书签');
      const fr=[];let count=0;
      for(const f of x.friends)if(f.status==='accepted'&&Array.isArray(f.lend)&&f.lend.length){
        const {uid,name,tag,pts,since,fpIn,lend}=f;
        fr.push({uid,name,tag,pts,since,fpIn,lend});
        count+=lend.length;
      }
      return cp(JSON.stringify({...current,_friends:fr,_friendsAt:x.at,_friendsCached:true}),'借出'+count+'只，游戏缓存于'+new Date(x.at).toLocaleString());
    }
    if(Date.now()-start>=30000||!player)return tip('未读到好友数据，等游戏更新列表后再点书签','仅复制存档',plain);
    if(!b.isConnected||b.textContent!=='仅复制存档')tip('请切到游戏好友页，等列表更新后自动复制（最多 30 秒）','仅复制存档',plain);
    timer=setTimeout(()=>wait(start,again),500);
  }
  wait(Date.now(),false);
};
