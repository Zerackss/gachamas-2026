/* The tree topper: "Winter Blossom", a fan-made figure of Kamisato Ayaka, built entirely in code.
   Adapted from a stand-alone viewer: fewer triangles, and colours lifted to suit the lighting here. */
(function () {
const T = THREE, LIGHT = 1.5;
// Front is +Z; Y is up. All dimensions are in arbitrary model units.
const PI=Math.PI, TAU=PI*2;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const M=(color,roughness=.69,metalness=0)=>new T.MeshLambertMaterial({color:new T.Color(color).multiplyScalar(LIGHT),side:T.DoubleSide});
const C={skin:M(0xffd8bd),hair:M(0xc6c8e5),hairShade:M(0xb8bad8),navy:M(0x26304e),blue:M(0x9ca9dd),pale:M(0xd2d9f7),white:M(0xf5f1ef),gold:M(0xd9ad59,.48,.13),pink:M(0xd85f8f),pinkLight:M(0xf185a5),black:M(0x352e3b),eyeWhite:M(0xfffbf7),iris:M(0x5a729e),irisLight:M(0x9cb3d7),pupil:M(0x27344e),glint:M(0xffffff),blush:M(0xf4a4a0),mouth:M(0xa65a58)};
function mesh(g,m,root,name=''){const o=new T.Mesh(g,m);o.name=name;o.castShadow=true;o.receiveShadow=true;root.add(o);return o;}
function ell(root,m,x,y,z,sx,sy,sz,name=''){const o=mesh(new T.SphereGeometry(1,16,10),m,root,name);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o;}
function tube(root,pts,r,m,name=''){const curve=new T.CatmullRomCurve3(pts.map(p=>Array.isArray(p)?V(...p):p));return mesh(new T.TubeGeometry(curve,Math.min(28,Math.max(8,pts.length*2)),r,4,false),m,root,name);}
function geom(pos,indices){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();return g;}
function surface(root,fn,m,nu=48,nv=24,name=''){nu=Math.ceil(nu*.5);nv=Math.ceil(nv*.3);const p=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=fn(i/nu,j/nv);p.push(q.x,q.y,q.z);}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;ix.push(a,b,a+1,a+1,b,b+1);}return mesh(geom(p,ix),m,root,name);}
// Smooth variable-radius organic loft, using interpolated sections [x,y,z,rx,rz].
function loft(root,sections,m,name='',n=48,k=40){n=Math.ceil(n*.36);k=Math.ceil(k*.36);const centers=new T.CatmullRomCurve3(sections.map(s=>V(s[0],s[1],s[2])));const radii=new T.CatmullRomCurve3(sections.map(s=>V(s[3],s[4],0)));const p=[],ix=[];for(let j=0;j<=n;j++){const t=j/n,c=centers.getPoint(t),r=radii.getPoint(t);for(let i=0;i<k;i++){const a=TAU*i/k;p.push(c.x+Math.max(.001,r.x)*Math.cos(a),c.y,c.z+Math.max(.001,r.y)*Math.sin(a));}}for(let j=0;j<n;j++)for(let i=0;i<k;i++){const a=j*k+i,b=j*k+(i+1)%k;ix.push(a,a+k,b,b,a+k,b+k);}for(let end of [0,n]){const c=centers.getPoint(end/n),a=p.length/3;p.push(c.x,c.y,c.z);for(let i=0;i<k;i++)ix.push(a,end*k+(i+1)%k,end*k+i);}return mesh(geom(p,ix),m,root,name);}
function shape(fn){const s=new T.Shape();fn(s);return s;}
function polygon(points){return shape(s=>{s.moveTo(...points[0]);for(const p of points.slice(1))s.lineTo(...p);s.closePath();});}
function oval(rx,ry,cx=0,cy=0){return shape(s=>{s.absellipse(cx,cy,rx,ry,0,TAU,false);});}
function relief(root,s,m,project,name=''){const flat=new T.ShapeGeometry(s,8),p=flat.attributes.position,idx=flat.index;const out=[];const xy=i=>[p.getX(i),p.getY(i)];const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];function tri(a,b,c,n){if(n){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);tri(a,ab,ca,n-1);tri(ab,b,bc,n-1);tri(ca,bc,c,n-1);tri(ab,bc,ca,n-1);}else for(const q of [a,b,c]){const v=project(...q);out.push(v.x,v.y,v.z);}}for(let i=0;i<idx.count;i+=3)tri(xy(idx.getX(i)),xy(idx.getX(i+1)),xy(idx.getX(i+2)),1);flat.dispose();const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(out,3));g.computeVertexNormals();const o=mesh(g,m,root,name);o.castShadow=false;return o;}
function plaque(root,s,m,x,y,z,depth=.05,bevel=.012,ry=0,name=''){const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSegments:1,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:8});g.translate(0,0,-depth/2);const o=mesh(g,m,root,name);o.position.set(x,y,z);o.rotation.y=ry;return o;}
function flower(root,project,cx,cy,size,m,center=C.gold){for(let i=0;i<5;i++){const a=TAU*i/5+PI/2,dx=Math.cos(a),dy=Math.sin(a);const s=shape(s=>{s.moveTo(0,0);s.bezierCurveTo(-.52,.27,-.64,.86,-.20,1);s.quadraticCurveTo(0,.83,.20,1);s.bezierCurveTo(.64,.86,.52,.27,0,0);});relief(root,s,m,(u,v)=>project(cx+size*(u*dy+v*dx),cy+size*(-u*dx+v*dy)));}relief(root,oval(size*.13,size*.13,cx,cy),center,project);}
function knot(root,x,y,z,scale=1,back=false){const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(scale);if(back)g.rotation.y=PI;root.add(g);for(const sign of [-1,1]){tube(g,[[0,0,0],[sign*.11,.115,.01],[sign*.19,.065,.01],[sign*.13,-.02,.025],[0,0,.015]],.036,C.pink);tube(g,[[0,0,0],[sign*.04,.10,.03],[sign*.045,.19,.015],[-sign*.015,.20,.015],[0,.04,.02]],.029,C.pink);}ell(g,C.pink,0,0,.035,.063,.058,.055);tube(g,[[.01,-.02,0],[.025,-.16,0],[.043,-.27,0]],.031,C.pink);loft(g,[[.043,-.25,0,.029,.029],[.049,-.31,0,.048,.034],[.055,-.47,0,.057,.037],[.055,-.49,0,.05,.033]],C.pink,'silk tassel',20,24);return g;}
function createCharacter(){const root=new T.Group();root.name='Winter Blossom';
// Skirt / petticoat: flared, scalloped layered silhouette.
const skirt=(a,y,offset=0)=>{const t=T.MathUtils.clamp((y-.14)/1.08,0,1),r=1.04-.57*Math.pow(t,.83),wave=(1-t)*.038*Math.cos(10*a);return V((r+wave+offset)*Math.sin(a),y+(1-t)*.025*Math.cos(10*a),(.77*r+wave+offset)*Math.cos(a)-.04);};
const skirtSurface=(a0,a1,y0,y1,m,off=0,n='')=>surface(root,(u,v)=>skirt(a0+(a1-a0)*u,y0+(y1-y0)*v,off),m,64,32,n);
skirtSurface(-PI,PI,.14,1.22,C.white,.015,'white scalloped underskirt');
skirtSurface(-PI,PI,.27,1.23,C.blue,.035,'periwinkle overskirt');
// A closed bottom so it reads as a sculpt, not a hollow dress.
surface(root,(u,v)=>{const a=TAU*u,r=skirt(a,.14,.015);return V(r.x*v,.14+(.025*Math.cos(10*a))*v,(r.z+.04)*v-.04);},C.white,72,10,'underside');
for(let i=0;i<10;i++){const a=i*TAU/10;tube(root,Array.from({length:12},(_,j)=>skirt(a,.29+j*.073,.039)),.009,C.pale);}
// Structured navy armor panels, gold piping and blossom crests.
for(const [a,w] of [[0,.43],[-1.46,.40],[1.46,.40],[-2.72,.43],[2.72,.43]]){
 const bot=.34,top=1.22;const width=y=>w*(.83+.17*(1-y));const pp=(u,y,off=.064)=>skirt(a+u*width(y),y,off);
 surface(root,(u,v)=>pp(2*u-1,bot+(top-bot)*v),C.navy,32,24,'indigo skirt panel');
 const trim=(side)=>Array.from({length:22},(_,j)=>pp(side,bot+(top-bot)*j/21,.077));
 tube(root,trim(-1),.025,C.gold);tube(root,trim(1),.025,C.gold);tube(root,Array.from({length:22},(_,j)=>pp(-1+2*j/21,bot,.077)),.026,C.gold);
 flower(root,(x,y)=>pp(x,y,.086),0,.49,.10,C.gold,C.pale);
}
// Cloud scrolls and flowers in the exposed blue panels.
for(const a of [-.85,.85,-2.04,2.04,PI]){const pr=(u,v)=>skirt(a+u,v,.047);const cloud=shape(s=>{s.moveTo(-.24,.40);s.bezierCurveTo(-.12,.36,.12,.35,.19,.47);s.bezierCurveTo(.27,.63,.04,.72,-.06,.59);s.bezierCurveTo(-.15,.49,.05,.46,.08,.55);s.bezierCurveTo(.08,.63,-.02,.61,-.01,.56);s.bezierCurveTo(-.06,.53,-.07,.56,-.06,.61);s.bezierCurveTo(.05,.77,.36,.67,.30,.48);s.bezierCurveTo(.25,.31,-.02,.28,-.24,.33);s.closePath();});relief(root,cloud,C.pale,pr);flower(root,pr,-.13,.71,.09,C.white,C.gold);}
// Sitting feet, rounded soles with warm gold edging.
for(const sign of [-1,1]){const x=sign*.36;ell(root,C.white,x,.44,.61,.275,.28,.36,'sock');ell(root,C.gold,x,.34,.88,.272,.326,.22,'gold shoe welt');ell(root,C.navy,x,.34,.957,.23,.28,.17,'navy shoe sole');}
// Body and collar.
loft(root,[[0,1.10,0,.49,.37],[0,1.28,0,.46,.34],[0,1.58,0,.43,.31],[0,1.80,0,.35,.27],[0,1.92,0,.24,.21]],C.navy,'fitted armored bodice');
loft(root,[[0,1.12,0,.49,.38],[0,1.19,0,.49,.38],[0,1.24,0,.48,.37]],C.gold,'belt trim',16,48);
loft(root,[[0,1.19,0,.49,.39],[0,1.24,0,.49,.39],[0,1.32,0,.46,.36]],C.pink,'obi cord',18,48);
ell(root,C.skin,0,1.91,.015,.23,.22,.22,'neck');
loft(root,[[0,1.72,.03,.29,.23],[0,1.83,.03,.28,.24],[0,1.91,.03,.27,.24]],C.navy,'raised collar',20,40);
tube(root,Array.from({length:41},(_,i)=>V(.28*Math.sin(i/40*TAU),1.91,.24*Math.cos(i/40*TAU)+.03)),.019,C.gold);
flower(root,(u,v)=>V(u,1.61+v,.326),0,0,.10,C.gold,C.white);
// Bell sleeves, cuffs, and mitten-like hands.
for(const s of [-1,1]){
 const sec=[[s*.33,1.78,.02,.18,.19],[s*.51,1.69,.10,.24,.24],[s*.60,1.46,.25,.26,.27],[s*.56,1.18,.48,.28,.26],[s*.51,1.13,.53,.26,.23]];
 loft(root,sec,C.blue,'kimono bell sleeve');
 const cuff=[[s*.56,1.22,.49,.28,.265],[s*.51,1.13,.55,.27,.245],[s*.47,1.085,.57,.24,.22]];loft(root,cuff,C.white,'ivory sleeve cuff',25,40);
 loft(root,[[s*.56,1.245,.49,.284,.268],[s*.51,1.16,.56,.273,.249],[s*.50,1.145,.56,.27,.247]],C.gold,'gilded cuff band',22,40);
 flower(root,(u,v)=>V(s*.54+u,1.31+v,.78-Math.abs(u)*.13),0,0,.068,C.navy,C.gold);
 ell(root,C.skin,s*.20,1.20,.86,.17,.142,.17,'hand');ell(root,C.skin,s*.095,1.255,.88,.068,.075,.085,'thumb');
}
// Obi bow on the back, structured folded lobes with gold hems.
for(const sign of [-1,1]){const bow=shape(s=>{s.moveTo(0,0);s.bezierCurveTo(sign*.19,.16,sign*.43,.36,sign*.54,.31);s.quadraticCurveTo(sign*.65,.05,sign*.53,-.19);s.bezierCurveTo(sign*.32,-.22,sign*.11,-.10,0,0);s.closePath();});plaque(root,bow,C.gold,0,1.32,-.43,.16,.025,0,'bow border');const o=plaque(root,bow,C.navy,0,1.32,-.55,.15,.018,0,'obi bow');o.scale.set(.90,.85,1);}
ell(root,C.navy,0,1.32,-.61,.16,.14,.13);knot(root,0,1.27,-.70,.88,true);knot(root,0,1.17,.45,.69);
// Face, ears, and sculpted hair cap.
const H={x:.95,y:.86,z:.73,cy:2.65,cz:.055};
ell(root,C.skin,0,H.cy,H.cz,H.x,H.y,H.z,'rounded face');
for(const s of [-1,1])ell(root,C.skin,s*.88,2.52,.09,.15,.22,.16,'ear');
const face=(x,y,d=.007)=>V(x,y,H.cz+H.z*Math.sqrt(Math.max(.01,1-(x/H.x)**2-((y-H.cy)/H.y)**2))+d);
const cap=(a,t,off=0)=>{const front=(Math.cos(a)+1)/2,limit=2.21-1.10*Math.pow(front,1.75),p=t*limit;return V((1.00+off)*Math.sin(p)*Math.sin(a),H.cy+(.94+off)*Math.cos(p),H.cz+(.79+off)*Math.sin(p)*Math.cos(a));};
surface(root,(u,v)=>cap(TAU*u,v),C.hair,100,48,'swept scalp');
// Sculped forehead fringe, individual overlapping tapered locks.
for(let i=0;i<5;i++){const x=(i-2)*.285;const outer=Math.abs(i-2);const topX=x*.53;const tipY=2.82-outer*.025;const tipZ=face(x,tipY,.082).z;
 loft(root,[[topX,3.52,.25,.025,.035],[topX,3.42,.49,.13,.105],[x*.80,3.24,.67-outer*.027,.168,.113],[x,3.01,.745-outer*.045,.154,.092],[x,tipY+.04,tipZ-.03,.137,.066],[x,tipY,tipZ-.025,.11,.049],[x,tipY-.018,tipZ-.03,.075,.024]],C.hair,'sculpted fringe lock '+(i+1),36,36);
}
// The cheek-length hime-cut side locks.
for(const s of [-1,1]){loft(root,[[s*.60,3.30,.40,.11,.15],[s*.78,3.11,.42,.16,.18],[s*.85,2.78,.43,.155,.16],[s*.84,2.48,.46,.13,.14],[s*.79,2.18,.48,.145,.12],[s*.76,2.07,.47,.115,.095],[s*.75,2.05,.46,.077,.06]],C.hair,'straight side lock');knot(root,s*.81,2.52,.57,.78);}
// Large rear ponytail: asymmetric S-shaped sculpt with a tapered end.
loft(root,[[0,3.47,-.40,.10,.11],[0,3.53,-.62,.28,.25],[.02,3.37,-.87,.38,.34],[.04,3.08,-1.00,.39,.34],[-.02,2.73,-1.03,.32,.28],[-.11,2.38,-1.05,.27,.24],[-.10,2.04,-1.10,.30,.23],[.04,1.74,-1.13,.32,.23],[.14,1.48,-1.10,.27,.19],[.12,1.25,-1.03,.18,.13],[-.03,1.13,-.98,.09,.068],[-.15,1.12,-.96,.008,.008]],C.hair,'flowing ponytail',100,64);
// Subtle swept strands sculpted into the ponytail and scalp.
tube(root,[[.09,3.43,-.94],[.15,3.10,-1.30],[.08,2.75,-1.30],[-.04,2.37,-1.28],[.00,2.04,-1.32],[.17,1.73,-1.31],[.24,1.49,-1.24],[.14,1.28,-1.14]],.012,C.hairShade);
for(const s of [-1,1]){const pts=[];for(let j=0;j<16;j++){const t=j/15;pts.push(cap(s*(1.35+.66*t),.17+.79*t,.007));}tube(root,pts,.012,C.hairShade);}
// Hair crown: gold-edged black wings, central crescent and blossom.
for(const sign of [-1,1]){const wing=polygon([[0,0],[sign*.20,.34],[sign*.70,.42],[sign*.80,.13],[sign*.29,-.01]]);plaque(root,wing,C.gold,0,3.47,-.14,.14,.027,0,'crown wing gold');const w=plaque(root,wing,C.navy,sign*.025,3.51,-.055,.12,.012);w.scale.set(.83,.75,1);}
const crest=shape(s=>{s.moveTo(-.45,.16);s.bezierCurveTo(-.44,.48,-.55,.53,-.60,.52);s.bezierCurveTo(-.64,.54,-.58,.60,-.48,.57);s.quadraticCurveTo(-.34,.54,-.34,.43);s.bezierCurveTo(-.31,.22,-.13,.22,0,.28);s.bezierCurveTo(.13,.22,.31,.22,.34,.43);s.quadraticCurveTo(.34,.54,.48,.57);s.bezierCurveTo(.58,.60,.64,.54,.60,.52);s.bezierCurveTo(.55,.53,.44,.48,.45,.16);s.quadraticCurveTo(0,-.10,-.45,.16);s.closePath();});
plaque(root,crest,C.gold,0,3.47,.04,.10,.028,0,'gold crescent crest');flower(root,(u,v)=>V(u,3.68+v,.127),0,0,.15,C.gold,C.pale);
for(const s of [-1,1]){tube(root,[[s*.05,3.46,-.44],[s*.27,3.40,-.63],[s*.49,3.24,-.68],[s*.55,3.34,-.57],[s*.27,3.45,-.42]],.047,C.pink,'hair ribbon loop');tube(root,[[s*.31,3.36,-.56],[s*.48,3.17,-.63],[s*.58,2.99,-.64]],.038,C.pink);loft(root,[[s*.58,3.00,-.64,.045,.038],[s*.61,2.93,-.64,.068,.047],[s*.63,2.76,-.63,.082,.052],[s*.63,2.73,-.63,.069,.045]],C.pink,'rear hair tassel',22,28);}
// Curvature-conforming eyes: layered anime shapes rather than spherical eyeballs.
for(const s of [-1,1]){const cx=s*.375,cy=2.59;const proj=(d)=>(u,v)=>face(cx+s*u,cy+v,d);
 const outline=shape(p=>{p.moveTo(-.245,.065);p.bezierCurveTo(-.18,.215,.075,.23,.235,.10);p.bezierCurveTo(.21,-.115,.12,-.185,-.025,-.185);p.bezierCurveTo(-.16,-.18,-.24,-.09,-.245,.065);p.closePath();});relief(root,outline,C.black,proj(.016),'eye outline');
 const white=shape(p=>{p.moveTo(-.205,.06);p.bezierCurveTo(-.14,.167,.067,.185,.196,.083);p.bezierCurveTo(.175,-.09,.10,-.16,-.025,-.16);p.bezierCurveTo(-.14,-.15,-.205,-.07,-.205,.06);p.closePath();});relief(root,white,C.eyeWhite,proj(.024),'eye white');
 relief(root,oval(.132,.164,-.008,-.001),C.pupil,proj(.031),'iris outline');relief(root,oval(.109,.139,-.008,-.01),C.iris,proj(.039),'blue iris');relief(root,oval(.078,.060,-.008,-.084),C.irisLight,proj(.045));relief(root,oval(.051,.097,-.009,.024),C.pupil,proj(.049));relief(root,oval(.034,.046,-.044,.073),C.glint,proj(.054));relief(root,oval(.019,.024,.055,.013),C.glint,proj(.054));
 const lashes=shape(p=>{p.moveTo(-.25,.06);p.bezierCurveTo(-.18,.23,.06,.245,.21,.14);p.lineTo(.29,.19);p.lineTo(.245,.095);p.lineTo(.30,.105);p.lineTo(.225,.04);p.bezierCurveTo(.09,.18,-.10,.19,-.235,.045);p.closePath();});relief(root,lashes,C.black,proj(.061),'upper eyelashes');
 relief(root,oval(.077,.035,s*.0+.12,-.242),C.blush,proj(.012),'cheek blush');
}
// Tiny beauty mark, sculpted nose and relaxed smile.
relief(root,oval(.017,.017,.58,2.40),C.black,(x,y)=>face(x,y,.019),'beauty mark');
ell(root,C.skin,0,2.41,.774,.045,.040,.055,'small nose');
tube(root,[-.105,-.055,0,.055,.105].map(x=>face(x,2.25+.05*(x/.105)**2,.018)),.012,C.mouth,'smile');
// Folding fan, held open in both hands. Real wedge geometry with ribs.
const fan=new T.Group();fan.name='open folding fan';fan.position.set(0,1.20,1.0);fan.rotation.x=-.11;root.add(fan);
const angle0=.56,angle1=PI-.56,r=.64,inner=.12;
function wedge(a,b,r0,r1){return shape(s=>{s.moveTo(r0*Math.cos(a),r0*Math.sin(a));s.lineTo(r1*Math.cos(a),r1*Math.sin(a));s.absarc(0,0,r1,a,b,false);s.lineTo(r0*Math.cos(b),r0*Math.sin(b));s.absarc(0,0,r0,b,a,true);s.closePath();});}
plaque(fan,wedge(angle0,angle1,.015,r),C.gold,0,0,0,.05,.013,0,'fan gold body');plaque(fan,wedge(angle0+.035,angle1-.40,.29,r-.045),C.navy,0,0,.034,.025,.005,0,'navy fan leaf');
for(let i=0;i<=10;i++){const a=angle0+(angle1-angle0)*i/10;tube(fan,[[0,0,.045],[.19*Math.cos(a),.19*Math.sin(a),.049],[.32*Math.cos(a),.32*Math.sin(a),.049]],.013,C.gold,'fan bamboo rib');}
flower(fan,(x,y)=>V(x,y,.06),.12,.45,.12,C.white,C.gold);
tube(fan,[[-.32,.42,.061],[-.15,.45,.061],[.03,.39,.061],[.26,.39,.061]],.006,C.gold,'fan branch');
ell(fan,C.gold,0,.025,.045,.07,.055,.045,'fan pivot');
return root;}
window.buildTopper = createCharacter;
})();
