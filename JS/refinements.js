function makeFlag(code) {
  const image=document.createElement('img');
  image.src='assets/flags/'+code+'.png?v=2';image.width=20;image.height=14;image.alt='';image.className='local-flag';
  return image;
}

const customSelects = [];
let openSelect = null;

function displayOption(option) {
  const match = option.textContent.match(/^\[([A-Z]{2})\]\s*(.*)$/);
  return match ? {text:match[2], code:match[1]} : {text:option.textContent, code:''};
}

function refreshCustomSelects() {
  customSelects.forEach(control => {
    const option = control.select.selectedOptions[0];
    control.text.replaceChildren();
    const code = option && control.select.id.toLowerCase().includes('country') ? emojiFlagToCountryCode(option.value) : null;
    if (code) control.text.append(makeFlag(code));
    const label = document.createElement('span');
    label.textContent = option ? displayOption(option).text : 'Выбрать';
    control.text.append(label);
    control.button.title = control.text.textContent;
    control.button.classList.toggle('has-value', !!control.select.value);
  });
}
window.refreshCustomSelects = refreshCustomSelects;

function closeSelect(restoreFocus = false) {
  if (!openSelect) return;
  const previous = openSelect;
  openSelect = null;
  previous.menu.hidden = true;
  previous.button.setAttribute('aria-expanded','false');
  previous.button.removeAttribute('aria-activedescendant');
  if (restoreFocus) previous.button.focus({preventScroll:true});
}

function chooseOption(control, option) {
  control.select.value = option.value;
  control.select.dispatchEvent(new Event('change', {bubbles:true}));
  refreshCustomSelects();
  closeSelect(true);
}

function highlightOption(control, index, scroll = false) {
  if (!control.visibleOptions.length) return;
  control.active = Math.max(0, Math.min(index,control.visibleOptions.length - 1));
  control.list.querySelectorAll('.custom-option').forEach((el,i) => el.classList.toggle('keyboard-active',i === control.active));
  const active = control.list.querySelectorAll('.custom-option')[control.active];
  control.button.setAttribute('aria-activedescendant',active.id);
  if (control.search) control.search.setAttribute('aria-activedescendant',active.id);
  if (scroll) active.scrollIntoView({block:'nearest'});
}

function renderOptions(control) {
  const query = (control.search?.value || '').trim().toLocaleLowerCase('ru');
  control.visibleOptions = [...control.select.options].filter(option => !option.disabled && option.textContent.toLocaleLowerCase('ru').includes(query));
  control.list.replaceChildren();
  control.visibleOptions.forEach((option,index) => {
    const data = displayOption(option);
    const item = document.createElement('div');
    item.className='custom-option';
    item.id=control.list.id+'-'+index;
    item.setAttribute('role','option');
    item.setAttribute('aria-selected',String(option.value === control.select.value));
    const code = control.select.id.toLowerCase().includes('country') ? emojiFlagToCountryCode(option.value) : null;
    if(code)item.append(makeFlag(code));
    const label=document.createElement('span');label.className='option-label';label.textContent=data.text;item.append(label);
    if(data.code && !code){const code=document.createElement('small');code.textContent=data.code;item.append(code);}
    const check=document.createElement('span');check.className='option-check';check.textContent='✓';check.setAttribute('aria-hidden','true');item.append(check);
    item.addEventListener('click',() => chooseOption(control,option));
    item.addEventListener('pointermove',() => highlightOption(control,index));
    control.list.append(item);
  });
  if(!control.visibleOptions.length){const empty=document.createElement('div');empty.className='select-empty';empty.textContent='Ничего не найдено';control.list.append(empty);}
  highlightOption(control,Math.max(0,control.visibleOptions.findIndex(option => option.value === control.select.value)));
}

function openSelectMenu(control, first = false) {
  if (openSelect === control) {closeSelect();return;}
  closeSelect();
  openSelect=control;
  control.menu.hidden=false;
  control.button.setAttribute('aria-expanded','true');
  if(control.search)control.search.value='';
  renderOptions(control);
  const rect=control.button.getBoundingClientRect();
  const width=Math.min(Math.max(rect.width,240),window.innerWidth - 24);
  const below=window.innerHeight-rect.bottom-14;
  const above=rect.top-14;
  const upwards=below<240 && above>below;
  const maxHeight=Math.min(350,upwards ? above : below);
  control.menu.style.width=width+'px';
  control.menu.style.maxHeight=maxHeight+'px';
  control.menu.style.left=Math.max(12,Math.min(rect.left,window.innerWidth-width-12))+'px';
  control.menu.style.top='auto';control.menu.style.bottom='auto';
  if(upwards)control.menu.style.bottom=(window.innerHeight-rect.top+6)+'px';
  else control.menu.style.top=(rect.bottom+6)+'px';
  if(first)highlightOption(control,0);
  (control.search || control.list).focus({preventScroll:true});
  const selected=control.list.querySelector('.keyboard-active');
  if(selected)selected.scrollIntoView({block:'nearest'});
}

function enhanceSelect(select) {
  const wrapper=document.createElement('div');wrapper.className='custom-select';
  if(select.classList.contains('sort-select'))wrapper.classList.add('in-modal');
  const button=document.createElement('button');button.type='button';button.className='custom-select-trigger';
  button.id=select.id+'-trigger';button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');
  const label=document.querySelector(`label[for="${select.id}"]`);
  button.setAttribute('aria-label',select.getAttribute('aria-label') || label?.textContent.trim() || 'Выбрать');
  if(label)label.htmlFor=button.id;
  const text=document.createElement('span');text.className='select-value';button.append(text);
  const chevron=document.createElement('span');chevron.className='select-chevron';chevron.setAttribute('aria-hidden','true');button.append(chevron);
  const menu=document.createElement('div');menu.className='select-popover';menu.hidden=true;
  const list=document.createElement('div');list.className='custom-options';list.id=select.id+'-options';list.setAttribute('role','listbox');list.setAttribute('aria-label',button.getAttribute('aria-label'));list.tabIndex=-1;
  button.setAttribute('aria-controls',list.id);
  let search=null;
  if(select.options.length>8){
    search=document.createElement('input');search.type='search';search.className='select-search';search.autocomplete='off';search.spellcheck=false;
    search.placeholder=select.id.toLowerCase().includes('country')?'Найти страну…':'Найти чит…';
    search.setAttribute('aria-label',search.placeholder);search.setAttribute('role','combobox');search.setAttribute('aria-autocomplete','list');search.setAttribute('aria-expanded','true');search.setAttribute('aria-controls',list.id);
    menu.append(search);
  }
  menu.append(list);document.body.append(menu);
  select.before(wrapper);wrapper.append(button,select);select.hidden=true;select.tabIndex=-1;select.setAttribute('aria-hidden','true');
  const control={select,button,text,menu,list,search,visibleOptions:[],active:0};customSelects.push(control);
  button.addEventListener('click',() => openSelectMenu(control));
  button.addEventListener('keydown',e => {if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openSelectMenu(control,e.key==='ArrowDown');}});
  search?.addEventListener('input',() => renderOptions(control));
  select.addEventListener('change',refreshCustomSelects);
}

document.addEventListener('keydown',event => {
  if(!openSelect)return;
  const control=openSelect;
  if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closeSelect(true);return;}
  if(event.key==='Tab'){closeSelect(true);return;}
  if(!control.menu.contains(event.target) && event.target!==control.button)return;
  const keys=['ArrowDown','ArrowUp','Home','End','Enter'];
  if(!keys.includes(event.key))return;
  if(event.target===control.search && ['Home','End'].includes(event.key))return;
  event.preventDefault();event.stopImmediatePropagation();
  if(event.key==='Enter'){const option=control.visibleOptions[control.active];if(option)chooseOption(control,option);return;}
  const next=event.key==='Home'?0:event.key==='End'?control.visibleOptions.length-1:control.active+(event.key==='ArrowDown'?1:-1);
  highlightOption(control,next,true);
},true);
document.addEventListener('click',event => {if(openSelect && !openSelect.menu.contains(event.target) && !openSelect.button.contains(event.target))closeSelect();});
document.addEventListener('scroll',event => {if(openSelect && !openSelect.menu.contains(event.target))closeSelect();},true);
window.addEventListener('resize',() => closeSelect());

document.addEventListener('DOMContentLoaded',async () => {
  await Promise.resolve();
  document.querySelectorAll('select').forEach(enhanceSelect);
  document.querySelectorAll('[data-country]').forEach(button => {
    const code=emojiFlagToCountryCode(button.dataset.country);
    if(code)button.prepend(makeFlag(code));
  });
  refreshCustomSelects();
  document.querySelectorAll('[data-column-sort]').forEach(button => button.addEventListener('click',() => {
    const key=button.dataset.columnSort;
    if(key==='steam'){
      dbInstance.steamSort=dbInstance.steamSort==='asc'?'desc':dbInstance.steamSort==='desc'?null:'asc';
      dbInstance.sortFilters.alpha='';
    }else{
      dbInstance.steamSort=null;
      dbInstance.sortFilters.alpha=dbInstance.sortFilters.alpha==='asc'?'desc':dbInstance.sortFilters.alpha==='desc'?'':'asc';
    }
    dbInstance.applySorting();
  }));
  dbInstance.syncColumnSort();
});
