import { AGENTS, type Lesson } from '../../shared/classroom'

/** One offline file that plays the lesson. Everything is written to the page with textContent, never as HTML. */
export function buildOfflineHtml(lesson: Lesson): string {
  const data = JSON.stringify({ lesson, agents: AGENTS }).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ')
  const title = lesson.title.replace(/[<>&"]/g, '')
  const script = `
var D=JSON.parse(document.getElementById('d').textContent),L=D.lesson,A=D.agents,i=0,root=document.getElementById('r');
function e(t,c,x){var n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n}
function board(ops){var s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 100 100');s.setAttribute('class','b');
ops.forEach(function(o){var g;function m(t,a){g=document.createElementNS('http://www.w3.org/2000/svg',t);for(var k in a)g.setAttribute(k,a[k]);g.setAttribute('stroke','#1b381e');g.setAttribute('fill','none');g.setAttribute('stroke-width','0.8');s.appendChild(g);return g}
if(o.op=='text'){var t=m('text',{x:o.x,y:o.y,'font-size':5});t.setAttribute('fill','#1b381e');t.setAttribute('stroke','none');t.textContent=o.t}
else if(o.op=='line'||o.op=='arrow'){m('line',{x1:o.x1,y1:o.y1,x2:o.x2,y2:o.y2});if(o.op=='arrow'){var a=Math.atan2(o.y2-o.y1,o.x2-o.x1);m('path',{d:'M'+o.x2+' '+o.y2+'L'+(o.x2-3*Math.cos(a-.5))+' '+(o.y2-3*Math.sin(a-.5))+'M'+o.x2+' '+o.y2+'L'+(o.x2-3*Math.cos(a+.5))+' '+(o.y2-3*Math.sin(a+.5))})}}
else if(o.op=='rect')m('rect',{x:o.x,y:o.y,width:o.w,height:o.h,rx:1});else if(o.op=='circle')m('circle',{cx:o.x,cy:o.y,r:o.r})});return s}
function show(){root.textContent='';var s=L.scenes[i];root.appendChild(e('h2','',s.title));
if(s.type=='slide'){var ul=e('ul');s.bullets.forEach(function(b){ul.appendChild(e('li','',b))});root.appendChild(ul);root.appendChild(board(s.board));
s.lines.forEach(function(l){var p=e('p','line');var n=e('b','',(A[l.who]||A.teacher).name+': ');n.style.color=(A[l.who]||A.teacher).color;p.appendChild(n);p.appendChild(document.createTextNode(l.text));root.appendChild(p)})}
else if(s.type=='quiz'){s.questions.forEach(function(q){var d=e('div','card');d.appendChild(e('p','',q.q));var fb=e('p','fb');q.options.forEach(function(o,k){var b=e('button','opt',o);b.onclick=function(){fb.textContent=(k==q.answer?'Correct. ':'Not quite. ')+q.explanation};d.appendChild(b)});d.appendChild(fb);root.appendChild(d)})}
else if(s.type=='sort'){root.appendChild(e('p','',s.prompt));s.items.forEach(function(it){var d=e('div','card');d.appendChild(e('span','',it.text+' '));var fb=e('span','fb');s.buckets.forEach(function(bk,k){var b=e('button','opt',bk);b.onclick=function(){fb.textContent=k==it.bucket?' Correct':' Try the other one'};d.appendChild(b)});d.appendChild(fb);root.appendChild(d)})}
else if(s.type=='mindmap'){root.appendChild(e('h3','',s.center));s.branches.forEach(function(b){var d=e('div','card');d.appendChild(e('b','',b.label));var ul=e('ul');b.items.forEach(function(x){ul.appendChild(e('li','',x))});d.appendChild(ul);root.appendChild(d)})}
else if(s.type=='project'){root.appendChild(e('p','',s.goal));s.milestones.forEach(function(m,k){var d=e('div','card');d.appendChild(e('b','',(k+1)+'. '+m.title));d.appendChild(e('p','',m.task));d.appendChild(e('p','fb','Check: '+m.check));root.appendChild(d)})}
document.getElementById('n').textContent=(i+1)+' / '+L.scenes.length}
document.getElementById('p').onclick=function(){if(i>0){i--;show()}};document.getElementById('x').onclick=function(){if(i<L.scenes.length-1){i++;show()}};
document.getElementById('t').textContent=L.title;show();`
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>
body{font:17px/1.5 system-ui,sans-serif;max-width:760px;margin:0 auto;padding:16px;background:#fffdf7;color:#232a26}h1{color:#1b381e;font-size:26px}h2{color:#1b381e}
.card{background:#fff;border:1px solid #e4dcc8;border-radius:12px;padding:12px;margin:10px 0}.b{width:100%;max-height:340px;background:#fff;border:1px solid #e4dcc8;border-radius:12px}
.opt,nav button{font:inherit;margin:4px 6px 4px 0;padding:8px 14px;border-radius:999px;border:1.5px solid #1b381e;background:#fff;cursor:pointer}nav button{background:#1b381e;color:#fff}.fb{color:#1f5c45;font-weight:600}nav{display:flex;gap:10px;align-items:center;margin-top:16px}
</style></head><body><h1 id="t"></h1><div id="r"></div><nav><button id="p">Back</button><span id="n"></span><button id="x">Next</button></nav>
<script type="application/json" id="d">${data}</script><script>${script}</script></body></html>`
}
