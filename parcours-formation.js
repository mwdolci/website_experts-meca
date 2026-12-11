function schools(k){let list=regional[k];if(k===initial && mp1 && k!=='afp')list=[...list,regional.mp[0]];return list?`<div class="schools"><strong>Liens utiles</strong>${list.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}</div>`:''}
let initial='poly',mp1=false,path=[],esYears=3;const map=document.querySelector('#map');
function options(){
 const done=new Set(path), hasMP=mp1||done.has('mp');
 const hasPoly=initial==='poly'||done.has('poly2');
 const hasCFC=initial!=='afp'||done.has('prod2')||hasPoly;
 const tertiary=['es','hes','master','uni','unimaster','bf','df'].some(k=>done.has(k));
 const a=[];
 if(!hasCFC)a.push('prod2');
 if(hasCFC&&!hasPoly)a.push('poly2');
 if(hasCFC){
   if(!hasMP)a.push('mp');
   a.push('es','exp');
   if(done.has('exp'))a.push('bf');
   if(done.has('bf'))a.push('df');
 }
 if(hasMP||done.has('es'))a.push('hes');
 if(hasMP)a.push('pass');
 if(done.has('pass'))a.push('uni');
 if(done.has('hes'))a.push('master');
 if(done.has('uni'))a.push('unimaster');
 a.push('work','short');
 if(tertiary)a.push('cas','das','mas');
 // Une étape déjà acquise ne doit pas être proposée à nouveau.
 // Les formations continues ne suppriment pas les acquis antérieurs.
 return a.filter(k=>!done.has(k));
}
function duration(k){if(k==='es')return '2-3 ans';return variable[k]|| (data[k][2]===null?'Sans limite':data[k][2]+' an'+(data[k][2]>1?'s':''))}
function row(time,body){return `<div class="row"><div class="time">${time}</div>${body}</div>`}function details(k){let d=data[k];return `<dl><dt>Titre obtenu</dt><dd>${d[1]}${k===initial && mp1 && k!=='afp' ? ' + certificat de maturité professionnelle' : ''}</dd><dt>Durée</dt><dd>${duration(k)}</dd><dt>Admission</dt><dd>${d[3]}</dd></dl>${schools(k)}`}function arrow(){return '<div class="connector" aria-hidden="true">↓</div>'}
function render(){let years=data[initial][2],rows=[];let d=data[initial];rows.push(row(`<b>0–${years}</b>ans`,`<section class="box"><div>01 · Formation initiale</div><select id="initial" aria-label="Profession initiale">${['afp','prod','poly'].map(k=>`<option value="${k}" ${k===initial?'selected':''}>${data[k][0]}</option>`).join('')}</select>${initial!=='afp'?`<label class="mp"><input id="mp1" type="checkbox" ${mp1?'checked':''}> Maturité professionnelle intégrée (MP1)</label>`:''}${details(initial)}</section>`));path.forEach((k,i)=>{let d=data[k],start=years;years+=(k==='es'?esYears:d[2])||0;rows.push(row(`<b>${variable[k]?start+' (variable)':d[2]===null?start+'+':start+'–'+years}</b>ans`,`<section class="box"><h2>${String(i+2).padStart(2,'0')} · ${d[0]}</h2>${k==='es'?`<label>Mode de formation <select id="esMode"><option value="2" ${esYears===2?'selected':''}>À plein temps – 2 ans</option><option value="3" ${esYears===3?'selected':''}>À temps partiel – 3 ans</option></select></label>`:''}${details(k)}<button class="edit" data-edit="${i}">Modifier cette étape</button></section>`))});let opts=options();rows.push(row(`<b>${years}+</b>ans`,`<section class="choices"><h2>${opts.length?'Et ensuite ?':'Ton parcours est construit !'}</h2><p>${opts.length?'Choisis une possibilité pour compléter la prochaine case.':'Tu peux modifier une étape pour explorer une autre voie.'}</p><div class="grid">${opts.map(k=>`<button class="option" data-choice="${k}"><strong>${data[k][0]}</strong><span>${duration(k)} ↓</span></button>`).join('')}</div></section>`));map.innerHTML=rows.join(arrow());document.querySelector('#initial').onchange=e=>{initial=e.target.value;mp1=false;path=[];render()};let mode=document.querySelector('#esMode');if(mode)mode.onchange=e=>{esYears=Number(e.target.value);render()};let m=document.querySelector('#mp1');if(m)m.onchange=e=>{mp1=e.target.checked;path=[];render()};map.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{path.push(b.dataset.choice);render()});map.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{path=path.slice(0,Number(b.dataset.edit));render()});}document.querySelector('#reset').onclick=()=>{initial='poly';mp1=false;path=[];esYears=3;render()};render();