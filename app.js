'use strict'
const $=q=>document.querySelector(q)
const main=$('main'), rail=$('#rail'), viewer=$('#viewer')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=(name,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">${glyphs[name]||glyphs['book-open']}</svg>`
const btn=(action,name,label,attr='')=>`<button class="square" data-act="${action}" title="${esc(label)}" aria-label="${esc(label)}" ${attr}>${icon(name)}</button>`
const pages={brief:['book-open','Разбор задания'],home:['house','План подготовки'],saved:['bookmark','Закладки'],score:['chart-no-axes-column','Критерии оценки'],code:['code-xml','Примеры кода'],helper:['book-open','Синтакс-помощник'],schemes:['workflow','Схемы'],materials:['folder-open','Материалы']}
const persist=(key,val)=>{try{localStorage.setItem('dem.'+key,val)}catch{notify('Настройки доступны только в этой вкладке')}}
let state={grade:5,done:[],saved:[],scores:{}}
try{Object.assign(state,JSON.parse(localStorage.getItem('dem.state')))}catch{}
const save=()=>persist('state',JSON.stringify(state))
let route='',timer,section=state.exam===0?0:1,expanded=0
state.docGrade??=state.grade
const goal=k=>k?state.grade:state.docGrade
const examOf=l=>targets[0].includes(l.id)?0:1
const planUrl=k=>'home/'+(k?'program':'docs')
const planFor=k=>lessons.filter(l=>examOf(l)===k&&l.level<=goal(k)&&goal(k)<=(l.maxLevel||5))
const topicBy=id=>lessons.find(l=>l.id===id)
const selected=()=>planFor(section)

// A new grade can be studied from scratch or on top of a working lower-grade version.
const additions={
 4:['loader','discount','photo','sort','filter','guard','guest','fill','audit','export'],
 5:['importBase','importPeople','importItems','importStock','importOrders','login','discount','guard','audit','export']
}
const resumeNotes={
 loader:'Оставь готовые справочники, документы и роли. Работай с учебной копией. Если обработка уже есть, проверь поля и команду. После добавления включи её в состав подсистемы «Администрирование» и проверь права администратора.',
 discount:'На 4 создай команду по шагам 1–2. При переходе с 4 на 5 команда уже готова, начни с шага 3 и пересчитай цены после импорта.',
 photo:'Открой существующую форму элемента из темы «Выбор размера». Добавь кнопку загрузки и код фото. Подбор размера остаётся на этой же форме.',
 sort:'Сохрани работающий поиск и его обработчики. Добавь группу рядом с таблицей, чтобы позже скрывать сортировку и фильтр только у гостя.',
 filter:'После добавления фильтра повтори поиск из плана на 3. Проверь, что поиск, сортировка и категория действуют одновременно.',
 guard:'Если контроль уже стоит, сверь запас на шаге 1 и переходи к шагу 4. Если каталог уже получает оповещение, в шагах 7–8 только повтори пробу. Если раньше делал только подбор, добавь код по шагам 2–3. Исходный заказ оставь проведённым.',
 guest:'Пользователи и права уже есть. Меняем только видимость группы в форме списка. После F7 закрой старые сеансы и проверь оба входа заново.',
 fill:'На 3 ты уже настроил расчёт суммы и подбор размера. Не удаляй их. Добавь событие выбора товара и проверь смену модели, затем количества. Сумма должна измениться в обоих случаях.',
 importBase:'Используй пустую копию структуры без ручных записей. В готовой обработке открой вкладку «Команды» и перетащи Загрузить на форму, если кнопки ещё нет. Сохрани код работы с фото, заказами и расчётом итогов.',
 importPeople:'Сейчас готовим код для справочника. Логины для входа в новую базу проверим после загрузки пяти книг.',
 importItems:'Используй существующие Фото, СсылкаНаФото и БазоваяЦена. Проверяй названия полей в текущей конфигурации перед вставкой процедуры.',
 importStock:'Обработка заполнит уже созданный документ ввода. Здесь не нужно повторять учебный приход из плана на 3.',
 importOrders:'У тебя уже есть ПередЗаписью и проведение. До загрузки убедись, что открыта новая база без учебных записей. После загрузки сравни строки заказа с исходной книгой.',
 login:'Если перешёл на новую базу через .cf, проверь список входов заново. Файл конфигурации переносит структуру и роли, сами учётные записи базы настроишь отдельно.',
 audit:'Пройди проверку ещё раз на текущих данных. Отметки, сделанные на предыдущей оценке, не подтверждают работу новых функций.',
 export:'Сохрани новую версию в отдельной папке. Оставь предыдущую рабочую выгрузку для сравнения.'
}
const upgrading=()=>section===1&&state.grade>3&&state.upgrade===state.grade
const track=()=>upgrading()?additions[state.grade].map(topicBy):selected()
const inReview=l=>upgrading()&&l.level<state.grade&&additions[state.grade].includes(l.id)
const completionId=l=>inReview(l)?state.grade+'-'+l.id:l.id
function pathChoice(){
 if(!section||state.grade===3)return ''
 return `<div class="path-choice" role="group" aria-label="С чего начать"><button data-act="path" data-n="0" aria-pressed="${!upgrading()}">С начала</button><button data-act="path" data-n="${state.grade}" aria-pressed="${upgrading()}">Уже сделал на ${state.grade-1}</button></div>`
}
function extraPlan(list){
 const goal4=state.grade===4
 const intro=goal4?'Сохрани учебную базу с тройки. Проверь защиту склада и добавь новые функции, затем повтори проверку и выгрузку. Создавать заново товары и приход не нужно.':'Перенеси готовую конфигурацию с четвёрки в пустую базу. Собери пять частей импорта. Затем проверь входы, пересчитай цены и пройди итоговую проверку на загруженных данных.'
 return `<div class="plan-intro"><p>${intro} Баллы за повторные проверки не складываются.</p></div>
 <div class="resume-list">${list.map((l,i)=>item(l,`${i+1} из ${list.length} · Модуль ${l.mod} · ${inReview(l)?'Проверить заново':'Добавить'}`)).join('')}</div>`
}
const done=l=>state.done.includes(completionId(l))
const count=arr=>arr.filter(done).length
const decl=(n,one,two,many)=>n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?two:many)
const topics=n=>decl(n,'тема','темы','тем')
const toast=$('#toast')
function notify(msg){clearTimeout(timer);toast.textContent=msg;toast.classList.add('show');timer=setTimeout(()=>toast.classList.remove('show'),2500)}
const siteName=document.title
const brand=`<a href="#home" class="brand" aria-label="${siteName}"><img src="assets/mark.svg" alt="" width="34" height="34"><span>${siteName.replace('.','<b>.')}</b></span></a>`
const ranges=[['14','15–16','17'],['30–37,99','38–42,99','43–48']]
const parts=['Документация','Программа']
function remaining(k){
 const left=plans[goal(k)][k+2]-points(k)
 return left>0?'Ещё '+fmt(left)+' б.':'Порог достигнут'
}
function grade(){
 const k=section
 return `<div class="grade" role="group" aria-label="Цель по экзамену «${parts[k]}»">
 ${[3,4,5].map((n,i)=>`<button data-act="grade" data-n="${n}" aria-pressed="${goal(k)===n}"><b>На ${n}</b><span>${ranges[k][i]} б.</span></button>`).join('')}
 </div><a class="goal-progress" href="#score/${k?'program':'docs'}">${icon('target',16)} Самопроверка · ${fmt(points(k))} из ${k?48:17} <b>· ${remaining(k)}</b>${icon('chevron-right',14)}</a>`
}
function examTabs(){
 return `<div class="exam-tabs" aria-label="Экзамен">${[1,0].map(k=>`<a href="#${planUrl(k)}" ${section===k?'aria-current="page"':''}>${icon(k?'code-xml':'file-text',18)}${parts[k]}</a>`).join('')}</div>`
}
function side(){
 const nav=keys=>keys.map(k=>`<a href="#${k}" ${route===k?'aria-current="page"':''}>${icon(pages[k][0])}${pages[k][1]}${k==='saved'&&state.saved.length?`<small>${state.saved.length}</small>`:''}</a>`).join('')
 const group=track(),n=count(group),pct=Math.round(n*100/group.length)
 rail.innerHTML=`<div class="brandrow">${brand}${btn('menu','x','Закрыть меню','data-mobile')}</div>
 <nav>${[1,0].map(k=>`<a href="#${planUrl(k)}" ${route==='home'&&section===k?'aria-current="page"':''}>${icon(k?'house':'file-text')}${parts[k]}</a>`).join('')}${nav(['brief','saved','score'])}<h3>Справочник</h3>${nav(['code','helper','schemes','materials'])}
 <h3>${section?'Модули программы':'Документация'}</h3>${section?modules.map(([name],i)=>`<a href="#m${i+1}" class="module-link" ${route==='m'+(i+1)||topicBy(route)?.mod===i+1?'aria-current="page"':''}><span>${i+1}</span>${['База данных','Каталог товаров','Авторизация','Заказы','Итоги и сдача'][i]}</a>`).join(''):group.map((l,i)=>`<a href="#${l.id}" class="module-link" ${route===l.id?'aria-current="page"':''}><span>${i+1}</span>${['Схема базы','Блок-схема','Инструкция'][i]}</a>`).join('')}</nav>
 <div class="progress"><div><strong>${parts[section]}</strong><b>${pct}%</b></div><progress value="${n}" max="${group.length}" aria-label="Прогресс"></progress><small>Пройдено ${n} из ${topics(group.length)}</small></div>`
}
function bar(){
 const dark=document.documentElement.dataset.theme==='dark'
 $('#bar').innerHTML=`<div class="top">${btn('menu','menu','Открыть меню')}<label class="search">${icon('search')}<input type="search" id="search" aria-label="Поиск по темам и коду" placeholder="Поиск по темам и коду" autocomplete="off"><kbd>Ctrl K</kbd></label><div class="spacer"></div><a class="header-save" href="#saved" aria-label="Закладки">${icon('bookmark',20)}</a>${btn('theme',dark?'sun':'moon',dark?'Светлая тема':'Тёмная тема')}</div>`
}
function crumb(...pieces){return `<div class="crumb"><a href="#${planUrl(section)}">${parts[section]}</a>${pieces.map(([link,label])=>icon('chevron-right',14)+(link?`<a href="#${link}">${label}</a>`:`<span>${label}</span>`)).join('')}</div>`}
function bookmark(l){
 const has=state.saved.includes(l.id)
 return btn('star','bookmark',has?'Убрать из закладок':'Добавить в закладки',`data-id="${l.id}" aria-pressed="${has}"`)
}
function item(l,extra='',anchor=''){
 return `<div class="topic"><a href="#${l.id}${anchor}"><span class="tick ${done(l)?'checked':''}">${done(l)?icon('check',14):''}</span><div class="topic-body"><div class="topic-meta"><span class="level">${topicLevel(l)}</span>${topicPoints(l)}</div>${l.title}${extra?`<small>${extra}</small>`:''}</div></a>${bookmark(l)}</div>`
}
function moduleRow(m){
 const [title,im]=modules[m-1],sub=moduleSummary(m),items=selected().filter(l=>l.mod===m),c=count(items)
 return `<section class="mod"><button class="modHead" data-act="expand" data-n="${m}" aria-expanded="${expanded===m}"><span class="tile t${m}">${icon(im,25)}</span><span class="mtext"><b>${m}. ${title}</b><small>${sub}</small></span><span class="num"><strong>до ${planMax(items,1)} б.</strong>${c?c+' / '+items.length:topics(items.length)}</span>${icon('chevron-down')}</button>${expanded===m?`<div class="inside">${items.map(l=>item(l)).join('')}</div>`:''}</section>`
}
function home(){
 const list=track(),next=list.find(l=>!done(l)),n=count(list),p=plans[goal(section)]
 const description=upgrading()?'Переход с '+(state.grade-1)+' на '+state.grade:section?'Программа · 5 модулей':'Документация · 3 темы'
 const advice=['За инструкцию дают до 13 баллов. Даже с полным баллом нужна хотя бы одна схема на 1 балл. Другой вариант — 4 за схемы и 10,5 за инструкцию.','Обе схемы вместе дают до 4 баллов, поэтому за инструкцию нужно минимум 11. Другой вариант — полная инструкция на 13 и ещё 2 за схемы.','За каждую схему нужно по 2 балла, за полноту инструкции 5, за рисунки и описание ролей ещё по 4.'][state.docGrade-3]
 return `<div class="hero"><div><span class="mobile-name">${siteName}</span><h1>Подготовка к ДЭ по 1С</h1>
 <p data-short="${description}">${description} <i>·</i> Практика на базе «ЧудоОбувь»</p>
 <div class="hero-actions"><a class="primary" href="#${next?.id||'score'}">${next?n?'Продолжить':'Начать подготовку':'Сверить баллы'} ${icon('arrow-right',18)}</a>
 <a class="download-link" href="#materials">${icon('file-down',17)} Скачать материалы</a>${section?'<a class="download-link" href="#audit">Репетиция перед сдачей</a>':''}</div></div>
 <img src="assets/notebook.svg" alt=""></div>
 ${briefLink()}
 <div class="row heading"><h2>План подготовки</h2><a class="to-score" href="#saved">${savedLabel()}</a></div>
 ${examTabs()}${grade()}${pathChoice()}
 ${upgrading()?extraPlan(list):section?`<div class="plan-intro"><p><b>${planBudget(list)}</b> ${p[1]}</p>${routeGuide()}</div>
 <div class="modules">${modules.map((_,i)=>moduleRow(i+1)).join('')}</div>
 <section class="routeNote"><p>Баллы указаны за полное выполнение критериев. Привязка к темам — подсказка для подготовки. Общий критерий считается один раз. Сохраняй темы в закладки, чтобы прикинуть сумму.</p></section>`
 :`<div class="plan-intro"><p><b>Как набрать ${p[2]} из 17.</b> ${advice}</p></div>
 <div class="doc-topics">${list.map(l=>item(l)).join('')}</div>
 <section class="routeNote"><p>Подготовь ER-диаграмму, блок-схему и инструкцию по ролям. Проверь читаемость PDF и требования к сдаче в своём варианте. Если сдаёшь документацию первой, сверь действия с выданным примером.</p>${linkList(['schemes','score'])}</section>`}`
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
// Keep the complete runnable examples for syntax tests and search. In form events,
// the platform supplies the procedure header and footer. Show only the missing lines.
const formHandlers={
 importBase:'Загрузить', photo:'ЗагрузитьФото', discount:'ПересчитатьЦены',
 account:'ПриСозданииНаСервере', search:'ИзменениеТекстаРедактирования',
 sort:'Сортировка · ПриИзменении', filter:'ФильтрКатегория · ПриИзменении',
 params:'ПриСозданииНаСервере', returnSize:'ВЗаказ', choose:'ПодобратьРазмер',
 notifyOrder:'ПослеЗаписи', refreshStock:'ОбработкаОповещения',
 guest:'ПриСозданииНаСервере', fill:'НаименованиеТовара · ПриИзменении',
 total:'ПриИзменении у количества и цены'
}
function codeParts(key){
 const full=snippets[key]
 if(!formHandlers[key])return [[codeLabels[key],full]]
 const parts=full.split(/\n\n(?=&На)/)
 const result=[]
 if(key==='search')result.push(['В начало модуля, перед процедурами',parts.shift()])
 const handler=key==='discount'?parts.pop():parts.shift()
 const body=handler.split('\n').slice(2,-1).join('\n')
 result.push(['Внутрь · '+formHandlers[key],body])
 // Both change events use the same line, copied once into each.
 if(key==='total')parts.shift()
 if(parts.length)result.push(['В конец модуля, с новой строки',parts.join('\n\n')])
 return result
}
function block(key){
 const blocks=codeParts(key).map(([label,code])=>
  `<div class="block"><div>${icon('code-xml',17)}<span>${esc(label)}</span><button data-act="copy" data-id="${key}">${icon('copy',15)} Копировать</button></div><pre tabindex="0" aria-label="Код с горизонтальной прокруткой"><code>${syntax(code)}</code></pre></div>`)
 return `<div id="code-${key}" class="code-parts">${blocks.join('')}</div>`
}
function hint(key){
 const [title,body,sample]=helpers[key]
 return `<section class="hint"><h3>${esc(title)} <small>${sample?'Есть пример':'Описание'}</small></h3><p>${esc(body)}</p></section>`
}
function callout(title,body,kind='info'){return `<div class="note ${kind}">${icon(kind==='ok'?'circle-check':kind==='warn'?'triangle-alert':'lightbulb',20)}<div><b>${title}</b><p>${body}</p></div></div>`}
const linkList=keys=>keys.map(k=>{
 const lesson=topicBy(k)
 const suffix=lesson&&lesson.level>state.grade?' · '+topicLevel(lesson)+' (вне плана)':''
 return `<a class="rel" href="#${k}">${lesson?.title||pages[k][1]}${suffix} ${icon('arrow-up-right',16)}</a>`
}).join('')
const topicLevel=l=>l.id==='practice'?'На 3 и 4':!examOf(l)||l.mod===5?'Для всех':'На '+l.level
function planBudget(list){
 const max=planMax(list,1),min=plans[state.grade][3]
 return `До ${max} баллов за план. Порог — ${min}, запас — ${max-min}.`
}
function moduleLegend(m){
 const list=selected().filter(t=>t.mod===m)
 const totals='За модуль до '+planMax(list,1)+' б.'
 const tip=m===1?'За все темы с № 3 дают до 2 баллов вместе.'+(state.grade===5?' За весь импорт по № 1 тоже до 2.':'')
 :m===5?'Итог заказа и сдачу работы проверяют при любой цели.'
 :'Каждый критерий учитывается один раз по результату работы.'
 return totals+' '+tip
}
function moduleSummary(m){
 const [base,extra,full]=modulePlan[m-1]
 const parts=[base]
 if(m!==5&&state.grade>=4)parts.push(extra)
 if(m===1)parts.push(state.grade===5?full:'Ручной пример для проверки склада')
 return parts.join('. ')
}
const modulePlan=[
 ['Справочники, документы, движения и роли','Форма загрузки данных','Импорт всех пяти книг'],
 ['Стиль, каталог, метки и подсветка','Расчёт скидки и загрузка фото','Проверь каталог на импортированных данных'],
 ['Вход, проверки, поиск и выбор товара','Сортировка цены и фильтр категорий','Проверь поиск, фильтр и сортировку на импортированных товарах'],
 ['Права, заказы, подбор размера и запрет перерасхода','Скрытие фильтров у гостя и подстановка полей','Проверь остатки на отдельном заказе из загруженных товаров'],
 ['Итог заказа, проверка и сдача']
]
function routeGuide(){
 return `<details class="grade-guide"><summary>${icon('book-open',17)} Что делать на 3, 4 и 5 ${icon('chevron-down',16)}</summary>
 <p>Оценку определяют набранные баллы. На сайте мы распределили критерии по темам методичек. Один критерий может охватывать несколько тем. Считай его один раз. Учитывай зависимости между заданиями. Например, без карточек товаров не получится проверить каталог и заказы. В первой методичке для четвёрки указаны форма загрузки и загрузка фото. Саму команду для фото преподаватель объясняет в модуле 2 после скидки.</p>
 ${modulePlan.map(([base,extra,full],i)=>`<section><a href="#m${i+1}">${i+1}. ${modules[i][0]}${icon('arrow-up-right',16)}</a>
 ${i===4?`<p>Для всех маршрутов · ${base}. В пятой методичке нет разбивки по оценкам. Выгрузку делай последней.</p>`:`<p><b>На 3</b> · ${base}.</p><p><b>На 4</b> · ${extra}.</p><p><b>${i===0?'На 5':'На данных из Excel'}</b> · ${full}.</p>`}</section>`).join('')}
 <p>У открытого образца 2027 своё задание 5 со статистикой. Проверь вариант группы. В декабрьских таблицах отдельного критерия за статистику нет.</p>
 ${linkList(route==='score'?['materials']:['score','materials'])}</details>`
}
function guidance(l){
 if(!l.help.length)return `<p class="guide">${esc(l.ui||'Этот шаг выполняется без Синтакс-помощника.')}</p>`
 return `<aside class="guide">${l.ui?esc(l.ui)+' ':''}<b>Синтакс-помощник</b> · <kbd>Ctrl+Shift+F1</kbd> → Индекс. В модуле нажми <kbd>Ctrl+F1</kbd> на имени.
 <div class="guide-links">${l.help.map(k=>`<a href="#${l.id}/help-${k}">${helpers[k][0].split('.').pop()} <small>${helpers[k][2]?'пример':'описание'}</small></a>`).join('')}</div></aside>`
}
function inlineHelp(key){
 const [title,body,sample]=helpers[key]
 return `<p class="inline-help" id="help-${key}"><strong>${esc(title)}</strong> · ${sample?'в справке есть пример':'в справке есть описание'}. ${esc(body)}</p>`
}
function illustrations(shots){
 const show=shots.filter(([id])=>docs.length||!['3-3','5-14'].includes(id))
 if(!show.length)return ''
 return `<div class="examples-grid">${show.map(([id,label])=>{
  const url='assets/'+(excerpts.has(id)?'steps/':'')+'m'+id+'.png'
  return `<figure><button class="figure" data-act="view" data-url="${url}" aria-label="Увеличить · ${esc(label)}"><img loading="lazy" src="${url}" alt="${esc(label)}"></button><figcaption>${icon('zoom-in',15)}<span>${esc(label)}</span></figcaption></figure>`
 }).join('')}</div>`
}
function stepTable(rows,title){
 const cells=(row,tag)=>row.split('|').map(v=>`<${tag}${tag==='th'?' scope="col"':''}>${esc(v)}</${tag}>`).join('')
 const long=rows.slice(1).some(r=>r.split('|').some(v=>/\S{15}/u.test(v)))
 return `<div class="table${long?' long-fields':''}"><table aria-label="${esc(title)}" data-labels="${esc(rows[0].replace('|',' → '))}"><thead><tr>${cells(rows[0],'th')}</tr></thead><tbody>${rows.slice(1).map(row=>`<tr${row.split('|')[0]===row.split('|')[1]?' class="same-value"':''}>${cells(row,'td')}</tr>`).join('')}</tbody></table></div>`
}
function laterSteps(rows){
 return rows.map(([id,n,text])=>{
  const target=topicBy(id),step=target.steps[n-1]
  const grade=target.level>state.grade?'Дополнительно на '+target.level:topicLevel(target)
  const label=examOf(target)!==section?parts[examOf(target)]+' · '+target.title:id===route?'Шаг '+n:'Модуль '+target.mod+' · '+grade
  const destination=target.title+' → '+step.title
  const when=examOf(target)!==section?'См. также':upgrading()&&target.level<state.grade?'См. также':id===route?'Дальше':'Позже'
  return `<p class="later"><span>${when}</span> <a href="#${id}/step-${n}" title="${esc(destination)}" aria-label="${esc(label+' · '+destination)}">${label} ${icon('arrow-up-right',14)}</a> ${annotated(text)}</p>`
 }).join('')
}

// Labels mark the points where the student actually changes tools or starts a check.
const places={
 base:{1:'Запуск 1С',3:'Конфигуратор'},
 people:{1:'Конфигуратор · перечисления',4:'Конфигуратор · справочники',8:'Проверка структуры'},
 goods:{1:'Конфигуратор · справочники',9:'Проверка структуры'},
 orders:{1:'Конфигуратор · документы',5:'Проверка структуры'},
 stock:{1:'Конфигуратор · документ',2:'Конфигуратор · регистр',6:'Конфигуратор · движения',9:'Конфигуратор · роли',10:'Проверка без ввода данных'},
 practice:{1:'Только для тренировки',2:'Переход в 1С:Предприятие',3:'1С:Предприятие · справочники',6:'1С:Предприятие · приход',7:'Проверка в регистре',8:'1С:Предприятие · расход',9:'Проверка в регистре',10:'Данные для каталога'},
 loader:{1:'Конфигуратор · обработка'},
 importBase:{1:'Книги Excel и пустая база',2:'Форма обработки · часть 1 из 5'},
 importPeople:{1:'Excel · сверка колонок',5:'Модуль формы · часть 2 из 5'},
 importItems:{1:'Excel и папка с фото',3:'Модуль формы · часть 3 из 5'},
 importStock:{1:'Excel · остатки',3:'Модуль формы · часть 4 из 5'},
 importOrders:{1:'Excel · заказы',2:'Конфигуратор',3:'Модуль формы · часть 5 из 5',4:'Первый запуск обработки',5:'1С:Предприятие · импорт',6:'Проверка в регистре'},
 brand:{1:'Конфигуратор · оформление',5:'Настройка и первый запуск'},
 list:{1:'Конфигуратор · форма списка',6:'1С:Предприятие · проверка'},
 tag:{1:'Конфигуратор · форма списка',5:'Условие и проверка в каталоге'},
 discount:{1:'1С:Предприятие · даты продаж',2:'Конфигуратор · форма списка',3:'1С:Предприятие · проверка'},
 photo:{1:'Конфигуратор · форма элемента',5:'Конфигуратор · форма списка',7:'1С:Предприятие · проверка'},
 login:{1:'Конфигуратор · роли',2:'Конфигуратор · пользователи базы',4:'1С:Предприятие · вход',5:'Если ФИО не видно · общая форма'},
 checks:{1:'Конфигуратор · реквизиты',5:'1С:Предприятие · проверка',6:'Конфигуратор · модуль объекта',7:'1С:Предприятие · проверка логина'},
 searching:{1:'Конфигуратор · форма списка',2:'1С:Предприятие · проба',5:'Конфигуратор · только если поиск не сработал'},
 sort:{1:'Конфигуратор · форма списка'},filter:{1:'Конфигуратор · форма списка',4:'1С:Предприятие · проверка'},
 rights:{1:'Конфигуратор · доступ',8:'1С:Предприятие · входы'},
 checkout:{1:'Конфигуратор · формы заказа',2:'1С:Предприятие · пока вручную',5:'1С:Предприятие · проверка движений'},
 sizes:{1:'1С:Предприятие · без подбора',2:'Конфигуратор · форма товара',7:'Конфигуратор · форма заказа',8:'1С:Предприятие · проверка подбора'},
 guard:{1:'1С:Предприятие · остаток',2:'Конфигуратор · модуль объекта заказа',4:'1С:Предприятие · новый заказ',6:'Проверка и отмена пробы',7:'Конфигуратор · форма заказа',8:'Конфигуратор · форма списка товаров'},
 guest:{1:'Конфигуратор · форма списка',3:'Проверка двух входов'},
 fill:{1:'Конфигуратор · форма заказа',3:'1С:Предприятие · проверка'},
 total:{1:'Конфигуратор · форма заказа',6:'1С:Предприятие · проверка без записи'},
 validate:{1:'Конфигуратор · модуль объекта',2:'1С:Предприятие · проверка записи'},
 audit:{1:'1С:Предприятие · повторная проверка',4:'Каталог и критерии'},
 export:{1:'Конфигуратор · подготовка',2:'Выгрузка файлов',4:'Только если требуется хранилище 1С',8:'Проверка передачи файлов'}
}
function lessonStep(s,index){
 const place=places[route]?.[index+1]
 const hint=s.hint?.[goal(section)-3]
 return `<li id="step-${index+1}"><h2>${esc(s.title)}</h2>${place?`<div class="place">${place}</div>`:''}<p>${annotated(s.text)}</p>
 ${s.materials?'<a class="rel" href="#materials">Скачать материалы '+icon('arrow-right',16)+'</a>':''}
 ${s.document?source(s.document):''}
 ${s.example?downloadFile('Мини-набор · '+s.example+'_import.xlsx','examples/'+s.example+'_import.xlsx','XLSX'):''}
 ${s.table?stepTable(s.table,s.title):''}
 ${s.scheme?diagram(s.scheme):''}
 ${s.excerpt?`<pre class="code-excerpt" tabindex="0" aria-label="Фрагмент полной процедуры"><code>${syntax(s.excerpt)}</code></pre>`:''}
 ${s.jump?`<a class="ref-link" href="#${s.jump[0]}">${esc(s.jump[1])} ${icon('arrow-right',14)}</a>`:''}
 ${s.beforeShot?`<p>${annotated(s.beforeShot)}</p>`:''}
 ${s.shots?illustrations(s.shots):''}
 ${s.after&&!s.code?`<p>${annotated(s.after)}</p>`:''}
 ${s.reference?'<a class="ref-link" href="https://1c-dn.com/library/tutorials/practical_developer_guide_catalog_code_and_description/" target="_blank" rel="noopener noreferrer">Руководство 1С · рисунки 3.20–3.22 (англ.) '+icon('arrow-up-right',14)+'</a>':''}
 ${hint?`<p class="step-hint">${annotated(hint)}</p>`:''}
 ${s.note?`<p class="step-note">${annotated(s.note)}</p>`:''}
 ${s.later&&!s.code?laterSteps(s.later):''}
 ${s.help?s.help.split(' ').map(inlineHelp).join(''):''}
 ${s.before?`<p>${annotated(s.before)}</p>`:''}
 ${s.code?block(s.code):''}
 ${s.explain?`<div class="explanation">${s.explain.map(t=>'<p>'+annotated(t)+'</p>').join('')}</div>`:''}
 ${s.after&&s.code?`<p>${annotated(s.after)}</p>`:''}
 ${s.stockSource?'<a class="ref-link" href="https://1c-dn.com/library/tutorials/practical_developer_guide_checking_balances/" target="_blank" rel="noopener noreferrer">Руководство 1С · проверка остатков при проведении (англ.)</a>':''}
 ${s.later&&s.code?laterSteps(s.later):''}
 ${(s.tips||[]).map(([label,body])=>`<div class="tip"><h3>${esc(label)}</h3><p>${annotated(body)}</p></div>`).join('')}
 </li>`
}
function relatedCriteria(l){
 return topicCriteria(l).map(({k,i,max})=>`<a class="rel" href="#score/${k}-${i}">${parts[k]} · № ${i+1} · ${shortCriteria[k][i]} · до ${max} б. ${icon('arrow-right',15)}</a>`).join('')
}
// One excerpt and only the evidence needed for this lesson.
function assignmentSource(source){
 if(typeof source==='number')return original(source,'КИМ 2027 · с. '+source)
 if(source==='teacher')return docs.length?`<a href="docs/${encodeURIComponent(docs[4])}" download>Методичка · модуль 5 ${icon('file-down',14)}</a>`:'Методичка преподавателя · модуль 5'
 return `<a href="downloads/description.docx" download>Приложение 1 · Описание ${icon('file-down',14)}</a>`
}
function assignmentRow([key,part,value]){
 const [name,url]=taskFiles[key],download=!url.startsWith('#')
 return `<div><dt><a href="${url}"${download?' download':''} title="${download?'Скачать':'Открыть'} · ${esc(name)}">${esc(name)} ${icon(download?'file-down':'arrow-up-right',14)}</a><span>${esc(part)}</span></dt><dd>${annotated(value)}</dd></div>`
}
function assignmentQuote(a){
 return `<div class="task-quote"><div class="task-cap"><b>${a.source==='teacher'?'Задание группы':'Из задания'}</b><span>${assignmentSource(a.source)}</span></div>
 <blockquote>${esc(a.quote)}</blockquote></div>`
}
function moduleTask(m){
 const a=moduleTasks[m-1]
 return `<section class="module-task" aria-label="Задание модуля">${assignmentQuote(a)}<p>${esc(a.why)}</p>
 ${m===1?'<a class="task-kit" href="ChudoObuv-2027.zip" download>Скачать архив 2027 · ZIP '+icon('file-down',15)+'</a>':''}</section>`
}
function assignmentIntro(l){
 const a=assignments[l.id]
 const examples=a.rows.some(([key])=>workbookNames.includes(key))&&!a.rows.some(([key])=>key==='kit')
 return `<section class="assignment" aria-label="Разбор задания">
 ${assignmentQuote(a)}
 <div class="task-reading"><h2>Как это понять</h2>${examples?`<a href="ChudoObuv-2027.zip" download>Архив 2027 · ZIP ${icon('file-down',14)}</a>`:''}</div>
 <p>${annotated(a.why)}</p>
 <dl class="task-data">${a.rows.map(assignmentRow).join('')}</dl>
 </section>`
}
function lesson(l){
 const list=selected(),steps=track(),pos=steps.indexOf(l),idx=list.indexOf(l),next=pos<0?null:steps[pos+1],m=l.mod
 const back=pos>0?steps[pos-1]:null
 const resume=upgrading()&&pos>=0
 const criteria=relatedCriteria(l)
 const related=(l.links||[]).filter(k=>!topicBy(k)||list.includes(topicBy(k)))
 const content=`<article class="lesson">
 ${section?crumb(['m'+m,'Модуль '+m],['',topicLevel(l)]):crumb(['','Тема '+(idx+1)+' из '+list.length])}
 <div class="lesson-points">${topicPoints(l,true)}</div>
 <div class="row lessonHead"><h1>${l.title}</h1>${bookmark(l)}</div>
 <div class="sequence task-nav">
 ${section&&pos>=0?`<a href="#${back?.id||'home/program'}">← ${back?'К предыдущей теме':'К плану'}</a><span>${resume?'Переход на '+state.grade+' · ':''}Тема ${pos+1} из ${steps.length}</span>`:''}
 <a href="#${l.id}/step-1">К шагам ${icon('arrow-right',14)}</a></div>
 ${assignmentIntro(l)}
 <h2 class="task-action">Что делаем сейчас</h2>
 <p class="task-now">${annotated(l.summary)}</p>
 ${resume?`<p class="resume-note"><b>Уже сделал на ${state.grade-1}.</b> ${resumeNotes[l.id]}</p>`:''}

 ${idx<0?callout('Тема вне текущего плана',`Сейчас выбран маршрут на ${state.grade}. Его можно изменить на главной. Читать и сохранять можно любую тему.`):''}
 ${guidance(l)}
 <ol aria-label="Порядок действий" class="steps lesson-steps">${l.steps.map(lessonStep).join('')}</ol>
 ${callout(section?'Что должно получиться сейчас':'Проверь себя',l.test,'ok')}
 ${criteria?'<h3>Как это оценивают</h3>'+criteria:''}
 <small class="status">${icon('info',15)} Инструкция сверена с материалами. Работа в самой 1С не проверена.</small>
 <div class="row finish"><button data-act="done" data-id="${l.id}" aria-pressed="${done(l)}" class="outline">${icon('check',17)} ${done(l)?'Пройдено':'Отметить пройденным'}</button>
 <a class="primary" href="#${pos<0?planUrl(section):next?.id||'score'}">${pos<0?'К плану':next?(next.id==='practice'?'К ручной проверке':'Следующая тема'):'К критериям'} ${icon('arrow-right',17)}</a></div>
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
 <p>Учебная сборка с примером задания 5, описанием, стилем, пятью таблицами, фото и памяткой. Оригиналы ИРПО доступны отдельно ниже.</p></div>
 <a class="primary" href="ChudoObuv-2027.zip" download>${icon('file-down',18)} Скачать всё · ZIP, 1,2 МБ</a></div>
 <div class="download-list">
 ${downloadFile('Учебный пример с заданием 5 · с зеркала','downloads/tasks.docx','DOCX')}
 ${downloadFile('Приложение 1 · Описание и роли','downloads/description.docx','DOCX')}
 ${downloadFile('Приложение 2 · Исходные таблицы и изображения','downloads/resources.rar','RAR')}
 ${downloadFile('Приложение 3 · Руководство по стилю','downloads/style-guide.docx','DOCX')}
 ${downloadFile('Фото, заглушка, логотип и значок','downloads/Images.zip','ZIP')}
 <section class="download-group"><h3>Таблицы образца по отдельности</h3>
 ${files.map((f,i)=>downloadFile(names[i]+' · '+f+'_import.xlsx','downloads/'+f+'_import.xlsx','XLSX')).join('')}</section>
 <section class="download-group"><h3>Мини-набор для тренировки</h3>
 <p>Это пять маленьких таблиц с вымышленными данными. Сохрани их в отдельную папку, имена совпадают с файлами образца.</p>
 ${files.map((f,i)=>downloadFile((i+1)+'. '+f+'_import.xlsx','examples/'+f+'_import.xlsx','XLSX')).join('')}</section>
 <section class="download-group"><h3>Оригиналы ИРПО</h3>
 <p>В томе 1 — задания, в ZIP — приложения. Описание, архив RAR и руководство по стилю выше совпадают с файлами ИРПО.</p>
 ${officialLinks()}
 </section><section class="download-group"><h3>Учебное зеркало</h3>
 <p>Открытый образец с учебного зеркала EdenwolfErdane. На экзамене файлы и условия могут отличаться. Сверь шифр комплекта в банке ИРПО.</p>

 ${external('Задания и пример вариативной части',mirror+'Задания.docx','DOCX')}
 ${external('Приложение 1 · Описание и роли',exampleFile(1,'docx'),'DOCX')}
 ${external('Приложение 2 · Таблицы и изображения',exampleFile(2,'rar'),'RAR')}
 ${external('Приложение 3 · Руководство по стилю',exampleFile(3,'docx'),'DOCX')}
 </section></div></section>`
}
function materials(){
 return `<article><h1>Материалы</h1><p class="lead">Открытый образец «Чудо Обувь» · Программист · 09.02.07-2-2027</p>
 ${briefLink()}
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
const targets=[['er','flow','manual','manual','manual'],['importBase','export','stock','discount','brand','brand','validate','brand','list','tag','login','login','checks','checks','searching','sort','filter','filter','checkout','validate','rights','checkout','checkout','sizes','rights','checkout','total','total','export']]
// The teacher grades results. Each criterion has one primary lesson and may span several steps.
const groups=[
 {owner:'stock',ids:['base','people','goods','orders','stock'],label:'за всю структуру БД'},
 {owner:'importBase',ids:['importBase','importPeople','importItems','importStock','importOrders'],label:'за весь импорт'}
]
const unscored={
 practice:'Это учебная проверка движения пар. Отдельных баллов за ввод вымышленных записей нет.',
 loader:'Одна форма загрузки баллов за импорт не даёт. По № 1 проверяют данные в базе.',
 photo:'За кнопку загрузки отдельного балла нет. Проверь изображение в каталоге по макету из № 9.',
 guard:'Дополнительная защита от перерасхода при проведении заказа.',
 guest:'В таблице нет отдельного пункта за скрытие фильтров. Сверь права гостя с заданием.',
 fill:'Подстановка полей упрощает оформление заказа. По № 19 проверяют полноту данных.',
 audit:'Репетиция помогает найти пропуски перед сдачей.'
}
const ownerOf=l=>groups.find(g=>g.ids.includes(l.id))?.owner||l.id
function topicCriteria(l){
 const owner=ownerOf(l)
 return targets.flatMap((ids,k)=>ids.flatMap((id,i)=>id===owner?[{k,i,max:maxima[k][i]}]:[]))
}
function planMax(list,k){
 const owners=new Set(list.map(ownerOf))
 return targets[k].reduce((sum,id,i)=>sum+(owners.has(id)?maxima[k][i]:0),0)
}
const savedLessons=()=>state.saved.map(topicBy).filter(Boolean)
const savedLabel=()=>icon('bookmark',16)+' Закладки'+(savedLessons().some(t=>examOf(t)===section)?' · до '+planMax(savedLessons(),section)+' б.':'')
function savedSummary(k,list){
 const max=planMax(list,k),need=plans[goal(k)][k+2],delta=max-need
 const status=delta<0?'Не хватает '+(-delta)+' б.':delta?'Запас '+delta+' б.':'Ровно порог'
 return `<a href="#${planUrl(k)}" class="saved-total" data-exam="${k}">
 <span>${parts[k]} ${icon('arrow-up-right',15)}</span><strong>до ${max} из ${k?48:17}</strong>
 <small>Цель на ${goal(k)} · от ${need} б.</small><b class="${delta>=0?'enough':''}">${status}</b>
 </a>`
}
function bookmarks(){
 const list=savedLessons()
 const related=k=>list.filter(t=>examOf(t)===k)
 const missing=groups.map(group=>{
  if(!group.ids.some(id=>state.saved.includes(id)))return ''
  const rest=group.ids.filter(id=>!state.saved.includes(id))
  if(!rest.length)return ''
  return `<p>Максимум ${group.label} возможен при выполнении всего критерия. Проверь и эти темы. ${rest.map(id=>`<a href="#${id}">${topicBy(id).title}</a>`).join(' · ')}</p>`
 }).join('')
 return `<h1>Закладки</h1><p>Сохраняй темы значком закладки. Здесь видно, сколько можно набрать, если выполнить все связанные с ними критерии.</p>
 <div class="saved-totals">${[1,0].map(k=>savedSummary(k,list)).join('')}</div>
 ${!list.length?'<p>Пока нет закладок. Выбери экзамен выше, чтобы открыть его план.</p>':`
 <div class="saved-notes"><p>Общие критерии учитываются один раз. За неполное выполнение балл может быть ниже. Для оценки готовой работы открой <a href="#score">самопроверку</a>.</p>${missing}
 ${state.saved.includes('filter')&&(!state.saved.includes('searching')||!state.saved.includes('sort'))?'<p>Для 2 баллов по № 18 фильтр должен работать вместе с <a href="#searching">поиском</a> и <a href="#sort">сортировкой</a>.</p>':''}</div>
 ${[1,0].map(k=>related(k).length?`<h2>${parts[k]}</h2>${related(k).map(t=>item(t)).join('')}`:'').join('')}`}`
}
function topicPoints(l,link=false){
 const rows=topicCriteria(l)
 if(!rows.length)return `<span class="no-score">Без отдельных баллов${link?'. '+unscored[l.id]:''}</span>`
 const k=rows[0].k, group=groups.find(g=>g.ids.includes(l.id))
 const limit=rows.reduce((a,r)=>a+r.max,0)
 const numbers=rows.map(r=>r.i+1).join(', ')
 const context=link||$('#search').value.trim()||route==='code'
 const label=context?parts[k]:rows.length>1?'Критерии':'Критерий'
 const text=`<span>${label} № ${numbers}</span><b>до ${limit} б.${group?' '+group.label:''}</b>`
 return link?`<a href="#score/${k}-${rows[0].i}">${text} ${icon('arrow-up-right',14)}</a>`:text
}
const estimated=(k,i)=>k===1&&[20,22,24].includes(i)
const gradeFor=(k,n)=>[5,4,3].find(v=>n>=plans[v][2+k])
function gradeTable(){
 return `<div class="table score-scale"><table><thead><tr><th>Оценка</th><th>Программа<br>из 48</th><th>Документация<br>из 17</th></tr></thead><tbody>
 ${ranges[0].map((doc,i)=>`<tr><td>${i+3}</td><td class="${goal(1)===i+3?'goal':''}">${ranges[1][i]}</td><td class="${goal(0)===i+3?'goal':''}">${doc}</td></tr>`).join('')}
 </tbody></table></div><p class="scale-info">У каждого экзамена своя оценка. Выбранные цели выделены. Для документации 14 — минимальный порог, 15 и 17 — начала следующих уровней. Дробные баллы сравниваем с порогами без округления.</p>`
}
const points=k=>maxima[k].reduce((a,_,i)=>a+(state.scores[k+'-'+i]||0),0)
const fmt=n=>String(n).replace('.',',')
function marks(){
 return [1,0].map(k=>{
 const name=parts[k]
 const n=points(k),g=gradeFor(k,n)
 return `<button data-act="tab" data-n="${k}" aria-pressed="${k===section}">${name} · на ${goal(k)}<b>${fmt(n)} / ${k?48:17}</b><small>${g?'Оценка '+g:'Ниже порога'} · ${remaining(k)}</small></button>`
 }).join('')
}
function scores(){
 return `<h1>Критерии оценки</h1><p class="lead">Выбери часть работы и раскрой критерий. Отметь описание, которое соответствует результату. Прогресс чтения на баллы не влияет. Под каждой суммой видно, сколько осталось до выбранной оценки.</p>
 ${gradeTable()}<a class="brief-score" href="#brief/points">Почему у ИРПО другие баллы ${icon('arrow-right',15)}</a>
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
 const a=assignments[l.id]
 const haystack=norm([a.quote,a.why,...a.rows.flatMap(([k,range,value])=>[taskFiles[k][0],range,value]),parts[examOf(l)],examOf(l)?modules[l.mod-1][0]:'',l.title,l.summary,l.test,l.ui,...l.steps.flatMap(({later,...s})=>[...Object.values(s),...(later||[]).map(row=>row[2])]),...(l.code||[]).map(k=>snippets[k]),...(l.help||[]).map(k=>helpers[k])].join(' '))
 return words.every(w=>haystack.includes(w))
 }).sort((a,b)=>Number(norm(b.title).includes(words[0]))-Number(norm(a.title).includes(words[0])))
 const matches=searchBrief(words,norm)
 const hits=Object.keys(helpers).filter(k=>words.every(w=>norm(helpers[k].join(' ')).includes(w)))
 main.innerHTML=`<div class="row"><h1>Поиск</h1><button class="outline" data-act="clear">Сбросить</button></div><p>${topics(list.length)} по всем уровням подготовки</p>${list.map(l=>item(l,examOf(l)?'Модуль '+l.mod+' · '+modules[l.mod-1][0]:'')).join('')}${hits.length?'<h2>Синтакс-помощник</h2>'+hits.map(hint).join(''):''}${matches}${!list.length&&!hits.length&&!matches?callout('Не удалось найти тему','Попробуй «фото», «регистры» или имя процедуры, например ПересчитатьСтроку.'):''}`
}
function render(){
 const l=topicBy(route),isMod=/^m[1-5]$/.test(route),m=Number(route[1])
 const title=l?.title||pages[route]?.[1]||(isMod?modules[m-1][0]:'План подготовки')
 document.title=route==='home'?siteName:title+' · '+siteName
 side()
 if(l)main.innerHTML=lesson(l)
 else if(isMod)main.innerHTML=crumb(['','Модуль '+m])+`<div class="row heading"><h1>${title}</h1><a class="to-score" href="#saved">${savedLabel()}</a></div>${examTabs()}${grade()}${upgrading()?`<a class="path-back" href="#home/program">← К дополнениям на ${state.grade}</a>`:''}${moduleTask(m)}<p>${moduleSummary(m)}.</p><p class="module-legend">${icon('info',15)}${moduleLegend(m)}</p>${selected().filter(t=>t.mod===m).map(t=>item(t)).join('')}${source(m-1)}`
 else if(route==='score')main.innerHTML=scores()
 else if(route==='brief')main.innerHTML=brief()
 else if(route==='materials')main.innerHTML=materials()
 else if(route==='schemes')main.innerHTML='<h1>Схемы</h1><p>Нажми на схему, чтобы рассмотреть детали.</p>'+diagram(8)+diagram(9)
 else if(route==='helper')main.innerHTML=`<h1>Синтакс-помощник</h1><p class="lead">«Умный человечек» — встроенный справочник по языку 1С. Смотри, какие части решения можно восстановить по справке.</p>
 <ol class="steps"><li>В Конфигураторе открой Справка → Синтакс-Помощник или нажми Ctrl+Shift+F1. На вкладке Индекс начни вводить имя метода. Если он уже в коде, поставь на него курсор и нажми Ctrl+F1.</li><li>Проверь объект в заголовке. У таблицы и диалога могут быть одноимённые методы. В «Доступность» сверь, где работает код — на клиенте или сервере.</li><li>Перейди к «Примеру», если он есть. Скопируй подходящий фрагмент, замени имена объектов, проверь параметры и вызови проверку модуля через Ctrl+F7.</li></ol><h2>Что искать в справке</h2>${Object.keys(helpers).map(hint).join('')}<p>Проверено по локальной справке 8.5.1.1522. <a class="accent" href="https://v8.1c.ru/platforma/sintaks-pomoshchnik/" target="_blank" rel="noopener">Описание на сайте 1С</a></p>`
 else if(route==='saved')main.innerHTML=bookmarks()
 else if(route==='code')main.innerHTML=`<h1>Примеры кода</h1><p class="lead">Выбери тему. У каждого фрагмента указано, куда его вставить. Для проведения документов сначала используй конструктор движений в модуле 1. Контроль остатков добавь в модуле 4. Примеры в 1С ещё не запускались.</p>${modules.map(([name],i)=>`<h2>${i+1}. ${name}</h2>${lessons.filter(t=>t.mod===i+1&&t.code).map(t=>item(t,t.code.map(k=>codeLabels[k]).join(' / '),'/step-'+(t.steps.findIndex(step=>step.code)+1))).join('')}`).join('')}`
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
 const criterion=id==='score'&&/^[01]-[0-9]+$/.test(anchor)
 const l=topicBy(route)
 if(l)section=examOf(l)
 else if(/^m[1-5]$/.test(route))section=1
 else if(criterion)section=Number(anchor[0])
 else if(['home','score'].includes(id)&&['program','docs'].includes(anchor))section=Number(anchor==='program')
 if(route==='home'&&!anchor&&location.protocol!=='file:')history.replaceState(history.state,'',location.href.split('#')[0]+'#'+planUrl(section))
 if(state.exam!==section){state.exam=section;save()}
 $('#search').value=''
 render()
 main.focus({preventScroll:true})
 // Old links to the two posting examples now lead to the wizard steps.
 const wizardStep=id==='stock'&&({movements:'step-7',income:'step-8','help-posting':'step-7','help-move':'step-7'})[anchor]
 const target=wizardStep||(id==='brief'?'brief-'+anchor:criterion?'criterion-'+anchor:/^(help-|step-)/.test(anchor)?anchor:'code-'+anchor)
 const destination=anchor&&document.getElementById(target)
 if(criterion&&destination)destination.open=true
 if(destination){
  // Reserve the right position when an earlier screenshot finishes loading.
  const scrollToCode=()=>{if(destination.isConnected)destination.scrollIntoView({block:'start'})}
  const earlier=[...main.querySelectorAll('img')].filter(img=>img.compareDocumentPosition(destination)&Node.DOCUMENT_POSITION_FOLLOWING)
  earlier.forEach(img=>img.loading='eager')
  if(earlier.length)Promise.allSettled(earlier.map(img=>img.decode?.())).then(scrollToCode)
  scrollToCode()
  document.fonts?.ready.then(scrollToCode)
 }
 else window.scrollTo(0,0)
}
async function copy(button){
 const s=button.closest('.block').querySelector('code').textContent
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
 if(a){
  // Let Back return to the exact step where the student left the lesson.
  if(a.closest('.later')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
   const from=a.closest('li').id
   if(location.hash!=='#'+route+'/'+from)history.replaceState(history.state,'',location.href.split('#')[0]+'#'+route+'/'+from)
  }
  menu(false);if(a.hash&&a.hash===location.hash){e.preventDefault();navigate()}return}
 const b=e.target.closest('button[data-act]')
 if(!b)return
 const {act,id,url}=b.dataset,n=+b.dataset.n
 if(act==='pairs'){
  b.parentElement.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button===b)))
  $('#pair-result').innerHTML=pairResult(n)
  $('#pair-result').classList.toggle('low',n<=3)
  $('.sample-product').classList.toggle('low',n<=3)
  $('.sample-product small').textContent='Кеды · '+(n>5?'Много':'Мало')
 }else if(act==='theme'){
  const theme=document.documentElement.dataset.theme==='dark'?'light':'dark'
  document.documentElement.dataset.theme=theme;persist('theme',theme)
  const term=$('#search').value;bar();$('#search').value=term
 }else if(act==='menu')menu(!document.body.classList.contains('open'))
 else if(act==='expand'){
  expanded=expanded===n?0:n
  $('.modules').innerHTML=modules.map((_,i)=>moduleRow(i+1)).join('')
  const head=$(`[data-act="expand"][data-n="${n}"]`);head.focus({preventScroll:true})
  if(expanded&&head.getBoundingClientRect().top>window.innerHeight*.57)head.scrollIntoView({block:'start'})
 }else if(act==='path'){state.upgrade=n;save();render()}
 else if(act==='grade'){
  if(section){if(state.grade!==n)state.upgrade=0;state.grade=n}
  else state.docGrade=n
  save();render()
 }
 else if(act==='star'||act==='done'){
  const key=act==='star'?id:completionId(topicBy(id))
  const arr=act==='star'?state.saved:state.done,has=arr.includes(key)
  if(has)arr.splice(arr.indexOf(key),1);else arr.push(key)
  save();side()
  if(act==='star'){
   if(route==='saved'&&!$('#search').value)render()
   else b.outerHTML=bookmark(topicBy(id))
   const k=examOf(topicBy(id))
   if($('.to-score'))$('.to-score').innerHTML=savedLabel()
   notify(`${has?'Закладка удалена':'Тема в закладках'} · ${parts[k]} до ${planMax(savedLessons(),k)} из ${k?48:17} б.`)
  }else{
   b.setAttribute('aria-pressed',String(!has))
   b.innerHTML=icon('check',17)+(has?' Отметить пройденным':' Пройдено')
   notify(has?'Отметка снята':'Прогресс сохранён')
  }
 }else if(act==='copy')copy(b)
 else if(act==='clear')navigate()
 else if(act==='tab'){section=n;state.exam=n;save();history.replaceState(history.state,'',location.href.split('#')[0]+'#score/'+(n?'program':'docs'));render()}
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
 }else if(el.type==='radio'&&el.name.startsWith('brief-')){
  answerBrief(el)
 }else if(el.type==='radio'){
  state.scores[el.name]=+el.value;save()
  $('.marks').innerHTML=marks()
  document.getElementById('p'+el.name).textContent=fmt(+el.value)+' / '+maxima[section][+el.name.split('-')[1]]
 }
})
document.addEventListener('keydown',e=>{
 if(viewer.open)return
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();menu(false);$('#search').focus();$('#search').select()}
 if(e.key==='Escape'){menu(false);if($('#search').value)navigate()}
 if(e.key==='Enter'&&e.target.id==='search'&&e.target.value.trim())main.querySelector('.topic a,.brief-results a')?.click()
})
window.addEventListener('hashchange',navigate)
bar();navigate()
