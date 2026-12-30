/* Copyright (c) 2026 Paul Sutermeister. CC BY-NC-ND 4.0 */
(function(){
'use strict';
function fb(box,ok,text){box.className='fb '+(ok===true?'ja':ok===false?'nein':'');box.querySelector('img').src=ok===true?'daumen.webp':'nachdenklich.webp';box.querySelector('p').textContent=text;}
/* ---------- WENN-Formeln ---------- */
var SEP=/^[;,]/;
function lex(s){var t=[],m;while(s.length){if((m=/^\s+/.exec(s))){}
else if((m=/^"([^"]*)"/.exec(s)))t.push({a:'s',v:m[1]});
else if((m=/^\d+(\.\d+)?/.exec(s)))t.push({a:'n',v:parseFloat(m[0])});
else if((m=/^\$?[A-Za-z]{1,2}\$?\d+/.exec(s)))t.push({a:'z',v:m[0].replace(/\$/g,'').toUpperCase()});
else if((m=/^[A-Za-zÄÖÜäöü][A-Za-zÄÖÜäöüß\-]*/.exec(s)))t.push({a:'w',v:m[0].toUpperCase(),o:m[0]});
else if((m=/^(<=|>=|<>|[<>=+\-*\/()&%])/.exec(s)))t.push({a:'o',v:m[0]});
else if((m=SEP.exec(s)))t.push({a:'o',v:';'});
else if(s[0]==='"')throw 'Es fehlt ein Anführungszeichen. Text steht immer zwischen zwei Anführungszeichen.';
else throw 'Das Zeichen «'+s[0]+'» passt hier nicht.';
s=s.slice(m[0].length);}return t;}
function parse(src){
 src=src.trim().replace(/[“”„«»]/g,'"');
 if(src[0]!=='=')throw 'Jede Formel beginnt mit dem Gleichheitszeichen.';
 var t=lex(src.slice(1)),i=0;
 function is(v){return t[i]&&t[i].a==='o'&&t[i].v===v;}
 function cmp(){var l=sum();while(t[i]&&t[i].a==='o'&&/^(<=|>=|<>|<|>|=)$/.test(t[i].v)){var o=t[i++].v;l={k:'c',o:o,l:l,r:sum()};}return l;}
 function sum(){var l=mul();while(is('+')||is('-')||is('&')){var o=t[i++].v;l={k:'b',o:o,l:l,r:mul()};}return l;}
 function mul(){var l=atom();while(is('*')||is('/')){var o=t[i++].v;l={k:'b',o:o,l:l,r:atom()};}return l;}
 function atom(){var x=t[i];
  if(!x)throw 'Die Formel hört zu früh auf. Fehlt etwas am Schluss?';
  i++;
  if(x.a==='n'){if(is('%')){i++;return{k:'v',v:x.v/100};}return{k:'v',v:x.v};}
  if(x.a==='s')return{k:'v',v:x.v};
  if(x.a==='z')return{k:'z',v:x.v};
  if(x.a==='o'&&x.v==='-')return{k:'b',o:'-',l:{k:'v',v:0},r:atom()};
  if(x.a==='o'&&x.v==='('){var e=cmp();if(!is(')'))throw 'Es fehlt eine schliessende Klammer.';i++;return e;}
  if(x.a==='w'){
   var f={WENN:'IF',IF:'IF',UND:'AND',AND:'AND',ODER:'OR',OR:'OR'}[x.v];
   if(!f)throw is('(')?'Die Funktion «'+x.o+'» braucht es hier nicht. Verwenden Sie WENN.':'«'+x.o+'» ist ein Text. Texte gehören in Anführungszeichen.';
   if(!is('('))throw 'Nach '+x.v+' folgt eine Klammer.';
   i++;var a=[cmp()];while(is(';')){i++;a.push(cmp());}
   if(!is(')'))throw 'Es fehlt eine schliessende Klammer oder ein Strichpunkt.';i++;
   if(f==='IF'&&a.length!==3)throw 'WENN braucht hier drei Teile: Prüfung, Dann-Wert und Sonst-Wert. Sie haben '+a.length+'.';
   return{k:'f',f:f,a:a};}
  throw 'An dieser Stelle fehlt etwas: vor «'+x.v+'».';}
 var e=cmp();if(i<t.length)throw 'Nach dem Ende der Formel steht noch etwas zu viel.';return e;}
function ev(e,w){switch(e.k){
 case'v':return e.v;
 case'z':if(e.v!=='B2')throw 'Der Wert steht in B2, nicht in '+e.v+'.';return w;
 case'b':var a=ev(e.l,w),b=ev(e.r,w);return e.o==='+'?a+b:e.o==='-'?a-b:e.o==='*'?a*b:e.o==='/'?a/b:''+a+b;
 case'c':var l=ev(e.l,w),r=ev(e.r,w);if(typeof l!==typeof r)throw 'Sie vergleichen eine Zahl mit einem Text. Zahlen stehen ohne Anführungszeichen.';
  return e.o==='<'?l<r:e.o==='>'?l>r:e.o==='<='?l<=r:e.o==='>='?l>=r:e.o==='='?l===r:l!==r;
 case'f':if(e.f==='IF')return ev(e.a[0],w)?ev(e.a[1],w):ev(e.a[2],w);
  var v=e.a.map(function(x){return ev(x,w);});return e.f==='AND'?v.every(Boolean):v.some(Boolean);}}
var A={
 a:{w:[0,20,35,36,37,50],f:function(x){return x>=36?'bestanden':'nicht bestanden';},g:[36],e:'Punkten'},
 b:{w:[0,50,99,100,101,250],f:function(x){return x>=100?0:9;},g:[100],e:'Bestellwert'},
 c:{w:[-5,9,10,11,19,20,21,30],f:function(x){return x<10?'Jacke':x<20?'Pullover':'T-Shirt';},g:[10,20],e:'Grad'}};
function pruefe(k,src){var q=A[k],x;
 if(!src.trim())return[false,'Schreiben Sie zuerst Ihre Formel ins Feld.'];
 try{x=parse(src);
  if(JSON.stringify(x).indexOf('"IF"')<0)return[false,'Hier fehlt die Funktion WENN.'];
  for(var i=0;i<q.w.length;i++){var r=ev(x,q.w[i]),s=q.f(q.w[i]);
   if(typeof r==='string'&&typeof s==='string'&&r.trim().toLowerCase()===s.toLowerCase())continue;
   if(r===s)continue;
   if(typeof s==='number'&&typeof r==='string'&&parseFloat(r)===s)return[false,'Fast. Mit Zahlen soll Excel weiterrechnen können. Schreiben Sie die Zahl ohne Anführungszeichen.'];
   if(q.g.indexOf(q.w[i])>=0)return[false,'Fast. Prüfen Sie den Grenzfall: Was soll bei genau '+q.w[i]+(k==='b'?'':' '+q.e)+' herauskommen?'];
   return[false,'Noch nicht. Steht in B2 die Zahl '+q.w[i]+', ergibt Ihre Formel «'+r+'». Richtig wäre «'+s+'».'];}
  return[true,'Richtig! Ihre Formel stimmt für alle Testwerte, auch im Grenzfall.'];
 }catch(m){if(typeof m!=='string')throw m;return[false,m];}}
window.pruefeWenn=pruefe;
document.querySelectorAll('[data-wenn]').forEach(function(d){var inp=d.querySelector('input'),b=d.querySelector('.fb');
 d.querySelector('form').addEventListener('submit',function(ev2){ev2.preventDefault();var r=pruefe(d.dataset.wenn,inp.value);fb(b,r[0],r[1]);});});
/* ---------- Reihenfolge ---------- */
document.querySelectorAll('[data-folge]').forEach(function(d){var s=[].slice.call(d.querySelectorAll('select')),b=d.querySelector('.fb');
 d.querySelector('form').addEventListener('submit',function(ev2){ev2.preventDefault();var v=s.map(function(x){return x.value;});
  if(v.indexOf('')>=0)return fb(b,false,'Geben Sie zuerst jedem Schritt eine Nummer.');
  if(new Set(v).size<v.length)return fb(b,false,'Eine Nummer kommt doppelt vor.');
  var n=s.filter(function(x){return x.value===x.dataset.r;}).length;
  fb(b,n===s.length,n===s.length?'Richtig! Genau so entsteht ein Serienbrief.':n+' von '+s.length+' Schritten stehen am richtigen Ort. Tipp: Ohne Adressliste gibt es keine Felder zum Einfügen.');});});
/* ---------- Echt oder Betrug ---------- */
var F=document.querySelectorAll('[data-fall]'),st=document.getElementById('stand'),ok=0,tot=0;
F.forEach(function(d){var b=d.querySelector('.fb'),k=d.querySelectorAll('button');k.forEach(function(x){x.addEventListener('click',function(){
 if(d.dataset.fertig)return;d.dataset.fertig=1;tot++;var r=x.value===d.dataset.fall;if(r)ok++;k.forEach(function(y){y.disabled=true;});x.classList.add('gew');
 fb(b,r,(r?'Richtig. ':'Leider nein. ')+d.dataset.warum);
 st.textContent=tot<F.length?'Beurteilt: '+tot+' von '+F.length:'Sie haben '+ok+' von '+F.length+' Nachrichten richtig beurteilt.';});});});
})();
