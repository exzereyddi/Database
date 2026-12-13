(() => {
  const dictionary=window.HNS_EN || {};
  const reverse=Object.fromEntries(Object.entries(dictionary).map(([ru,en])=>[en,ru]));
  const textRecords=new WeakMap();
  const attributeRecords=new WeakMap();
  const selectors='.compact-header,.search-container,.filters-panel,thead,.table-footer,.modal-overlay,.select-popover,.skip-link';
  const attributes=['title','aria-label','placeholder','alt'];
  const normalized=value=>value.trim().replace(/\s+/g,' ');
  let language=localStorage.getItem('hns-language')==='en'?'en':'ru';
  let pending=false;
  let observer=null;

  function canonical(value) {
    const text=normalized(value);
    if(reverse[text])return reverse[text];
    let m=text.match(/^\((\d+) alts\)$/);
    if(m){const n=Number(m[1]);const suffix=n%100>=11&&n%100<=19?'ов':n%10===1?'':n%10>=2&&n%10<=4?'а':'ов';return `(${n} твинк${suffix})`;}
    m=text.match(/^(\d+–\d+) of (\d+) player groups$/);
    if(m)return `${m[1]} из ${m[2]} групп игроков`;
    return text;
  }

  function translate(value) {
    const text=canonical(value);
    if(language==='ru')return text;
    if(dictionary[text])return dictionary[text];
    let m=text.match(/^\((\d+) твинк(?:ов|а)?\)$/);
    if(m)return `(${m[1]} alts)`;
    m=text.match(/^(\d+–\d+) из (\d+) групп игроков$/);
    if(m)return `${m[1]} of ${m[2]} player groups`;
    m=text.match(/^Показать (\d+) твинк(?:ов|а)?$/);
    if(m)return `Show ${m[1]} alternate accounts`;
    m=text.match(/^(Steam ID|Никнейм): (старые → новые|новые → старые|А → Я|Я → А)\. Нажмите, чтобы изменить порядок$/);
    if(m)return `${m[1]==='Никнейм'?'Nickname':m[1]}: ${{'старые → новые':'oldest first','новые → старые':'newest first','А → Я':'A → Z','Я → А':'Z → A'}[m[2]]}. Click to change order`;
    if(text==='Сортировать по номеру Steam-аккаунта')return 'Sort by Steam account number';
    if(text==='Сортировать по нику')return 'Sort by nickname';
    if(text.startsWith('— '))return '— '+(dictionary[text.slice(2)] || text.slice(2));
    const colon=text.indexOf(': ');
    if(colon>0 && dictionary[text.slice(colon+2)])return text.slice(0,colon+2)+dictionary[text.slice(colon+2)];
    return text;
  }

  function textNode(node) {
    if(!node.nodeValue.trim())return;
    const current=node.nodeValue;
    const record=textRecords.get(node);
    const original=record && current===record.rendered?record.original:current;
    const translated=translate(original);
    const result=original.match(/^\s*/)[0]+translated+original.match(/\s*$/)[0];
    textRecords.set(node,{original,rendered:result});
    if(current!==result)node.nodeValue=result;
  }

  function elementAttributes(element) {
    let records=attributeRecords.get(element);
    if(!records){records={};attributeRecords.set(element,records);}
    for(const name of attributes){
      if(!element.hasAttribute(name))continue;
      const current=element.getAttribute(name);
      if(!current.trim())continue;
      const record=records[name];
      const original=record && current===record.rendered?record.original:current;
      const result=translate(original);
      records[name]={original,rendered:result};
      if(current!==result)element.setAttribute(name,result);
    }
  }

  function tree(root) {
    elementAttributes(root);
    root.querySelectorAll('[title],[aria-label],[placeholder],[alt]').forEach(elementAttributes);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(!node.parentElement.closest('script,style,[data-no-i18n],.changelog-list'))textNode(node);
    }
  }

  function refresh() {
    document.documentElement.lang=language;
    document.querySelectorAll(selectors).forEach(tree);
    document.querySelectorAll('#playersTableBody .no-results,#playersTableBody .proof-btn').forEach(tree);
    document.querySelectorAll('#playersTableBody [title],#playersTableBody [aria-label]').forEach(elementAttributes);
    const button=document.getElementById('languageToggle');
    if(button){
      const target=language==='ru'?'EN':'RU';
      if(button.textContent!==target)button.textContent=target;
      const label=language==='ru'?'Switch to English':'Переключить на русский';
      if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
      if(button.title!==label)button.title=label;
    }
  }

  function schedule() {
    if(pending)return;
    pending=true;
    queueMicrotask(()=>{pending=false;refresh();});
  }

  function setLanguage(next) {
    if(!['ru','en'].includes(next))return;
    window.closeSelect?.();
    language=next;
    localStorage.setItem('hns-language',language);
    refresh();
    window.refreshCustomSelects?.();
    refresh();
    document.dispatchEvent(new CustomEvent('hns:languagechange',{detail:{language}}));
  }

  window.HNSI18N={get language(){return language;},setLanguage,translate,refresh};
  document.documentElement.lang=language;
  document.addEventListener('DOMContentLoaded',()=>{
    const button=document.createElement('button');
    button.id='languageToggle';button.type='button';button.className='header-icon language-switch';button.dataset.noI18n='';
    button.addEventListener('click',()=>setLanguage(language==='ru'?'en':'ru'));
    document.querySelector('.header-tools').append(button);
    observer=new MutationObserver(schedule);
    const observe=root=>observer.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attributes});
    document.querySelectorAll(selectors).forEach(observe);
    new MutationObserver(records=>{
      for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1 && node.matches('.select-popover'))observe(node);
      schedule();
    }).observe(document.body,{childList:true});
    refresh();
  });
})();
