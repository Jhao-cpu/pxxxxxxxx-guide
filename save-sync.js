'use strict';
// 公开脚本。由固定书签在加载成功后调用，保持 runSaveSync 入口兼容。
// 刷新可用时只观察游戏自己的响应。冷却期间复用同一训练家上次同步的借出列表。
document.currentScript.runSaveSync = function saveBookmarklet() {
  if(!['https://pokecatch-online.app','https://pokecatch-online.pages.dev'].includes(location.origin))return alert('请在游戏页面点击书签');
  const D=document,Q=s=>D.querySelector(s),save=()=>localStorage.getItem('gachamon-save-v1');
  if(!save())return alert('请先进入游戏');
  const owner=s=>s.trainer?.id?JSON.stringify([s.trainer.id,s.trainer.since]):null;
  const player=owner(JSON.parse(save())),key='pcg-friend-loans-v1';
  const cached=()=>{
    if(!player)return;
    try{
      const x=JSON.parse(localStorage.getItem(key));
      if(x?.player===player&&Array.isArray(x.list)&&Number.isSafeInteger(x.at)&&x.at>0&&x.at<=Date.now())return x;
    }catch{}
  };
  const old=Q('#pcg-imp');old?.cancel?.();old?.remove();
  const d=D.createElement('div'),b=D.createElement('button');
  d.id='pcg-imp';d.style.cssText='position:fixed;z-index:2147483647;left:50%;top:16px;transform:translateX(-50%);width:max-content;max-width:92vw;padding:12px;border-radius:14px;background:#145c50;color:white;font:600 14px/1.5 sans-serif';
  b.style.cssText='margin-left:8px;color:#143;background:white;padding:5px;border-radius:8px';
  D.body.append(d);
  const tip=(x,n,fn)=>{d.textContent=x;if(n){b.textContent=n;b.onclick=fn;d.append(b);}};
  let stop=false,timer,original;
  const restore=()=>{clearTimeout(timer);if(window.fetch===watch)window.fetch=original;};
  d.cancel=()=>{stop=true;restore();};
  const cp=(s,n)=>{
    d.cancel();
    const ok=()=>{tip('✅ 已复制存档（'+n+'），回攻略页点导入');setTimeout(()=>d.remove(),7000);};
    const leg=()=>{const t=D.createElement('textarea');t.value=s;d.append(t);t.select();let a;try{a=D.execCommand('copy');}catch{}t.remove();if(a)ok();else tip(n,'点此复制',()=>cp(s,n));};
    try{navigator.clipboard.writeText(s).then(ok,leg);}catch{leg();}
  };
  const plain=()=>cp(save(),'未同步好友');
  const fail=x=>{if(stop)return;d.cancel();tip('好友未同步：'+x+'。请重试','仅复制存档',plain);};
  const finish=(list,cacheAt)=>{
    if(stop||!d.isConnected)return;
    if(!Array.isArray(list))return fail('响应异常');
    const current=JSON.parse(save());
    if(!current||owner(current)!==player)return fail('存档已切换');
    const fr=[];let count=0,neutral=0;
    for(const x of list)if((cacheAt||x?.status==='accepted')&&Array.isArray(x?.lend)&&x.lend.length){
      count+=x.lend.length;neutral+=x.lend.filter(m=>m&&!('taste' in m)).length;
      fr.push({uid:x.uid,name:x.name,tag:x.tag,pts:x.pts,since:x.since,fpIn:x.fpIn,lend:x.lend});
    }
    const at=cacheAt||Date.now();
    if(player&&!cacheAt){
      try{localStorage.setItem(key,JSON.stringify({player,at,list:fr}));}
      catch{try{localStorage.removeItem(key);}catch{}}
    }
    const source=cacheAt?'刷新冷却中，使用 '+new Date(at).toLocaleString()+' 的缓存，':'已刷新，';
    cp(JSON.stringify({...current,_friends:fr,_friendsAt:at,_friendsCached:!!cacheAt}),source+'借出'+count+'只'+(neutral?'，其中'+neutral+'只无口味':''));
  };
  function watch(...args){
    const result=original.apply(this,args);
    const url=String(args[0]?.url||args[0]).split('?')[0];
    if(url==='https://qglircqqrtgdvxawisoz.supabase.co/rest/v1/rpc/friends_list'){
      window.fetch=original;
      result.then(q=>q.ok?q.clone().json().then(finish):fail('HTTP '+q.status)).catch(()=>fail('刷新失败'));
    }
    return result;
  }
  const get=()=>Q('[data-fr-refresh]'),start=Date.now();
  if(!get()?.getClientRects().length)Q('#tabs [data-screen="friends"]')?.click();
  // 好友操作期间刷新和添加按钮会同时禁用，先等面板稳定再判断冷却。
  let disabledSince=null;
  function wait(){
    if(stop||!d.isConnected)return;
    const btn=get(),elapsed=Date.now()-start;
    const visible=!!btn?.getClientRects().length;
    if(!visible||btn.disabled){
      const busy=Q('[data-fr-form] [type=submit]:disabled,[data-fr-open-gifts]:disabled,[data-fr-send-all]:disabled');
      if(!visible||busy)disabledSince=null;
      else if(disabledSince===null)disabledSince=elapsed;
      if(disabledSince!==null&&elapsed-disabledSince>=750){
        const x=cached();
        if(x)return finish(x.list,x.at);
      }
      if(elapsed>310000||(!visible&&elapsed>3500))return fail('请登录游戏并打开好友列表');
      tip('等待好友刷新可用（已等'+Math.floor(elapsed/1000)+'秒，冷却最长5分钟）','仅复制存档',plain);
      timer=setTimeout(wait,1000);return;
    }
    original=window.fetch;
    if(!original)return fail('浏览器不支持请求');
    timer=setTimeout(()=>fail('刷新超时'),20000);
    tip('正在同步好友借出…','仅复制存档',plain);
    try{window.fetch=watch;btn.click();}catch{fail('刷新失败');}
  }
  wait();
};
