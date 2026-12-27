// One public route per project. The three old case URLs are inbound aliases only.
;(()=>{
  const projects=document.getElementById('projects')
  if(!projects)return
  const visible=new Set([...projects.querySelectorAll(':scope > details[data-project-id]:not([hidden])')].map(row=>row.dataset.projectId))
  const has=key=>visible.has(key)
  if(!has('lift')||!has('finpulse')){
    const intro=document.getElementById('intro')
    if(intro){
      intro.dataset.en='I study automation at McMaster University. Here are my projects and engineering notes.'
      intro.dataset.z='我在麦克马斯特大学学习自动化。这里记录了我的作品和工程实践。'
      intro.textContent=document.documentElement.lang==='zh'?intro.dataset.z:intro.dataset.en
    }
  }
  const href=(key,page='')=>has(key)?'#build-'+key+(page?'/'+page:''):''
  window.FelixCases=Object.freeze({has,href})
  // Do not follow a bookmark into an unlisted model or an empty project sheet.
  function guard(event){
    const requested=location.hash.slice(1)
    const key=requested.startsWith('build-')?requested.slice(6).split('/')[0]:
      /^(lab|lift(?:-.*)?)$/.test(requested)?'lift':
      /^(lot|dashboard|parking(?:-.*)?)$/.test(requested)?'parking':
      /^(yu-monitor|finpulse(?:-.*)?)$/.test(requested)?'finpulse':''
    if((key&&!has(key))||(requested==='replays'&&!['lift','parking','finpulse'].some(has))){
      // A freshly published custom link may arrive in an already open older
      // tab. Keep that fragment for Reload until the document is re-read.
      if(!event||!requested.startsWith('build-')||['lift','parking','finpulse'].includes(key))
        history.replaceState(null,'','#projects')
      projects.scrollIntoView({behavior:'instant'})
    }
  }
  if(location.protocol!=='about:'){
    guard()
    window.addEventListener('popstate',guard)
    window.addEventListener('hashchange',guard)
  }
})()
