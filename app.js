'use strict'
const $=q=>document.querySelector(q)
const main=$('main'), rail=$('#rail'), viewer=$('#viewer')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=(name,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">${glyphs[name]||glyphs['book-open']}</svg>`
const btn=(action,name,label,attr='')=>`<button class="square" data-act="${action}" title="${esc(label)}" aria-label="${esc(label)}" ${attr}>${icon(name)}</button>`
const pages={home:['house','План подготовки'],saved:['bookmark','Закладки'],score:['chart-no-axes-column','Критерии оценки'],code:['code-xml','Примеры кода'],helper:['book-open','Синтакс-помощник'],schemes:['workflow','Схемы'],materials:['folder-open','Материалы']}
const persist=(key,val)=>{try{localStorage.setItem('dem.'+key,val)}catch{notify('Настройки доступны только в этой вкладке')}}
let state={grade:5,done:[],saved:[],scores:{},notes:{}}
try{Object.assign(state,JSON.parse(localStorage.getItem('dem.state')))}catch{}
const save=()=>persist('state',JSON.stringify(state))
let route='',timer,section=0,expanded=0
const topicBy=id=>lessons.find(l=>l.id===id)
const selected=()=>lessons.filter(l=>l.level<=state.grade)
const done=l=>state.done.includes(l.id)
const count=arr=>arr.filter(done).length
const decl=(n,one,two,many)=>n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?two:many)
const topics=n=>decl(n,'тема','темы','тем')
const toast=$('#toast')
function notify(msg){clearTimeout(timer);toast.textContent=msg;toast.classList.add('show');timer=setTimeout(()=>toast.classList.remove('show'),2500)}
const siteName=document.title
const brand=`<a href="#home" class="brand" aria-label="${siteName}"><img src="assets/mark.svg" alt="" width="34" height="34"><span>${siteName.replace('.','<b>.')}</b></span></a>`
const grade=()=>`<div class="grade"><span>Цель</span><div class="segments" role="group" aria-label="Целевая оценка">${[3,4,5].map(n=>`<button data-act="grade" data-n="${n}" aria-pressed="${state.grade===n}">На ${n}</button>`).join('')}</div></div>`
function side(){
 const nav=keys=>keys.map(k=>`<a href="#${k}" ${route===k?'aria-current="page"':''}>${icon(pages[k][0])}${pages[k][1]}${k==='saved'&&state.saved.length?`<small>${state.saved.length}</small>`:''}</a>`).join('')
 const group=selected(),n=count(group),pct=Math.round(n*100/group.length)
 rail.innerHTML=`<div class="brandrow">${brand}${btn('menu','x','Закрыть меню','data-mobile')}</div>
 <nav>${nav(['home','saved','score'])}<h3>Справочник</h3>${nav(['code','helper','schemes','materials'])}
 <h3>Модули</h3>${modules.map(([name],i)=>`<a href="#m${i+1}" class="module-link" ${route==='m'+(i+1)||topicBy(route)?.mod===i+1?'aria-current="page"':''}><span>${i+1}</span>${['База данных','Каталог товаров','Авторизация','Заказы','Итоги и сдача'][i]}</a>`).join('')}</nav>
 <div class="progress"><div><strong>Мой прогресс</strong><b>${pct}%</b></div><progress value="${n}" max="${group.length}" aria-label="Прогресс"></progress><small>Пройдено ${n} из ${topics(group.length)}</small></div>`
}
function bar(){
 const dark=document.documentElement.dataset.theme==='dark'
 $('#bar').innerHTML=`<div class="top">${btn('menu','menu','Открыть меню')}<label class="search">${icon('search')}<input type="search" id="search" aria-label="Поиск по темам и коду" placeholder="Поиск по темам и коду" autocomplete="off"><kbd>Ctrl K</kbd></label><div class="spacer"></div><a class="header-save" href="#saved" aria-label="Закладки">${icon('bookmark',20)}</a>${btn('theme',dark?'sun':'moon',dark?'Светлая тема':'Тёмная тема')}</div>`
}
function crumb(...pieces){return `<div class="crumb"><a href="#home">План подготовки</a>${pieces.map(([link,label])=>icon('chevron-right',14)+(link?`<a href="#${link}">${label}</a>`:`<span>${label}</span>`)).join('')}</div>`}
function bookmark(l){
 const has=state.saved.includes(l.id)
 return btn('star','bookmark',has?'Убрать из закладок':'Добавить в закладки',`data-id="${l.id}" aria-pressed="${has}"`)
}
function item(l,extra='',anchor=''){
 return `<div class="topic"><a href="#${l.id}${anchor}"><span class="tick ${done(l)?'checked':''}">${done(l)?icon('check',14):''}</span><div>${l.title}${extra?`<small>${extra}</small>`:''}</div><span class="level">${topicLevel(l)}</span></a>${bookmark(l)}</div>`
}
function moduleRow(m){
 const [title,im]=modules[m-1],sub=moduleSummary(m),items=selected().filter(l=>l.mod===m),c=count(items)
 return `<section class="mod"><button class="modHead" data-act="expand" data-n="${m}" aria-expanded="${expanded===m}"><span class="tile t${m}">${icon(im,25)}</span><span class="mtext"><b>${m}. ${title}</b><small>${sub}</small></span><span class="num">${c?c+' / '+items.length:topics(items.length)}</span>${icon('chevron-down')}</button>${expanded===m?`<div class="inside">${items.map(l=>item(l)).join('')}</div>`:''}</section>`
}
function home(){
 const list=selected(),next=list.find(l=>!done(l)),n=count(list),p=plans[state.grade]
 return `<div class="hero"><div><span class="mobile-name">${siteName}</span><h1>Подготовка к ДЭ по 1С</h1>
 <p data-short="5 модулей · ${topics(list.length)}">5 модулей <i>·</i> ${topics(list.length)} <i>·</i> Практика на базе «ЧудоОбувь»</p>
 <div class="hero-actions"><a class="primary" href="#${next?.id||'score'}">${next?n?'Продолжить':'Начать подготовку':'Сверить баллы'} ${icon('arrow-right',18)}</a>
 <a class="download-link" href="#materials">${icon('file-down',17)} Скачать материалы</a></div></div>
 <img src="assets/notebook.svg" alt=""></div>
 <div class="row heading"><h2>План подготовки</h2>${grade()}</div>
 <div class="aim"><a href="#score">${icon('target',16)} Документация ${p[2]===17?"":"от "}${p[2]} из 17 <i>·</i> Программа от ${p[3]} из 48 ${icon('chevron-right',14)}</a></div>
 <div class="plan-intro"><p><b>${p[0]}.</b> ${p[1]}</p>${routeGuide()}</div>
 <div class="modules">${modules.map((_,i)=>moduleRow(i+1)).join('')}</div>
 <section class="routeNote"><p>Темы идут в порядке выполнения внутри модулей. Подпись «На 3» означает, что тема нужна и на 4, и на 5. Оценку определяют критерии. Примеры сверены с материалами, запуск в 1С ещё не проверен.</p></section>`
}
// Emphasize identifiers in explanations while keeping copied source intact.
const annotated=s=>esc(s).replace(/(?<![а-яёА-ЯЁa-zA-Z])(?:ТЧ_[А-ЯЁа-яё]+|[А-ЯЁ][а-яё]+(?:[А-ЯЁ][а-яё]+)+|Ctrl\+(?:Shift\+)?F[0-9]+|F7)(?![а-яёА-ЯЁa-zA-Z])/gu,'<code class="inline">$&</code>')
const source=i=>docs[i]?`<a class="file" href="docs/${encodeURIComponent(docs[i])}" download>${icon('file-text')}<span>${docNames[i]}</span><small>${docs[i].split('.').pop().toUpperCase()}</small>${icon('file-down',17)}</a>`:''
function diagram(i){
 const url=i===8?'assets/ER_diagramma_pravilnaya.png':'assets/Blok-skhema.png'
 return `<section class="diagram"><h2>${docNames[i]}</h2><button class="figure" data-act="view" data-url="${url}" aria-label="Увеличить схему"><img src="${url}" alt="${docNames[i]}"><span>${icon('zoom-in')} Увеличить</span></button><div class="row">${source(i)}<a class="accent" href="#${i===8?'er':'flow'}">Конспект ${icon('arrow-right',16)}</a></div></section>`
}
function syntax(s){
 return s.split('\n').map(line=>line.split(/(\/\/.*|"(?:[^"]|"")*"|&[а-яёА-ЯЁ]+|[а-яёА-ЯЁ]+|\d+(?:\.\d+)?)/g).map(t=>{
 let cls=t.startsWith('//')?'comment':t.startsWith('"')?'str':t.startsWith('&')?'anno':/^\d/.test(t)?'val':/^(процедура|конецпроцедуры|функция|конецфункции|пока|конеццикла|для|каждого|из|по|цикл|попытка|исключение|конецпопытки|вызватьисключение|если|иначе|иначеесли|тогда|конецесли|не|и|или|возврат|продолжить|прервать|асинх|ждать|новый|истина|ложь|неопределено|выбор|когда|конец|выбрать|как|сумма|левое|соединение|сгруппировать|где)$/i.test(t)?'kw':''
 return cls?`<span class="${cls}">${esc(t)}</span>`:esc(t)
 }).join('')).join('\n')
}
function block(key){
 return `<div class="block" id="code-${key}"><div>${icon('code-xml',17)}<span>${codeLabels[key]}</span><button data-act="copy" data-id="${key}">${icon('copy',15)} Копировать</button></div><pre tabindex="0" aria-label="Код с горизонтальной прокруткой"><code>${syntax(snippets[key])}</code></pre></div>`
}
function hint(key){
 const [title,body,sample]=helpers[key]
 return `<details class="hint"><summary>${icon('book-open',17)}<strong>${title}</strong><small>${sample?'Есть пример':'Описание'}</small>${icon('chevron-down',16)}</summary><p>${body}</p></details>`
}
function callout(title,body,kind='info'){return `<div class="note ${kind}">${icon(kind==='ok'?'circle-check':kind==='warn'?'triangle-alert':'lightbulb',20)}<div><b>${title}</b><p>${body}</p></div></div>`}
const linkList=keys=>keys.map(k=>{
 const lesson=topicBy(k)
 const suffix=lesson&&lesson.level>state.grade?' · '+topicLevel(lesson)+' (вне плана)':''
 return `<a class="rel" href="#${k}">${lesson?.title||pages[k][1]}${suffix} ${icon('arrow-up-right',16)}</a>`
}).join('')
const topicLevel=l=>l.mod===5?'Для всех':'На '+l.level
function moduleLegend(m){
 if(m===5)return 'Модуль 5 общий для всех оценок.'
 if(state.grade===3)return 'Для тройки пройди все темы ниже.'
 const lower=state.grade===4?'«На 3»':'«На 3» и «На 4»'
 return 'Для '+(state.grade===4?'четвёрки':'пятёрки')+' пройди весь список, включая темы '+lower+'.'
}
function moduleSummary(m){
 const [base,extra,full]=modulePlan[m-1]
 const parts=[base]
 if(m!==5&&state.grade>=4)parts.push(extra)
 if(m===1&&state.grade===5)parts.push(full)
 return parts.join('. ')
}
const modulePlan=[
 ['Схема, справочники, документы, движения и роли','Форма загрузки данных','Импорт всех пяти книг'],
 ['Блок-схема, стиль, каталог, метки и подсветка','Расчёт скидки и загрузка фото','Проверь каталог на импортированных данных'],
 ['Вход, проверки, поиск и выбор товара','Сортировка цены и фильтр категорий','Проверь поиск, фильтр и сортировку на импортированных товарах'],
 ['Права, список заказов, выбор размера и количества','Скрытие фильтров у гостя и подстановка полей','Проверь остатки после изменения загруженного заказа'],
 ['Итог заказа, инструкция по ролям, проверка и сдача']
]
function routeGuide(){
 return `<details class="grade-guide"><summary>${icon('book-open',17)} Что делать на 3, 4 и 5 ${icon('chevron-down',16)}</summary>
 <p>Подпись у темы показывает, с какой оценки она нужна. На 4 выполни всё на 3 и добавь темы «На 4». На 5 пройди все темы. В первой методичке для четвёрки указаны форма загрузки и загрузка фото. Саму команду для фото преподаватель объясняет в модуле 2 после скидки.</p>
 ${modulePlan.map(([base,extra,full],i)=>`<section><a href="#m${i+1}">${i+1}. ${modules[i][0]}${icon('arrow-up-right',16)}</a>
 ${i===4?`<p>Для всех маршрутов · ${base}. В пятой методичке нет разбивки по оценкам. Выгрузку делай последней.</p>`:`<p><b>На 3</b> · ${base}.</p><p><b>На 4</b> · ${extra}.</p><p><b>${i===0?'На 5':'На данных из Excel'}</b> · ${full}.</p>`}</section>`).join('')}
 <p>У открытого образца 2027 своё задание 5 со статистикой. Проверь вариант группы. В декабрьских таблицах отдельного критерия за статистику нет.</p>
 ${linkList(route==='score'?['materials']:['score','materials'])}</details>`
}
function guidance(l){
 const g=guide[l.id], keys=[...new Set(l.help)]
 return `<aside class="guide"><b>${icon('book-open',18)} ${keys.length?'Синтакс-помощник':'Где выполнять'}</b>
 ${g.ui?`<p>${g.ui}</p>`:''}
 ${keys.length?`<p>В Конфигураторе нажми <kbd>Ctrl+Shift+F1</kbd> → «Индекс». Введи название из подсказки ниже, выбери нужный объект и открой статью. В модуле поставь курсор на имя и нажми <kbd>Ctrl+F1</kbd>.</p>
 <div class="guide-links">${keys.map(k=>`<a href="#${l.id}/help-${k}">${helpers[k][0].split('.').pop()}<small>${helpers[k][2]?'пример':'описание'}</small></a>`).join('')}</div>`:'<p>Здесь Синтакс-помощник не понадобится. Следуй шагам ниже.</p>'}
 </aside>`
}
function inlineHelp(key){
 const [title,body,sample]=helpers[key]
 return `<div class="inline-help" id="help-${key}"><strong>${icon('book-open',16)}${title}</strong><p>Индекс → «${title.split('.').pop()}» → ${sample?'раздел «Пример»':'описание и параметры'}. ${body}</p></div>`
}
function illustrations(shots){
 const show=shots.filter(([,id])=>docs.length||!['3-3','5-14'].includes(id))
 if(!show.length)return ''
 return `<div class="examples-grid">${show.map(([,id,label])=>{
  const url='assets/'+(excerpts.has(id)?'steps/':'')+'m'+id+'.png'
  return `<figure><button class="figure" data-act="view" data-url="${url}" aria-label="Увеличить · ${esc(label)}"><img loading="lazy" src="${url}" alt="${esc(label)}"><span>${icon('zoom-in',15)}</span></button><figcaption>${label}</figcaption></figure>`
 }).join('')}</div>`
}
// These checks depend on the selected plan, even when the lesson is shared.
const stepHints={
 stock:{6:['На 3 введи данные вручную. Полная загрузка из Excel в этот план не входит.','На 4 проверь движения на ручном примере. Форму загрузки подготовишь дальше.','На 5 проверь пример в отдельной копии. Для импорта открой пустую базу с той же конфигурацией.']},
 searching:{4:['На 3 проверь поиск отдельно. Сортировка и фильтр в этот план не входят.','После настройки фильтра вернись к поиску и проверь все три функции вместе.','После настройки фильтра проверь поиск и сортировку на импортированных товарах.']},
 sizes:{1:['На 3 заполни категорию, производство и цену вручную по карточке товара. Для выбора размера автозаполнение не требуется.','Пока заполни категорию, производство и цену вручную. Дальше настроишь их подстановку.','Для пробы возьми товар с положительным остатком из загруженных данных. До настройки автозаполнения перенеси поля из карточки вручную.']},
 manual:{2:['На 3 покажи поиск и оформление заказа с ручным вводом. Снимай только те действия, которые работают в твоей базе.','Покажи также сортировку по цене, фильтр категории и автозаполнение строки.','Покажи сортировку, фильтр и автозаполнение на данных из загруженных книг.']}
}
function lessonStep(l,text,index){
 const step=index+1,g=guide[l.id],code=g.code?.[step]?.split(' ')||[]
 const detailKeys=g.help?.[step]?.split(' ')||[]
 const firstCode=code.length&&code[0]===l.code[0]
 const lastCode=code.length&&code.at(-1)===l.code.at(-1)
 const hint=stepHints[l.id]?.[step]?.[state.grade-3]
 return `<li>${annotated(text)}${hint?`<p class="step-hint">${annotated(hint)}</p>`: ''}
 ${g.link===step||step===1&&l.id.startsWith('import')?'<a class="rel" href="#materials">Скачать материалы и сверить исходные данные '+icon('arrow-right',16)+'</a>':''}
 ${l.id==='sizes'&&step===5&&state.grade>=4?linkList(['fill']):''}
 ${l.id==='loader'&&step===4?linkList(['photo']):''}
 ${l.id==='manual'&&step===1?source(7):''}
 ${g.table===step?`<div class="table"><table>${l.table.map((row,i)=>`<tr>${row.split('|').map(v=>i?`<td>${v}</td>`:`<th>${v}</th>`).join('')}</tr>`).join('')}</table></div>`:''}
 ${g.scheme===step?diagram(l.scheme):''}
 ${illustrations((g.shots||[]).filter(row=>row[0]===step))}
 ${detailKeys.map(inlineHelp).join('')}
 ${firstCode&&l.note?callout('Обрати внимание',l.note,'warn'):''}
 ${code.map(block).join('')}
 ${lastCode&&l.explain?`<div class="explanation"><b>Как это работает</b>${l.explain.map(t=>'<p>'+annotated(t)+'</p>').join('')}</div>`:''}
 </li>`
}
function relatedCriteria(l){
 return targets.map((ids,k)=>{
 const rows=ids.map((id,i)=>id===l.id?`<a class="rel" href="#score/${k}-${i}">${k?'Программа':'Документация'} · № ${i+1} · ${shortCriteria[k][i]} · до ${maxima[k][i]} б. ${icon('arrow-right',15)}</a>`:'').join('')
 return rows
 }).join('')
}
function lesson(l){
 const list=selected(),idx=list.indexOf(l),next=list[idx+1],m=l.mod
 const related=(l.links||[]).filter(k=>!topicBy(k)||topicBy(k).level<=state.grade)
 const content=`<article>
 ${crumb(['m'+m,'Модуль '+m],['',topicLevel(l)])}
 <div class="row lessonHead"><h1>${l.title}</h1>${bookmark(l)}</div>
 <p class="lead">${l.summary}</p>
 <small class="status">${icon('info',15)} Модуль ${m} · ${l.mod===5?'Отдельная оценка в методичке не указана.':l.level===5?'Часть полного импорта на 5.':l.level===4?'Эта тема добавляется на 4 и остаётся в плане на 5.':'Основа для всех маршрутов.'} В самой 1С не проверено.</small>
 ${idx<0?callout('Тема вне текущего плана',`Сейчас выбран маршрут на ${state.grade}. Его можно изменить на главной. Читать и сохранять можно любую тему.`):''}
 ${guidance(l)}
 ${!l.code&&l.note?callout('Обрати внимание',l.note,'warn'):''}
 <h2>Порядок действий</h2><ol class="steps lesson-steps">${l.steps.map((t,i)=>lessonStep(l,t,i)).join('')}</ol>
  ${l.tips?`<h2>Что проверить на практике</h2>${l.tips.map(([label,body])=>`<details class="tip" open><summary>${icon('lightbulb',18)}<strong>${label}</strong>${icon('chevron-down',16)}</summary><p>${annotated(body)}</p></details>`).join('')}`:''}
 ${relatedCriteria(l)?'<h3>Как это оценивают</h3>'+relatedCriteria(l):''}
 ${callout('Проверь себя',l.test,'ok')}
 <details class="personal" ${state.notes[l.id]?'open':''}><summary>${icon('pen-line',17)} Мой конспект ${icon('chevron-down',16)}</summary><textarea aria-label="Мои заметки" placeholder="Что запомнить, где возникла ошибка…" maxlength="15000">${esc(state.notes[l.id]||'')}</textarea><small>Заметка хранится в этом браузере.</small></details>
 <div class="row finish"><button data-act="done" data-id="${l.id}" aria-pressed="${done(l)}" class="outline">${icon('check',17)} ${done(l)?'Пройдено':'Отметить пройденным'}</button>
 <a class="primary" href="#${idx<0?'home':next?.id||'score'}">${idx<0?'К плану':next?'Следующая тема':'К критериям'} ${icon('arrow-right',17)}</a></div>
 ${related.length?'<h3>Связанные темы</h3>'+linkList(related):''}${source(m-1)}</article>`
 return content
}
const files=['Users','Sizes','Products','Stock_Items','Orders']
const mirror='https://edenwolferdane.github.io/demo-exam2027/downloads/'
const exampleFile=(id,ext)=>mirror+'kim/Прил_'+id+'_ОЗ_КИМ_09.02.07-2-2027.'+ext
const external=(name,url,kind)=>`<a class="file" href="${url}" target="_blank" rel="noopener noreferrer">${icon('file-text')}<span>${name}</span><small>${kind}</small>${icon('arrow-up-right',17)}</a>`
const downloadFile=(name,path,kind)=>`<a class="file" href="${path}" download>${icon(kind==='XLSX'?'file-spreadsheet':kind==='DOCX'?'file-text':'folder-open',18)}<span>${name}</span><small>${kind}</small>${icon('file-down',17)}</a>`
function downloads(){
 const names=['Пользователи','Размеры','Товары','Остатки','Заказы']
 return `<section class="downloads" aria-labelledby="download-title">
 <div class="bundle"><div><h2 id="download-title">Скачать материалы</h2>
 <p>Задания, описание, руководство по стилю, пять таблиц Excel, 31 фото, логотип, значок и памятка по импорту.</p></div>
 <a class="primary" href="ChudoObuv-2027.zip" download>${icon('file-down',18)} Скачать всё · ZIP, 1,2 МБ</a></div>
 <div class="download-list">
 ${downloadFile('Задания и пример вариативной части','downloads/tasks.docx','DOCX')}
 ${downloadFile('Приложение 1 · Описание и роли','downloads/description.docx','DOCX')}
 ${downloadFile('Приложение 2 · Исходные таблицы и изображения','downloads/resources.rar','RAR')}
 ${downloadFile('Приложение 3 · Руководство по стилю','downloads/style-guide.docx','DOCX')}
 ${downloadFile('Фото, заглушка, логотип и значок','downloads/Images.zip','ZIP')}
 <details><summary>${icon('file-spreadsheet',18)}Таблицы образца по отдельности ${icon('chevron-down',16)}</summary>
 ${files.map((f,i)=>downloadFile(names[i]+' · '+f+'_import.xlsx','downloads/'+f+'_import.xlsx','XLSX')).join('')}</details>
 <details><summary>${icon('book-open',18)}Мини-набор для тренировки ${icon('chevron-down',16)}</summary>
 <p>Это пять маленьких таблиц с вымышленными данными. Сохрани их в отдельную папку, имена совпадают с файлами образца.</p>
 ${files.map((f,i)=>downloadFile((i+1)+'. '+f+'_import.xlsx','examples/'+f+'_import.xlsx','XLSX')).join('')}</details>
 <details><summary>${icon('arrow-up-right',18)}Исходные ссылки и банк ИРПО ${icon('chevron-down',16)}</summary>
 <p>Открытый образец с учебного зеркала EdenwolfErdane. На экзамене файлы и условия могут отличаться. Сверь шифр комплекта в банке ИРПО.</p>
 ${external('Банк оценочных материалов ИРПО','https://bom.firpo.ru/Public/6397','БОМ')}
 ${external('Задания и пример вариативной части',mirror+'Задания.docx','DOCX')}
 ${external('Приложение 1 · Описание и роли',exampleFile(1,'docx'),'DOCX')}
 ${external('Приложение 2 · Таблицы и изображения',exampleFile(2,'rar'),'RAR')}
 ${external('Приложение 3 · Руководство по стилю',exampleFile(3,'docx'),'DOCX')}
 </details></div></section>`
}
function materials(){
 return `<article><h1>Материалы</h1><p class="lead">Открытый образец «Чудо Обувь» · Программист · 09.02.07-2-2027</p>
 ${downloads()}
 <h2>Как подготовить архив</h2>
 <ol class="steps"><li>Распакуй полный ZIP или приложение 2 в отдельную папку, например D:&#92;DE&#92;. Сохрани оригиналы. Для тренировки сделай копию с той же структурой. Если скачал RAR, скопируй picture.png в Images для моделей без фото. В полном ZIP заглушка уже на месте.</li>
 <li>Сравни названия из Products_import.xlsx со столбцами A и B склада, E и F заказов. Код на сайте учитывает три расхождения из таблицы ниже. Если используешь другой код, внеси правки вручную в рабочую копию. Сверяй значения, номера строк могут меняться.</li>
 <li>В 1С задай длину поля Состав 200. В поле ПапкаФото укажи полный путь с завершающим разделителем, например D:&#92;DE&#92;Images&#92;. ДатаОстатков — 01.04.2026, до первого заказа 02.04.2026. Сохрани и закрой книги перед загрузкой.</li></ol>
 <div class="table"><table><tr><th>Ячейка</th><th>Что проверить в Products_import.xlsx</th></tr>
 <tr><td>G10</td><td>Состав «Бантика» занимает 187 символов. При длине 150 потеряется конец текста.</td></tr>
 <tr><td>D18</td><td>Между «кожа» и «с» стоит неразрывный пробел. Замени его обычным или скопируй значение из Stock_Items_import.xlsx, A50.</td></tr>
 <tr><td>D25</td><td>Убери пробел после «Азимут Бег». Сверь со складом, A72.</td></tr>
 <tr><td>D27</td><td>У модели «Барбари» есть продолжение «— база для деловых образов». Скопируй короткое название из A81 склада. Сверь с E17 заказов. Вставляй только значение.</td></tr></table></div>
 <h2>Контроль после импорта</h2>
 <p>Загружай по порядку в пустую учебную базу. Числа ниже рассчитаны по книгам из архива, без заголовков.</p>
 ${[['Users','20 пользователей','importPeople'],['Sizes','35 размеров','importPeople'],['Products','31 модель','importItems'],['Stock_Items','92 строки · 1 274 пары','importStock'],['Orders','30 строк · 10 заказов','importOrders']].map(([name,result,id],i)=>`<a href="#${id}" class="rel">${i+1}. ${name} · ${result} ${icon('arrow-right',16)}</a>`).join('')}
 ${callout('После проведения всех заказов','Продано 36 пар. На складе остаётся 1 238. Заказ № 1 даёт 4 980 ₽, все десять — 341 770 ₽ по ценам из Orders. Если отличаются только суммы, проверь, не заменил ли ты исторические цены текущими.','ok')}
 ${linkList(['importBase','photo','audit'])}
 <h2>Проверка мини-набора</h2>
 <p>Для пяти книг из раздела «Мини-набор для тренировки» используй чистую копию базы. Загружай их в том же порядке, что и полный образец. Дата ввода остатков — 01.11.2026. Ячейки с именами фото пустые, картинки можно добавить вручную.</p>
 ${callout('Контрольный результат','Заказ 1001 от 15.11.2026 содержит две строки на 7 500,50 ₽. Осталось 6 пар «Волна», 3 пары «Берег» и 5 пар «Лучи». При расчёте в декабре 2026 скидку получат только «Лучи». В другой месяц измени дату заказа и дату ввода перед загрузкой.','ok')}${linkList(['importBase'])}
 ${docs.length?'<h2>Файлы преподавателя</h2>'+docs.map((_,i)=>source(i)).join(''):''}
 <h2>Что проверено</h2><p>Маршруты составлены по пяти методичкам и декабрьским критериям. Раскладка меню показана по снимкам преподавателя. Названия методов и наличие примеров в разделе справки сверены с файлами Синтакс-помощника 1С 8.5.1.1522. Примеры кода адаптированы к общей системе имён сайта.</p><p>Клики, права и выполнение кода в 1С не проверены. Перед сдачей сверяй с вариантом и проверяй на учебной базе. Уровни тем рекомендуют последовательность подготовки и не гарантируют балл.</p></article>`
}
const maxima=[[2,2,5,4,4],[2,2,2,2,1,1,1,2,2,2,2,1,1,1,2,2,2,2,2,1,2,1,2,1,2,1,2,2,2]]
const shortCriteria=[
 ['ER-диаграмма','Алгоритм по ГОСТ','Полнота инструкции','Рисунки на каждом этапе','Действия всех ролей'],
 ['Импорт','Выгрузка .dt','Структура базы','Скидка','Название','Стиль','Имена в коде','Главная форма','Макет каталога','Подсветка и метки','Авторизация','ФИО','Сообщения','Проверка ввода','Поиск','Сортировка','Фильтр','Совместная работа','Оформление заказа','Комментарии','Список заказов','Дата и ФИО','Добавление и удаление','Размер и количество','Состав заказа','Изменение даты и строк','Пересчёт','Итоговая сумма','Передача результатов']
]
const targets=[['er','flow','manual','manual','manual'],['importBase','export','stock','discount','brand','brand','validate','brand','list','tag','login','login','checks','checks','searching','sort','filter','filter','checkout','validate','checkout','checkout','checkout','sizes','total','checkout','total','total','export']]
const estimated=(k,i)=>k===1&&[20,22,24].includes(i)
const gradeFor=(k,n)=>[5,4,3].find(v=>n>=plans[v][2+k])
function gradeTable(){
 return `<div class="table score-scale"><table><thead><tr><th>Оценка</th><th>Документация<br>из 17</th><th>Программа<br>из 48</th></tr></thead><tbody>
 ${['14','15–16','17'].map((doc,i)=>`<tr class="${state.grade===i+3?'goal':''}"><td>${i+3}</td><td>${doc}</td><td>${['30–37,99','38–42,99','43–48'][i]}</td></tr>`).join('')}
 </tbody></table></div><p class="scale-info">Это две декабрьские шкалы преподавателя. Общая формула не указана. Для документации 14 — минимальный порог, 15 и 17 — начала следующих уровней. Дробные баллы сравниваем с порогами без округления.</p>`
}
const points=k=>maxima[k].reduce((a,_,i)=>a+(state.scores[k+'-'+i]||0),0)
const fmt=n=>String(n).replace('.',',')
function marks(){
 return ['Документация','Программа'].map((name,k)=>{
 const n=points(k),g=gradeFor(k,n)
 return `<button data-act="tab" data-n="${k}" aria-pressed="${k===section}">${name}<b>${fmt(n)} / ${k?48:17}</b><small>${g?'Оценка '+g:'Ниже порога'}</small></button>`
 }).join('')
}
function scores(){
 return `<h1>Критерии оценки</h1><p class="lead">Выбери часть работы и раскрой критерий. Отметь описание, которое соответствует результату. Прогресс чтения на баллы не влияет.</p>
 ${gradeTable()}${routeGuide()}
 <div class="marks">${marks()}</div>
 <p>${section?'В пунктах 21, 23 и 25 максимум — 2 балла. Баллы за отдельные уровни не подписаны, поэтому для самопроверки используем 0, 1 и 2.':'За схемы можно набрать 4 балла, за инструкцию — 13. Проверь три её критерия отдельно.'}</p>
 ${rubric[section].map(([title,opts],i)=>{
 const key=section+'-'+i,limit=maxima[section][i],ref=targets[section][i]
 if(opts.length===4)opts=[opts[0],opts[1]+' '+opts[2],opts[3]]
 return `<details class="criterion" id="criterion-${key}"><summary><span>${i+1}. ${esc(title)}${estimated(section,i)?' <small>Ориентировочно</small>':''}</span><b id="p${key}">${fmt(state.scores[key]||0)} / ${limit}</b>${icon('chevron-down',16)}</summary>
 ${opts.map((t,j)=>{const val=j*limit/(opts.length-1)
 return `<label><input type="radio" name="${key}" value="${val}" ${state.scores[key]===val?'checked':''}><b>${fmt(val)}</b><span>${esc(t.replace(/^[\d,]+\s*[–-]?\s*/,''))}</span></label>`}).join('')}${linkList([ref])}</details>`
 }).join('')}${source(5+section)}`
}
function searchFor(value){
 const norm=s=>s.toLowerCase().replaceAll('ё','е')
 const words=norm(value).trim().split(/\s+/)
 const list=lessons.filter(l=>{
 const haystack=norm([modules[l.mod-1][0],...Object.values(l),...(l.code||[]).map(k=>snippets[k]),...(l.help||[]).map(k=>helpers[k]),state.notes[l.id]].join(' '))
 return words.every(w=>haystack.includes(w))
 }).sort((a,b)=>Number(norm(b.title).includes(words[0]))-Number(norm(a.title).includes(words[0])))
 const hits=Object.keys(helpers).filter(k=>words.every(w=>norm(helpers[k].join(' ')).includes(w)))
 main.innerHTML=`<div class="row"><h1>Поиск</h1><button class="outline" data-act="clear">Сбросить</button></div><p>${topics(list.length)} по всем уровням подготовки</p>${list.map(l=>item(l,'Модуль '+l.mod+' · '+modules[l.mod-1][0])).join('')}${hits.length?'<h2>Синтакс-помощник</h2>'+hits.map(hint).join(''):''}${!list.length&&!hits.length?callout('Не удалось найти тему','Попробуй «фото», «регистры» или имя процедуры, например ПересчитатьСтроку.'):''}`
}
function render(){
 const l=topicBy(route),isMod=/^m[1-5]$/.test(route),m=Number(route[1])
 const title=l?.title||pages[route]?.[1]||(isMod?modules[m-1][0]:'План подготовки')
 document.title=route==='home'?siteName:title+' · '+siteName
 side()
 if(l)main.innerHTML=lesson(l)
 else if(isMod)main.innerHTML=crumb(['','Модуль '+m])+`<div class="row heading"><h1>${title}</h1>${grade()}</div><p>${moduleSummary(m)}.</p><p class="module-legend">${icon('info',15)}${moduleLegend(m)}</p>${selected().filter(t=>t.mod===m).map(t=>item(t)).join('')}${source(m-1)}`
 else if(route==='score')main.innerHTML=scores()
 else if(route==='materials')main.innerHTML=materials()
 else if(route==='schemes')main.innerHTML='<h1>Схемы</h1><p>Нажми на схему, чтобы рассмотреть детали.</p>'+diagram(8)+diagram(9)
 else if(route==='helper')main.innerHTML=`<h1>Синтакс-помощник</h1><p class="lead">«Умный человечек» — встроенный справочник по языку 1С. Смотри, какие части решения можно восстановить по справке.</p>
 <ol class="steps"><li>В Конфигураторе открой Справка → Синтакс-Помощник или нажми Ctrl+Shift+F1. На вкладке Индекс начни вводить имя метода. Если он уже в коде, поставь на него курсор и нажми Ctrl+F1.</li><li>Проверь объект в заголовке. У таблицы и диалога могут быть одноимённые методы. В «Доступность» сверь, где работает код — на клиенте или сервере.</li><li>Перейди к «Примеру», если он есть. Скопируй подходящий фрагмент, замени имена объектов, проверь параметры и вызови проверку модуля через Ctrl+F7.</li></ol><h2>Что искать в справке</h2>${Object.keys(helpers).map(hint).join('')}<p>Проверено по локальной справке 8.5.1.1522. <a class="accent" href="https://v8.1c.ru/platforma/sintaks-pomoshchnik/" target="_blank" rel="noopener">Описание на сайте 1С</a></p>`
 else if(route==='saved')main.innerHTML='<h1>Закладки</h1>'+(state.saved.length?state.saved.map(topicBy).filter(Boolean).map(t=>item(t,'Модуль '+t.mod)).join(''):callout('Здесь будут твои темы','Нажми на значок закладки в конспекте или рядом с названием темы. Закладки сохраняются на этом устройстве.'))+linkList(['home'])
 else if(route==='code')main.innerHTML=`<h1>Примеры кода</h1><p class="lead">Открой тему, чтобы перейти к коду и разбору. Перед вставкой проверь имена полей и условия в начале конспекта. В 1С примеры ещё не запускались.</p>${modules.map(([name],i)=>`<h2>${i+1}. ${name}</h2>${lessons.filter(t=>t.mod===i+1&&t.code).map(t=>item(t,t.code.map(k=>codeLabels[k]).join(' / '),'/'+t.code[0])).join('')}`).join('')}`
 else main.innerHTML=home()
}
function menu(open){
 document.body.classList.toggle('open',open)
 $('#veil').hidden=!open
}
function navigate(){
 menu(false)
 const [id,anchor]=location.hash.slice(1).split('/')
 route=id||'home'
 $('#search').value=''
 render()
 main.focus({preventScroll:true})
 const criterion=id==='score'&&/^[01]-[0-9]+$/.test(anchor)
 if(criterion){section=Number(anchor[0]);render()}
 const destination=anchor&&document.getElementById(criterion?'criterion-'+anchor:anchor.startsWith('help-')?anchor:'code-'+anchor)
 if(criterion&&destination)destination.open=true
 if(destination){
  const scrollToCode=()=>{if(destination.isConnected)destination.scrollIntoView({block:'start'})}
  scrollToCode()
  document.fonts?.ready.then(scrollToCode)
 }
 else window.scrollTo(0,0)
}
async function copy(key,button){
 const s=snippets[key]
 try{
  try{await navigator.clipboard.writeText(s)}catch{
   const tmp=document.createElement('textarea')
   tmp.value=s;tmp.style='position:fixed;left:-5000px';document.body.append(tmp);tmp.select()
   try{if(!document.execCommand('copy'))throw Error()}finally{tmp.remove();button.focus()}
  }
  button.innerHTML=icon('check',15)+' Скопировано'
  setTimeout(()=>button.innerHTML=icon('copy',15)+' Копировать',1800)
 }catch{
  const sel=window.getSelection();sel.selectAllChildren(button.closest('.block').querySelector('code'))
  notify('Код выделен. Нажми Ctrl+C')
 }
}
$('#veil').onclick=()=>menu(false)
document.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(a){menu(false);if(a.hash&&a.hash===location.hash){e.preventDefault();navigate()}return}
 const b=e.target.closest('button[data-act]')
 if(!b)return
 const {act,id,url}=b.dataset,n=+b.dataset.n
 if(act==='theme'){
  const theme=document.documentElement.dataset.theme==='dark'?'light':'dark'
  document.documentElement.dataset.theme=theme;persist('theme',theme)
  const term=$('#search').value;bar();$('#search').value=term
 }else if(act==='menu')menu(!document.body.classList.contains('open'))
 else if(act==='expand'){
  expanded=expanded===n?0:n
  $('.modules').innerHTML=modules.map((_,i)=>moduleRow(i+1)).join('')
  const head=$(`[data-act="expand"][data-n="${n}"]`);head.focus({preventScroll:true})
  if(expanded&&head.getBoundingClientRect().top>window.innerHeight*.57)head.scrollIntoView({block:'start'})
 }else if(act==='grade'){state.grade=n;save();render()}
 else if(act==='star'||act==='done'){
  const arr=act==='star'?state.saved:state.done,has=arr.includes(id)
  if(has)arr.splice(arr.indexOf(id),1);else arr.push(id)
  save();side()
  if(act==='star'){
   if(route==='saved'&&!$('#search').value)render()
   else b.outerHTML=bookmark(topicBy(id))
   notify(has?'Закладка удалена':'Тема в закладках')
  }else{
   b.setAttribute('aria-pressed',String(!has))
   b.innerHTML=icon('check',17)+(has?' Отметить пройденным':' Пройдено')
   notify(has?'Отметка снята':'Прогресс сохранён')
  }
 }else if(act==='copy')copy(id,b)
 else if(act==='clear')navigate()
 else if(act==='tab'){section=n;render()}
 else if(act==='view'){
  viewer.innerHTML=`<div>${btn('zoom','zoom-in','Изменить масштаб')}${btn('close','x','Закрыть')}</div><section><img src="${url}" alt="${esc(b.querySelector('img')?.alt||'Иллюстрация из методички')}"></section>`
  viewer.showModal()
 }else if(act==='zoom')viewer.querySelector('img').classList.toggle('big')
 else if(act==='close')viewer.close()
})
viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();if(e.target.tagName==='IMG')e.target.classList.toggle('big')})
document.addEventListener('input',e=>{
 const el=e.target
 if(el.id==='search'){
  if(el.value.trim())searchFor(el.value);else render()
  window.scrollTo(0,0)
 }else if(el.tagName==='TEXTAREA'){state.notes[route]=el.value;save()}
 else if(el.type==='radio'){
  state.scores[el.name]=+el.value;save()
  $('.marks').innerHTML=marks()
  document.getElementById('p'+el.name).textContent=fmt(+el.value)+' / '+maxima[section][+el.name.split('-')[1]]
 }
})
document.addEventListener('keydown',e=>{
 if(viewer.open)return
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();menu(false);$('#search').focus();$('#search').select()}
 if(e.key==='Escape'){menu(false);if($('#search').value)navigate()}
 if(e.key==='Enter'&&e.target.id==='search'&&e.target.value.trim())main.querySelector('.topic a')?.click()
})
window.addEventListener('hashchange',navigate)
bar();navigate()
