/* Design Studies: shared tools for every study page.
   Load it in <head>, before the page's own scripts:
     <script src="../shared/studio.js" data-study="zuhause"></script>
   It adds chips after "Save image" in the page's Show menu:
   - Share this setup: copies a link that carries the page's saved design (S) and scene (V).
     Opening that link puts that setup in place and keeps the visitor's own to go back to.
   - Revisions: a timeline of the study's past versions, loaded straight from this repo's
     git history (raw.githubusercontent.com) into a live, sealed-off frame.
   It also adds "Design notes": a short "Why it's built this way" panel from WHY below,
   and "Floor plan": a top-down plan cut from the page's own 3D scene (see Floor plan below for the page's hook).
   A new study: add it to REG below (its localStorage keys, title, revisions), its notes to WHY, its STUDIO_3D hook, and add the tag. */
/* Soft corner shadows (screen-space ambient occlusion), shared by every study.
   Where walls meet floors and ceilings, and under things that sit on the ground, the light
   is a little dimmer. A page makes one with STUDIO_AO(R,{r,k}) once THREE has loaded
   (r: reach in metres, k: how dark, 0 to 1; gs/gp: how the shade is eased for the screen and
   for a composer's linear buffer), sets ao.on each frame (off in light mode,
   X-ray and line drawing), then either
     draws with ao.draw(scene,cam)           instead of R.render(scene,cam), or
     adds ao.pass(scene,cam) to its composer right after the RenderPass.
   It costs one extra pass over the scene at half size, plus two small blurs. Glass, water,
   leaves, sky and anything see-through are left out of it; everything goes through R.render,
   so Floor plan's hold covers it too. Defined before the revision-frame check below, so a
   page loaded inside Revisions still finds it. */
window.STUDIO_AO=window.STUDIO_AO||function(R,o){
 o=o||{};const T=THREE,L=Math.log2(30001),api={on:true,r:o.r||.7,k:o.k==null?.6:o.k,gs:o.gs||.6,gp:o.gp||1,n:o.n||12};
 if(!R.capabilities.isWebGL2&&!R.extensions.get('OES_standard_derivatives')){api.on=false;api.draw=(s,c)=>R.render(s,c);api.pass=()=>({enabled:false,needsSwap:false,setSize(){},render(){}});return api}
 const VQ='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 /* 1. a view of the scene's depth and facing, packed in one ordinary 8-bit target */
 const NM=new T.ShaderMaterial({side:T.DoubleSide,clipping:true,extensions:{derivatives:true},
  vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vP;void main(){\n#include <begin_vertex>\n#include <project_vertex>\n#include <logdepthbuf_vertex>\n#include <clipping_planes_vertex>\nvP=mvPosition.xyz;}',
  fragmentShader:'#include <common>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvarying vec3 vP;uniform float fl;\n'+
  'vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 r=n.xy;if(n.z<0.)r=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return r*.5+.5;}\n'+
  'void main(){\n#include <clipping_planes_fragment>\n#include <logdepthbuf_fragment>\nvec3 n=normalize(cross(dFdx(vP),dFdy(vP)));float d=clamp(log2(1.-vP.z)/'+L.toFixed(6)+',0.,1.);float v=floor(d*65535.+.5),hi=floor(v/256.);'+
  'gl_FragColor=vec4(fl>.5?vec2(0.):max(oct(n),vec2(2./255.)),hi/255.,(v-hi*256.)/255.);}',uniforms:{fl:{value:0}}});
 const HIDE=new T.MeshBasicMaterial({visible:false}),C=new WeakMap();
 const skip=m=>!m||m.visible===false||m.transparent||m.alphaTest>0||m.alphaMap||m.side===T.BackSide||m.depthWrite===false||m.wireframe||m.colorWrite===false||m.isShaderMaterial||m.isRawShaderMaterial||m.isPointsMaterial||m.isLineBasicMaterial||m.isSpriteMaterial||m.userData.noAO;
 function mapM(m){if(skip(m))return HIDE;let a=C.get(m);if(!a){a=NM.clone();a.uniforms={fl:{value:m.isMeshBasicMaterial?1:0}};C.set(m,a)}
  if(a.clippingPlanes!==m.clippingPlanes)a.clippingPlanes=m.clippingPlanes;a.clipIntersection=m.clipIntersection;return a}
 /* 2. how much of each point's surroundings is blocked, then two blurs that stop at edges */
 const DEC='float dz(vec4 c){return exp2((c.b*65280.+c.a*255.)/65535.*'+L.toFixed(6)+')-1.;}\n';
 const AM=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tN:{value:null},P:{value:new T.Matrix4()},ort:{value:0},rad:{value:1},res:{value:new T.Vector2()}},vertexShader:VQ,
  fragmentShader:'uniform sampler2D tN;uniform mat4 P;uniform float ort,rad;uniform vec2 res;varying vec2 vUv;\n'+DEC+
  'vec3 pos(vec2 uv,float d){vec2 c=uv*2.-1.;return ort>.5?vec3((c.x-P[3][0])/P[0][0],(c.y-P[3][1])/P[1][1],-d):vec3(d*(c.x+P[2][0])/P[0][0],d*(c.y+P[2][1])/P[1][1],-d);}\n'+
  'vec2 prj(vec3 p){return (ort>.5?vec2(P[0][0]*p.x+P[3][0],P[1][1]*p.y+P[3][1]):vec2(P[0][0]*p.x+P[2][0]*p.z,P[1][1]*p.y+P[2][1]*p.z)/(-p.z))*.5+.5;}\n'+
  'vec3 dec(vec2 e){e=e*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;return normalize(n);}\n'+
  'void main(){vec4 c=texture2D(tN,vUv);if(c.b*65280.+c.a*255.>65530.||c.r+c.g<1./255.){gl_FragColor=vec4(1.);return;}\n'+
  'float d=dz(c);vec3 p=pos(vUv,d),n=dec(c.rg);\n'+
  'float pxm=(ort>.5?P[1][1]:P[1][1]/d)*res.y*.5;float r=rad*(1.+d*.004);r=clamp(r,3./pxm,res.y*.22/pxm);\n'+
  'vec3 t=normalize(cross(abs(n.y)<.95?vec3(0.,1.,0.):vec3(1.,0.,0.),n)),b=cross(n,t);\n'+
  'float nz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float oc=0.;\n'+
  'for(int i=0;i<N;i++){float fi=float(i),u=(fi+.5)/float(N),a=fi*2.39996+nz*6.28318,s=sqrt(u);vec3 h=vec3(cos(a)*s,sin(a)*s,sqrt(1.-u));\n'+
  ' float sc=mix(.12,1.,fract(fi*.618034+nz));sc*=sc;vec3 q=p+(t*h.x+b*h.y+n*h.z)*r*sc;vec2 su=prj(q);if(su.x<0.||su.y<0.||su.x>1.||su.y>1.)continue;\n'+
  ' vec4 cs=texture2D(tN,su);float sz=-dz(cs);float bias=.0006*d+.03*r;\n'+
  ' oc+=step(q.z+bias,sz)*smoothstep(0.,1.,r/max(abs(p.z-sz),1e-4));}\n'+
  'gl_FragColor=vec4(vec3(1.-oc/float(N)),1.);}',defines:{N:api.n}});
 const BM=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tA:{value:null},tN:{value:null},dir:{value:new T.Vector2()}},vertexShader:VQ,
  fragmentShader:'uniform sampler2D tA,tN;uniform vec2 dir;varying vec2 vUv;\n'+DEC+'void main(){float d0=dz(texture2D(tN,vUv)),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=vUv+dir*float(i);float d=dz(texture2D(tN,u)),k=(4.-abs(float(i)))*max(0.,1.-abs(d-d0)/(.03*d0+.05));s+=texture2D(tA,u).r*k;w+=k;}gl_FragColor=vec4(vec3(w>0.?s/w:1.),1.);}'});
 /* 3. darken what was drawn: dst = dst × shade */
 const CM=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,
  uniforms:{tA:{value:null},k:{value:.6},gm:{value:1}},vertexShader:VQ,fragmentShader:'uniform sampler2D tA;uniform float k,gm;varying vec2 vUv;void main(){float a=texture2D(tA,vUv).r;float v=pow(mix(1.,smoothstep(0.,1.,a),k),gm);gl_FragColor=vec4(v,v,v,1.);}'});
 const QC=new T.OrthographicCamera(-1,1,1,-1,0,1),QS=new T.Scene(),Q=new T.Mesh(new T.PlaneGeometry(2,2),AM);Q.frustumCulled=false;QS.add(Q);
 const rt=(lin,dep)=>new T.WebGLRenderTarget(4,4,{minFilter:lin?T.LinearFilter:T.NearestFilter,magFilter:lin?T.LinearFilter:T.NearestFilter,format:T.RGBAFormat,type:T.UnsignedByteType,depthBuffer:dep,stencilBuffer:false,generateMipmaps:false});
 const rN=rt(0,true),rA=rt(1,false),rB=rt(1,false),V2=new T.Vector2(),CC=new T.Color(),SW=[],SV=[];
 function quad(m,target){Q.material=m;R.setRenderTarget(target);R.render(QS,QC)}
 function pre(scene,cam,W,H){
  const s=Math.min(.5,1400/Math.max(W,H)),w=Math.max(1,Math.round(W*s)),h=Math.max(1,Math.round(H*s));if(rN.width!==w||rN.height!==h){rN.setSize(w,h);rA.setSize(w,h);rB.setSize(w,h)}
  const prt=R.getRenderTarget(),pac=R.autoClear,pa=R.getClearAlpha(),bg=scene.background,ov=scene.overrideMaterial,au=R.shadowMap.autoUpdate,nu=R.shadowMap.needsUpdate;R.getClearColor(CC);
  scene.traverseVisible(x=>{if(x.isMesh){SW.push(x,x.material);x.material=Array.isArray(x.material)?x.material.map(mapM):mapM(x.material)}else if(x.isPoints||x.isLine||x.isSprite){SV.push(x);x.visible=false}});
  scene.background=null;scene.overrideMaterial=null;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=false;R.autoClear=true;R.setClearColor(0x8080ff,1);
  try{R.setRenderTarget(rN);R.render(scene,cam)}finally{
   for(let i=0;i<SW.length;i+=2)SW[i].material=SW[i+1];for(const x of SV)x.visible=true;SW.length=SV.length=0;
   scene.background=bg;scene.overrideMaterial=ov;R.shadowMap.autoUpdate=au;R.shadowMap.needsUpdate=nu;R.setClearColor(CC,pa)}
  const U=AM.uniforms;U.tN.value=rN.texture;U.P.value.copy(cam.projectionMatrix);U.ort.value=cam.isOrthographicCamera?1:0;U.rad.value=api.r;U.res.value.set(w,h);quad(AM,rA);
  BM.uniforms.tN.value=rN.texture;BM.uniforms.tA.value=rA.texture;BM.uniforms.dir.value.set(1/w,0);quad(BM,rB);BM.uniforms.tA.value=rB.texture;BM.uniforms.dir.value.set(0,1/h);quad(BM,rA);
  R.autoClear=pac;R.setRenderTarget(prt)}
 function apply(target,g){CM.uniforms.tA.value=rA.texture;CM.uniforms.k.value=api.k;CM.uniforms.gm.value=g;const pac=R.autoClear;R.autoClear=false;quad(CM,target);R.autoClear=pac}
 api.draw=function(scene,cam){if(!api.on){R.render(scene,cam);return}R.getDrawingBufferSize(V2);pre(scene,cam,V2.x,V2.y);R.render(scene,cam);apply(null,api.gs)};
 api.pass=function(scene,cam){return{enabled:true,needsSwap:false,clear:false,renderToScreen:false,setSize(){},
  render(r,wb,rb){if(!api.on)return;const c=typeof cam==='function'?cam():cam;pre(scene,c,rb.width,rb.height);apply(rb,api.gp)}}};
 return api};
/* Fog and a plain background colour are mixed in after tone mapping when a page draws
   straight to the screen, but before it when a composer does ACES itself in its last pass,
   so they come out paler there. STUDIO_UNTONE(scene,exposure,fn) draws fn() with those two
   colours turned back through that last pass, so they look the same either way. */
window.STUDIO_UNTONE=window.STUDIO_UNTONE||function(scene,e,fn){const T=window.THREE,F=scene.fog&&scene.fog.color,B=scene.background&&scene.background.isColor?scene.background:null;
 if(!T||(!F&&!B)){fn();return}const U=STUDIO_UNTONE,M=U.M||(U.M=[new T.Matrix3().set(1.60475,-.53108,-.07367,-.10208,1.10813,-.00605,-.00327,-.07276,1.07602).invert(),new T.Matrix3().set(.59719,.35458,.04823,.076,.90834,.01566,.0284,.13383,.83777).invert()]);
 const un=c=>{let x=[c.r,c.g,c.b].map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4));let y=new T.Vector3(x[0],x[1],x[2]).applyMatrix3(M[0]);
  const f=q=>{q=Math.min(Math.max(q,0),1);const A=1-.983729*q,Bq=.0245786-.432951*q,C=-.000090537-.238081*q;return(-Bq+Math.sqrt(Math.max(Bq*Bq-4*A*C,0)))/(2*A)};
  y.set(f(y.x),f(y.y),f(y.z)).applyMatrix3(M[1]).multiplyScalar(.6/(e||1));return new T.Color(Math.max(y.x,0),Math.max(y.y,0),Math.max(y.z,0))};
 const f0=F&&F.clone(),b0=B&&B.clone();if(F)F.copy(un(F));if(B)B.copy(un(B));try{fn()}finally{if(F)F.copy(f0);if(B)B.copy(b0)}};
(function(){
'use strict';
if(window.__studioRev)return; // inside a revision frame: stay out of the way
const me=document.currentScript,STUDY=me&&me.dataset.study,REPO='24-00237/daszehause',
 /* the studies folder, wherever the site is served (parrocho.org/studies/, a local preview…) */
 SITE=new URL('../',(me&&me.src)||location.href).href;

/* Revisions: [commit, folder the page lived in then, date, what changed]. The newest stop is always the live page.
   The folder is the repo path at that commit: 'zuhause/' before the 11 Dec 2026 move, 'studies/zuhause/' after it. */
const REG={
 zuhause:{t:'das Zuhause',s:'zuhauseS2',v:'zuhauseV',now:'Sky reflections on the glass, water and metal, a soft glow at night, and soft corner shadows.',rev:[
  ['5a62832bd35f125948c47b9fde0e88d4e6b578df','','24 Nov 2026','First version on GitHub. The first two idea batches were already in: the colonnade, the diagonal pool, the cistern with its hanging glass chamber, the glass elevator core, the skylight and the roof solar.'],
  ['1fd536dddb837be22a1aeee0fc1ae25851de22e5','','24 Nov 2026','Study E, the first-home version, with a rough cost. Railings, a staff wing, a water loop, heat control, a smart home and the phase timeline.'],
  ['78df6b62eed398d7dfc9014a6a659bec25835a2a','','24 Nov 2026','Light shaft, water channel, tea house, cinema, stargazing deck and cornerstone. Walk-through, compare and the sun study.'],
  ['e2a4fcb7f6a11d2b2f6009a77c815c47d651e8e1','','24 Nov 2026','Cellar, engawa, rain room, seasonal planting and the orchid desk. Time-lapse, rain mode and material cards.'],
  ['eaa6e2510f677d3621f1de48a25753a6f00c54a6','','24 Nov 2026','Langit, the sky room. The cellar moved clear of the chamber behind a glass bridge; a library stair, bedrooms in the glass room and roller storm shutters.'],
  ['3e41d79c360ce5325158570194dc6c9c751fb0c6','','25 Nov 2026','A void round the core, a security and data room, elevator doors across the void, and storm shutters floor by floor.'],
  ['d53fd3c78c31b82dbf7ca132731ef1a263c817c8','zuhause/','25 Nov 2026','Its own page in Design Studies, with a title card and the controls gathered into Camera, Show and Tools menus.'],
  ['5f23b2daba2aeac166bb6e90c9fd1717a21e2efd','zuhause/','26 Nov 2026','The cistern can flood to 200%, with solid ground in the half section.'],
  ['79974ecf49119f3346b082380026add1f901c073','studies/zuhause/','12 Dec 2026','The cistern view draws the house above as X-ray lines.']]},
 fernweh:{t:'Fernweh',s:'fernwehS',v:'fernwehV',now:'Soft corner shadows, and lights that glow at night.',rev:[
  ['d1b505e4712390b7ea8fe84c88d645ac203986ce','fernweh/','25 Nov 2026','First drawing of the explorer yacht, docked at das Zuhause.'],
  ['23d88d5eb6043bd9266ac36c95f7c072c86a3c3c','fernweh/','25 Nov 2026','A new base design: dark gloss hull, two decks, 40 m wings and a raked bow. The Philippine flag corrected.'],
  ['ba872b981b60190c6f3d0df453765f650d37fe37','fernweh/','25 Nov 2026','The 25-idea batch.'],
  ['3dd9437188ec995765c9af94ac59ca087deefabd','fernweh/','25 Nov 2026','An underwater observatory and 15 more ideas. The observatory came out again in the next revision.'],
  ['c9280a5fae63848dee93d11098118129f98d9c59','fernweh/','25 Nov 2026','Grouped menus, a performance mode, the loading screen, the tour and share previews.'],
  ['79974ecf49119f3346b082380026add1f901c073','studies/fernweh/','12 Dec 2026','Kept in step with the other studies since 25 Nov.']]},
 bergruhe:{t:'Bergruhe',s:'bergruheS',v:'bergruheV',now:'Soft corner shadows, and lights that glow at night.',rev:[
  ['64647eaf7fbcce9b0babcc070e9c61a876ef38cb','bergruhe/','25 Nov 2026','First drawing of the Alpine cabin.'],
  ['79974ecf49119f3346b082380026add1f901c073','studies/bergruhe/','12 Dec 2026','Look up from any view, Heimweg in the garage, and X-ray ghost lines.']]},
 heimweg:{t:'Heimweg',s:'heimwegS',v:'heimwegV',now:'Soft corner shadows, and lights that glow at night.',rev:[
  ['d08efb8a4c3cd65ed7a6d0a35a86149f39484e2e','heimweg/','26 Nov 2026','First drawing of the off-roader.'],
  ['75d58130715cc06536513ea8429a0dbb8ed15fc5','heimweg/','26 Nov 2026','Doors that open properly, with their own glass and a doorway.'],
  ['cd029b81d1473c7794a14f50d4007a023c18b81c','heimweg/','26 Nov 2026','A real cabin to sit in, a boot under a lift-up tailgate, and a steeper approach angle.'],
  ['abf18692f7d797e31be2add0d92ff0f4607e6da4','heimweg/','26 Nov 2026','A real B-pillar, a side-hinged tailgate, side tail lights, a taller stance and step boards.'],
  ['7ba4a0a033c32e4e96b8053f8514a42a733ce996','heimweg/','26 Nov 2026','Rear lamps, the spare wheel and high-lift jack, a 2.75 m base height and expedition gear.'],
  ['46bd1e6212e794e5226b47fd74e255110c7a8f1a','heimweg/','26 Nov 2026','A wider body, a wider track and chunky flares.'],
  ['79974ecf49119f3346b082380026add1f901c073','studies/heimweg/','12 Dec 2026','A tyre width option, and no gap at the open doorways.']]},
 denkraum:{t:'Denkraum',s:'denkraumS',v:'denkraumV',now:'Soft corner shadows where walls meet floors, and under things that stand on the ground.',rev:[
  ['6e24aaaae7cf5f26f747d5a4828b878000d6c078','denkraum/','26 Nov 2026','First drawing of the studio round its vault.'],
  ['79974ecf49119f3346b082380026add1f901c073','studies/denkraum/','12 Dec 2026','Opened on the facade at night, with streets, traffic, trees and lamps below.']]},
 geborgenheit:{t:'Geborgenheit',s:'geborgenheitS',v:'geborgenheitV',now:'Soft corner shadows where walls meet floors, and under things that stand on the ground.',rev:[
  ['79974ecf49119f3346b082380026add1f901c073','studies/geborgenheit/','12 Dec 2026','Drawn once, on 27 Nov, and kept in step with the other studies since.']]},
 sternweh:{t:'Sternweh',s:'sternwehS',v:'sternwehV',now:'Soft corner shadows where walls meet floors, and under things that stand on the ground.',rev:[
  ['9e476da1b7bda6cc4f8df9899b4b0c630cc9b226','sternweh/','27 Nov 2026','First drawing of the observatory home in the Atacama.'],
  ['4e546439113ee2b0d1f6df4b992bb814a2e0ab64','sternweh/','28 Nov 2026','First critique: structure, heat, floods, circulation, light and views.'],
  ['0091cdaf87a42fc2f2b3cea55d37e29ff216c5e6','sternweh/','28 Nov 2026','Second critique: glass sizes, heat, light locks, the arrival and water.'],
  ['bacd6aafa1de728ebc3ce75245c2b8e32e0eeb44','sternweh/','28 Nov 2026','Third critique: a lighter lens, a clean sky, doors, fire and floods.'],
  ['79974ecf49119f3346b082380026add1f901c073','studies/sternweh/','12 Dec 2026','Finishing touches: a faster first paint and eased light between views.']]},
 durchfahrt:{t:'Durchfahrt',plan:false,s:'durchfahrtS',v:'durchfahrtV',now:'Soft corner shadows where walls meet floors, and under things that stand on the ground.',rev:[
  ['01a8167e8730fd676d24b05e7f5c6006a41e03ac','durchfahrt/','28 Nov 2026','First drawing: the network map, the journey timer, the 3D train and the typhoon story run.'],
  ['c5572c3f1e34fa08344fb01d183793eadd331bb0','durchfahrt/','28 Nov 2026','First critique: water-only crossings, slip order, the cab, the pods, a sectioned station and sound.'],
  ['17fb003fbd42898f89d0de72c891ec5d8c9b2e4d','durchfahrt/','28 Nov 2026','Second critique: a route true to the land, timer changes, orange stripes and the story express.'],
  ['f452820b760112f0024bb395bea34b61573cd0c4','durchfahrt/','28 Nov 2026','Keeping the line clear, and the third critique: cab screens with real slip times.'],
  ['60fdb4c1034701b82cdf3a79fe22fcbd65733bfe','studies/durchfahrt/','12 Dec 2026','Opened on the typhoon story; a first How it runs tour under Show.'],
  ['79974ecf49119f3346b082380026add1f901c073','studies/durchfahrt/','12 Dec 2026','Opened on the train, one tap per step: How it runs with cutaways and the junction, the typhoon story, then Build-out.']]},
 endlich:{t:'Endlich',s:'endlichS',v:'endlichV',now:'Soft corner shadows where walls meet floors, and under things that stand on the ground.',rev:[
  ['8ab48468daffbe2f12c4a440315451af501de348','endlich/','11 Dec 2026','First drawing: the ring sunk into the vineyards by Lake Neusiedl, an embassy for each place, and the two drawn sheets.'],
  ['e690f43ad33b05209630720dd23d9e147ded8663','endlich/','11 Dec 2026','Warm afternoon light, wider windows, a planted roof, a limestone court and colonnade options.'],
  ['c98215a36e34fc4f3262e21302c62ed0ef9343e1','endlich/','11 Dec 2026','A limestone neoclassical facade and portico, a freestanding Doric colonnade, solar turned to the east and six turbines.'],
  ['1a7d72326fc932745bbcb2895b6fd98c0e20d8fb','endlich/','11 Dec 2026','The colonnade bowed round the house, with round arched heads on every window and the front door.'],
  ['44f06f9c73568cde376f02e0c12dbc191165ebcd','studies/endlich/','11 Dec 2026','The cornice and carvings built on the colonnade; the entry hall view beside the round table.'],
  ['79974ecf49119f3346b082380026add1f901c073','studies/endlich/','12 Dec 2026','The vines drawn as vines: real plants with trunks and grapes near the drive, a leafy canopy beyond, swaying in the wind.']]}
};
const R=REG[STUDY];if(!R)return;
const BK='studioMine:'+STUDY,LS=window.localStorage;
const get=k=>{try{return LS.getItem(k)}catch(e){return null}},put=(k,v)=>{try{v==null?LS.removeItem(k):LS.setItem(k,v)}catch(e){}};

/* ---------- encoding: JSON, deflated where the browser can, as base64url ---------- */
const b64=u=>{let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const pipe=async(u,st)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(st)).arrayBuffer());
async function encode(o){const u=new TextEncoder().encode(JSON.stringify(o));
 if(window.CompressionStream)try{return 'z'+b64(await pipe(u,new CompressionStream('deflate-raw')))}catch(e){}
 return 'j'+b64(u)}
async function decode(c){let u=unb64(c.slice(1));if(c[0]==='z')u=await pipe(u,new DecompressionStream('deflate-raw'));else if(c[0]!=='j')throw 0;return JSON.parse(new TextDecoder().decode(u))}
/* Only plain values (and one level of objects of plain values) go through; each page checks types itself too. */
const prim=x=>x===null||typeof x==='boolean'||(typeof x==='number'&&isFinite(x))||(typeof x==='string'&&x.length<200);
function tidy(o){if(!o||typeof o!=='object'||Array.isArray(o))return null;const r={};let n=0;
 for(const k in o){if(++n>300||k.length>40)break;const x=o[k];
  if(prim(x))r[k]=x;else if(x&&typeof x==='object'&&!Array.isArray(x)){const y={};for(const j in x)if(prim(x[j]))y[j]=x[j];r[k]=y}}
 return r}

/* ---------- opening a shared link ---------- */
function sharedCode(){const m=location.hash.match(/[#&]setup=([A-Za-z0-9_-]+)/);return m&&m[1]}
async function openShared(code){
 const hide=document.documentElement.style;hide.visibility='hidden';
 try{const p=await decode(code);if(!p||p.t!==STUDY)throw 0;
  if(get(BK)===null)put(BK,JSON.stringify({s:get(R.s),v:get(R.v)})); // keep the visitor's own setup, once
  const s=tidy(p.s),v=tidy(p.v);put(R.s,s?JSON.stringify(s):null);put(R.v,v?JSON.stringify(v):null);
  history.replaceState(null,'',location.pathname+location.search);location.reload()}
 catch(e){hide.visibility='';history.replaceState(null,'',location.pathname+location.search);whenReady(()=>toast('This shared link could not be opened. You are looking at your own setup.'))}}
const first=sharedCode();if(first)openShared(first);
addEventListener('hashchange',()=>{const c=sharedCode();if(c)openShared(c)});

/* ---------- styles ---------- */
const css=`
.stu-bar{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:100000;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 24px);padding:8px 10px 8px 14px;border-radius:8px;background:var(--panel,#f8f3ea);color:var(--ink,#221d18);border:1px solid var(--line,#cbbfac);box-shadow:0 6px 24px rgba(0,0,0,.18);font:500 13.5px/1.35 Archivo,system-ui,sans-serif}
.stu-b{font:600 13px Archivo,system-ui,sans-serif;min-height:34px;padding:0 12px;border-radius:6px;border:1px solid var(--line,#cbbfac);background:transparent;color:inherit;cursor:pointer}
.stu-b:hover{border-color:var(--ink,#221d18)}.stu-b.pri{background:var(--ink,#221d18);color:var(--panel,#f8f3ea);border-color:var(--ink,#221d18)}
.stu-b:focus-visible,.stu-rev input:focus-visible{outline:2px solid var(--acc,var(--glow,#b5742a));outline-offset:2px}
.stu-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:100001;max-width:min(520px,calc(100vw - 24px));padding:10px 14px;border-radius:8px;background:var(--ink,#221d18);color:var(--panel,#f8f3ea);font:500 13.5px/1.4 Archivo,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)}
.stu-toast input{display:block;width:100%;margin-top:8px;font:12px ui-monospace,monospace;padding:6px;border-radius:4px;border:0}
.stu-rev{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;background:var(--bg,#efe7da);color:var(--ink,#221d18);font:15px/1.5 Archivo,system-ui,sans-serif}
.stu-rev header{display:flex;align-items:flex-start;gap:12px;padding:12px 16px;border-bottom:1px solid var(--line,#cbbfac)}
.stu-rev header div{flex:1}.stu-rev h2{margin:0;font:700 17px/1.25 Archivo,system-ui,sans-serif;font-stretch:115%;letter-spacing:.01em}
.stu-rev header p{margin:2px 0 0;color:var(--mute,#6d6457);font-size:13px}
.stu-stage{position:relative;flex:1;min-height:0;background:var(--panel,#f8f3ea)}
.stu-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:var(--panel,#f8f3ea)}
.stu-msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;color:var(--mute,#6d6457);font-size:14px}
.stu-msg b{display:block;color:var(--ink,#221d18);font:700 22px/1.2 Archivo,system-ui,sans-serif;font-stretch:115%;margin-bottom:6px}
.stu-rev footer{padding:10px 16px 14px;border-top:1px solid var(--line,#cbbfac);background:var(--bg,#efe7da)}
.stu-row{display:flex;align-items:center;gap:10px}.stu-row input{flex:1;accent-color:var(--acc,var(--glow,#b5742a))}
.stu-ticks{display:flex;justify-content:space-between;margin:0 54px 0 54px;font:600 11px Archivo,system-ui,sans-serif;letter-spacing:.06em;color:var(--mute,#6d6457)}
.stu-ticks span.on{color:var(--ink,#221d18)}
.stu-note{display:flex;gap:12px;align-items:baseline;margin:8px 0 0;font-size:14px;max-width:820px}
.stu-note b{flex:none;font:700 12px/1.4 Archivo,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;border:1px solid var(--ink,#221d18);border-radius:4px;padding:1px 6px}
.stu-note span{color:var(--ink,#221d18)}.stu-note i{font-style:normal;color:var(--mute,#6d6457)}
@media (max-width:600px){.stu-rev header{padding:10px 12px}.stu-rev footer{padding:8px 12px 12px}.stu-note{flex-direction:column;gap:4px;font-size:13.5px}.stu-ticks{margin:0 50px}}
.stu-fs{position:absolute;right:0;top:50%;transform:translateY(-50%);z-index:9;display:flex;align-items:center;justify-content:center;width:30px;height:48px;padding:0;margin:0;border:1px solid var(--line,#cbbfac);border-right:0;border-radius:6px 0 0 6px;background:var(--panel,#f8f3ea);color:var(--ink,#221d18);opacity:.82;cursor:pointer;transition:opacity .2s,width .15s}
.stu-fs:hover,.stu-fs:focus-visible{opacity:1;width:34px}.stu-fs:focus-visible{outline:2px solid var(--acc,var(--glow,#b5742a));outline-offset:-4px}
.stu-fs svg{width:16px;height:16px;display:block}
html.stu-full,html.stu-full body{overflow:hidden!important}
html.stu-full #stage{position:fixed!important;inset:0!important;width:auto!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;z-index:99990!important}
html.stu-full #stage>:not(canvas,svg,#labs,#glabs,#dims,.vig,.flash,.load,.titlecard,.cap,.stu-fs){display:none!important}
html.stu-full .stu-fs{opacity:.55;right:env(safe-area-inset-right,0px)}html.stu-full .stu-fs:hover,html.stu-full .stu-fs:focus-visible{opacity:1}
@media (max-width:600px){.stu-fs{width:26px;height:44px}}
.stu-why{position:fixed;right:16px;top:16px;bottom:16px;z-index:100000;display:flex;flex-direction:column;width:min(380px,calc(100vw - 32px));background:var(--panel,#f8f3ea);color:var(--ink,#221d18);border:1px solid var(--line,#cbbfac);border-radius:8px;box-shadow:0 10px 40px rgba(0,0,0,.22);font:15px/1.5 Archivo,system-ui,sans-serif}
.stu-why header{display:flex;align-items:flex-start;gap:12px;padding:14px 14px 12px 18px;border-bottom:1px solid var(--line,#cbbfac)}
.stu-why header div{flex:1}.stu-why h2{margin:0;font:700 17px/1.25 Archivo,system-ui,sans-serif;font-stretch:115%;letter-spacing:.01em}
.stu-why header p{margin:2px 0 0;color:var(--mute,#6d6457);font-size:13px}
.stu-why-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 18px 18px;-webkit-overflow-scrolling:touch}
.stu-why-lead{margin:0 0 14px;font-size:15.5px;line-height:1.5}
.stu-why dl{margin:0}.stu-why dl div{padding:10px 0 10px 12px;border-left:3px solid var(--acc,var(--fig,#b5742a));margin:0 0 8px}
.stu-why dt{font:700 11.5px/1.3 Archivo,system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;margin:0 0 3px}
.stu-why dd{margin:0;font-size:14px;line-height:1.5;color:var(--ink,#221d18)}
.stu-why-more{margin:14px 0 0}
@media (max-width:600px){.stu-why{left:0;right:0;top:auto;bottom:0;width:auto;max-height:72vh;max-height:72dvh;border-radius:12px 12px 0 0;border-left:0;border-right:0;border-bottom:0;padding-bottom:env(safe-area-inset-bottom,0px)}.stu-why header{padding:12px 12px 10px 16px}.stu-why-body{padding:12px 16px 16px}}
.stu-plan{position:absolute;inset:0;z-index:8;overflow:hidden;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;color:#221d18;font:500 13px/1.3 Archivo,system-ui,sans-serif}
.stu-plan:active{cursor:grabbing}
html.stu-plan-on #stage>:not(canvas,.stu-plan,.stu-fs){display:none!important}
.stu-plan-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.stu-plan-svg line{stroke:#221d18;stroke-width:1.6;stroke-linecap:round}.stu-plan-svg line.gl{stroke:#5f8fa8;stroke-width:2.2}
.stu-plan-svg polygon{fill:none;stroke:#b5742a;stroke-width:1;stroke-dasharray:4 3;opacity:.75}
.stu-plan-labs{position:absolute;inset:0;pointer-events:none}
.stu-plan-room{position:absolute;left:0;top:0;text-align:center;white-space:nowrap;padding:2px 6px;border-radius:4px;background:rgba(247,243,236,.86)}
.stu-plan-room b{display:block;font:700 12.5px/1.2 Archivo,system-ui,sans-serif;letter-spacing:.02em}
.stu-plan-room span{display:block;font:500 11px/1.25 Archivo,system-ui,sans-serif;color:#6d6457;font-variant-numeric:tabular-nums}
.stu-plan-room.sm span{display:none}
.stu-plan-top{position:absolute;left:12px;top:12px;right:130px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;pointer-events:none}
.stu-plan-tt{padding:6px 10px;border-radius:6px;background:rgba(247,243,236,.92);border:1px solid #cbbfac}
.stu-plan-tt b{font:700 14px/1.2 Archivo,system-ui,sans-serif;font-stretch:115%;margin-right:8px}.stu-plan-tt span{color:#6d6457}
.stu-plan-lv{display:flex;flex-wrap:wrap;gap:6px;pointer-events:auto}
.stu-plan .stu-b{background:rgba(247,243,236,.95);border-color:#cbbfac;color:#221d18}
.stu-plan .stu-b.pri{background:#221d18;color:#f7f3ec;border-color:#221d18}
.stu-plan-x{position:absolute;right:12px;top:12px}
.stu-plan-foot{position:absolute;left:12px;right:12px;bottom:12px;display:flex;align-items:flex-end;justify-content:space-between;gap:12px;pointer-events:none}
.stu-plan-scale{padding:6px 10px;border-radius:6px;background:rgba(247,243,236,.92);font:600 11.5px Archivo,system-ui,sans-serif}
.stu-plan-scale i{display:block;height:6px;border:1.5px solid #221d18;border-top:0;margin-bottom:3px}
.stu-plan-foot p{margin:0;max-width:340px;padding:6px 10px;border-radius:6px;background:rgba(247,243,236,.92);color:#6d6457;font-size:12px;text-align:right}
@media (max-width:600px){.stu-plan-top{right:12px;top:56px}.stu-plan-x{top:10px}.stu-plan-foot p{display:none}.stu-plan-room b{font-size:11.5px}.stu-plan-room span{font-size:10.5px}}`;
function whenReady(f){document.readyState==='loading'?document.addEventListener('DOMContentLoaded',f,{once:true}):f()}
whenReady(()=>{const st=document.createElement('style');st.textContent=css;document.head.appendChild(st)});
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let toastT=0;
function toast(html,ms){document.querySelectorAll('.stu-toast').forEach(t=>t.remove());const t=el('div','stu-toast',html);t.setAttribute('role','status');document.body.appendChild(t);clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),ms||4200);return t}

/* After a shared link: a quiet bar until the visitor keeps it or goes back to their own. */
function sharedBar(){if(get(BK)===null)return;
 const b=el('div','stu-bar',`<span>You're looking at a shared setup of ${esc(R.t)}.</span><button class="stu-b pri" type="button">Keep it</button><button class="stu-b" type="button">Back to mine</button>`);
 const [keep,mine]=b.querySelectorAll('button');
 keep.onclick=()=>{put(BK,null);b.remove()};
 mine.onclick=()=>{let o={};try{o=JSON.parse(get(BK))||{}}catch(e){}put(R.s,o.s==null?null:o.s);put(R.v,o.v==null?null:o.v);put(BK,null);location.reload()};
 document.body.appendChild(b)}
whenReady(sharedBar);

/* ---------- Share this setup ---------- */
async function share(){
 let s=null,v=null;try{s=JSON.parse(get(R.s)||'null')}catch(e){}try{v=JSON.parse(get(R.v)||'null')}catch(e){}
 const url=location.origin+location.pathname+'#setup='+await encode({t:STUDY,s:tidy(s),v:tidy(v)});
 try{await navigator.clipboard.writeText(url);toast('Link copied. Whoever opens it sees '+esc(R.t)+' exactly as you have it now.')}
 catch(e){const t=toast('Copy this link to share your setup:<input readonly>',12000),i=t.querySelector('input');i.value=url;i.focus();i.select()}}

/* ---------- Revisions ---------- */
let sheet=null;const cache=new Map();
const shim=`<script>window.__studioRev=1;(function(){function mk(){var m={},s={getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null}};Object.defineProperty(s,'length',{get:function(){return Object.keys(m).length}});return s}var l=mk();${Object.keys(REG).map(k=>`l.setItem('${k}Tour','done');`).join('')}try{Object.defineProperty(window,'localStorage',{value:l,configurable:true})}catch(e){}try{Object.defineProperty(window,'sessionStorage',{value:mk(),configurable:true})}catch(e){}})()<\/script>`;
async function source(r){if(cache.has(r[0]))return cache.get(r[0]);
 const res=await fetch(`https://raw.githubusercontent.com/${REPO}/${r[0]}/${r[1]}index.html`);if(!res.ok)throw 0;
 let h=await res.text();const head=`<base href="${SITE}${r[1].replace(/^studies\//,'')}" target="_top">`+shim;
 h=/<head[^>]*>/i.test(h)?h.replace(/<head[^>]*>/i,m=>m+head):head+h;cache.set(r[0],h);return h}
function revisions(){
 closeNotes();closePlan();if(sheet){sheet.remove();sheet=null}
 const stops=R.rev.concat([null]),n=stops.length,L=i=>i===n-1?'Now':String.fromCharCode(65+i);
 sheet=el('div','stu-rev',`<header><div><h2>Revisions · ${esc(R.t)}</h2><p>Every version on GitHub, rebuilt from the repository's history. Each one is live: orbit it, open its menus, try its options.</p></div><button class="stu-b" type="button" data-stx="close">Close</button></header>
<div class="stu-stage"><iframe title="Past revision" sandbox="allow-scripts allow-popups allow-downloads allow-top-navigation-by-user-activation"></iframe><div class="stu-msg"></div></div>
<footer><div class="stu-row"><button class="stu-b" type="button" data-stx="prev" aria-label="Earlier revision">‹</button><input type="range" min="0" max="${n-1}" step="1" aria-label="Revision"><button class="stu-b" type="button" data-stx="next" aria-label="Later revision">›</button></div>
<div class="stu-ticks">${stops.map((_,i)=>`<span>${L(i)}</span>`).join('')}</div><p class="stu-note"></p></footer>`);
 sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','Revisions of '+R.t);
 const fr=sheet.querySelector('iframe'),msg=sheet.querySelector('.stu-msg'),rg=sheet.querySelector('input'),note=sheet.querySelector('.stu-note'),ticks=sheet.querySelectorAll('.stu-ticks span');
 let want=-1,t=0;
 async function show(i){i=Math.max(0,Math.min(n-1,i));rg.value=i;ticks.forEach((s,j)=>s.classList.toggle('on',j===i));
  const r=stops[i];note.innerHTML=r?`<b>Rev ${L(i)}</b><span>${esc(r[3])} <i>${esc(r[2])}</i></span>`:`<b>Now</b><span>${esc(R.now)} <i>The study as it stands.</i></span>`;
  if(want===i)return;want=i;clearTimeout(t);
  if(!r){fr.removeAttribute('srcdoc');fr.style.visibility='hidden';msg.style.display='';msg.innerHTML=`<div><b>As it stands</b>${n>1?'Close this to go back to the live study.':'This is the first drawing of '+esc(R.t)+'. Later revisions will appear here.'}</div>`;return}
  fr.style.visibility='hidden';msg.style.display='';msg.innerHTML='<div>Loading Rev '+L(i)+'…</div>';
  t=setTimeout(async()=>{try{const h=await source(r);if(want!==i)return;fr.onload=()=>{if(want===i){fr.style.visibility='';msg.style.display='none'}};fr.srcdoc=h}
   catch(e){if(want===i){want=-1;msg.innerHTML='<div>Rev '+L(i)+' could not be loaded just now. Check the connection and try again.</div>'}}},280)}
 rg.oninput=()=>show(+rg.value);
 sheet.addEventListener('click',e=>{const x=e.target.closest('[data-stx]');if(!x)return;if(x.dataset.stx==='close')close();else show(+rg.value+(x.dataset.stx==='next'?1:-1))});
 const close=()=>{sheet.remove();sheet=null;document.removeEventListener('keydown',esc1,true)};
 const esc1=e=>{if(sheet&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}};
 document.addEventListener('keydown',esc1,true);
 sheet.addEventListener('keydown',e=>{if(e.target!==rg&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();show(+rg.value+(e.key==='ArrowRight'?1:-1))}e.stopPropagation()});
 ['keyup','keypress','wheel','pointerdown','click'].forEach(ev=>sheet.addEventListener(ev,e=>e.stopPropagation()));
 document.body.appendChild(sheet);show(0);sheet.querySelector('[data-stx=close]').focus()}

/* ---------- Why it's built this way: short design notes for each study ----------
   [lead, [label, note]…]. Keep each note to a sentence or two that reads on a phone, and draw it from what the study itself shows. */
const WHY={
 zuhause:['A residence in tropical brutalism, with mid-century and Japanese influences, entered by one wide stone stair lit at every step.',[
  ['Arrival','The house stands on a raised plinth, so the way in is the stair itself: you climb out of the street and into the light.'],
  ['Structure','Board-formed concrete carries the plinth, walls, cistern and roof slabs. Smooth white pillars and arches in the colonnade, after Niemeyer, keep the mass from feeling heavy.'],
  ['Climate','Deep roofs, a timber louvre screen and a breeze-block wall shade the rooms and let the wind through, the old tropical way of keeping cool without closing up.'],
  ['Storms','The glass is impact-rated and laminated, and steel roller shutters drop over every door and window when a typhoon comes.'],
  ['Water','Rain runs down chains (kusari-doi) into a cistern below ground, where a glass chamber hangs and a light shaft lets the sunrise reach it.'],
  ['Core','Twin glass elevators rise in one core through every floor, so the house reads from inside as one tall space and glows at night.']]],
 fernweh:['An explorer yacht built to go far on little fuel, and to dock at das Zuhause’s jetty.',[
  ['Sail assist','Rigid wing sails turn to the wind and push the yacht along, so the engines work less. In a typhoon they furl to bare masts.'],
  ['Hull','A dark gloss hull with a raked bow. An ice-class bow and belt can be added for polar trips.'],
  ['Power','Solar panels lie flush on the top roofs, where they take nothing from the decks or the view.'],
  ['The sea, close','A beach-club garage in the transom and a swim platform bring guests down to the water, and a limousine tender carries them ashore.'],
  ['Kin to the house','A glass elevator core runs through every deck, the same idea as das Zuhause’s core, so the two read as one family.'],
  ['Materials','Teak on the decks and walnut inside: warm, plain woods against the dark hull and the grey of the sea.']]],
 bergruhe:['A modern Alpine cabin set into the slope above the valley, built for deep winter.',[
  ['Base','A concrete base is dug into the slope and carries the timber house above it, so the hill takes the weight and the cold.'],
  ['Cladding','Charred larch: burning the surface helps the timber shed rain and rot, and it turns a quiet black against the snow.'],
  ['Roof','A diagonal roof rises toward the valley to open the view, with deep eaves over the deck. A horizontal or gable roof can be tried for comparison.'],
  ['The view','A glass room cantilevers out over the valley on struts, so you sit in the air above it.'],
  ['Warmth','A hearth column runs up through every floor in place of das Zuhause’s glass core. A wood-fired sauna, a cold plunge and a hot tub make the warm-and-cold round.'],
  ['Snow','Avalanche fences on the slope above, a bridge over a snow moat at the door, and a cistern that fills with snowmelt under a glass floor.']]],
 heimweg:['An electric off-roader drawn as a minimal monolith: the car that travels between the places.',[
  ['Form','One calm block with a dark glass canopy that narrows a little toward the roof, and a hairline of warm light. Nothing is added for show.'],
  ['Stance','It stands 2.75 m tall and 2.52 m wide on 1.2 m tyres under flared arches, for clearance over rough ground and a steep approach angle.'],
  ['Kit that works','The snorkel, winch, spare wheel and high-lift jack are drawn as real working gear, placed where you would reach for them.'],
  ['Camp mode','An awning, a pop-up sleeping loft and a pull-out kitchen turn it into a shelter anywhere. It kneels when the doors open to let you in.'],
  ['Light','A warm, full-width signature with a “welcome home” sweep in front, and rear lights drawn as the driver behind sees them.'],
  ['At every place','It parks at Bergruhe, charges in Denkraum’s garage and Geborgenheit’s bay, parks itself at Sternweh and drives into its garage at Endlich.']]],
 denkraum:['A quiet studio for design and real estate work, high in a Manila tower, built around a vault.',[
  ['The vault','Deeds, drawings and data stay in one fire-rated room behind a round steel door, set in a wall of locking narra drawers.'],
  ['Data stays home','The server rack, a local AI and a NAS sit inside the vault, so client data never leaves the room.'],
  ['One room, five zones','A model bench on the north glass, a meeting table with a screen, a lounge, a reading nook and a nap corner share one room.'],
  ['Quiet','The studio is built as a box inside a box against noise, and you reach it by a hidden door from a private lift lobby.'],
  ['Heat and storms','Deep concrete fins and a sun ledge shade the glass from the Manila sun, and steel shutters close it for typhoons.'],
  ['Materials','Board-formed concrete and narra wood, with one jade light from the vault’s status lamps.']]],
 geborgenheit:['A retreat set into the wall of a river gorge in the Bukidnon highlands, Mindanao, able to shelter a family for about a year.',[
  ['Held by rock','The rooms are carved into the north wall of the gorge, so the rock itself is the shelter and only a long window and a carved door face the river.'],
  ['Floods','The floors sit 10 m above the river, 2 m clear of an 8 m surge like Sendong in 2011. The dock, river stop and turbine are treated as things the river may take.'],
  ['Light underground','An underground garden lies under a light well cut up through the rock, and the rooms open into one another under 3.8 m ceilings, so it feels open, not closed in.'],
  ['Enough for a year','Stored food, garden greens, river water and river power. Rain runs through open channels to a cistern, the garden and back to the river.'],
  ['Panic mode','Shutters close in order, lowest first, and every one has a hand crank inside. Fire or bad air overrides them.'],
  ['Materials','Stone, narra and woven walls of T’nalak, Inaul or Dagmay bring the region’s own crafts inside. Only uplights and lamps, never ceiling lights.']]],
 sternweh:['A home under the stars in the Atacama, sunk into the desert so only one shallow lens of glass shows.',[
  ['Out of sight','Only the glass rises above the ground, so the house leaves the horizon and the dark sky whole.'],
  ['Arrival','You come only at night, on foot, along low shielded amber lights, so your eyes are ready for the stars before you step under the glass.'],
  ['The lens','A steel grid with fine glass fins, laminated and walkable. Clear panes over the star room and the bed’s pillow leave the sky there unframed.'],
  ['Heat','By day a woven alpaca textile draws under the glass to hold the sun’s heat up against it, where vents in the rim let it out.'],
  ['Light','The stars light most rooms. Lamps belong to the panelled hallways and the kitchen only, with tiny amber markers on the steps.'],
  ['Water and power','Fog catchers take water from the camanchaca, an underground cistern stores it, and a solar field sits about 400 m out behind a low rise.']]],
 durchfahrt:['A non-stop electric train across the Philippines, built to keep the islands joined when a typhoon stops flights and ferries.',[
  ['Never stopping','Cars slip off at speed and pods latch on while it moves, so the express keeps its pace and each town still gets its train.'],
  ['Crossings','Bridges for short straits and undersea tunnels for the wide ones, measured over the water on real coastlines.'],
  ['The lifeline','In a typhoon the stripes turn orange, economy turns into bunks, the medical car becomes a field hospital, and the train waits out the eye in Maasin’s storm-shelter station.'],
  ['Guarding the line','A fence, cameras and radar every 250 m and a sensing fibre in the slab, with a sweep pod sent out after storms.'],
  ['Colour','Orange is kept for rescue mode and nothing else, so on the map and on the train it always means the same thing.']]],
 endlich:['The estate where every journey ends, by Lake Neusiedl in Austria, built to be inherited.',[
  ['The ring','A ring of board-formed concrete is sunk into the plain, with the dug earth banked behind it against the north-west wind.'],
  ['The lake','It sits on vineyard land outside the national park, so the reed belt and the lake stay untouched.'],
  ['Concrete outside, classical inside','das Zuhause stands in the court in pale Leitha limestone. Its rooms grow, but doors, steps and furniture stay their real size.'],
  ['Ground water','The water table is shallow and salty, so the whole is one watertight concrete box inside secant-pile walls, held down by thick slabs and tension piles.'],
  ['Power','An east-facing solar field, batteries for the evening, and six tall turbines on the north and south flanks, clear of the field.'],
  ['Generations','Each generation gets a suite in the house, a column of drawers in the archive hall and a row of vines with its own first vintage.']]]
};
let notes=null;
function closeNotes(){if(notes){notes.remove();notes=null}}
function why(){
 const W=WHY[STUDY];if(!W)return;if(notes){closeNotes();return}
 notes=el('aside','stu-why',`<header><div><h2>Why it's built this way</h2><p>Design notes · ${esc(R.t)}</p></div><button class="stu-b" type="button" data-why="close">Close</button></header>
<div class="stu-why-body"><p class="stu-why-lead">${esc(W[0])}</p><dl>${W[1].map(n=>`<div><dt>${esc(n[0])}</dt><dd>${esc(n[1])}</dd></div>`).join('')}</dl>
<p class="stu-why-more"><button class="stu-b" type="button" data-why="rev">See how it got here</button></p></div>`);
 notes.setAttribute('role','dialog');notes.setAttribute('aria-label','Why '+R.t+' is built this way');
 notes.addEventListener('click',e=>{const x=e.target.closest('[data-why]');if(!x)return;closeNotes();if(x.dataset.why==='rev')revisions()});
 ['keydown','keyup','keypress','wheel','pointerdown','pointerup','mousedown','touchstart','click','dblclick'].forEach(ev=>notes.addEventListener(ev,e=>e.stopPropagation(),{passive:ev!=='keydown'}));
 document.body.appendChild(notes);notes.querySelector('[data-why=close]').focus({preventScroll:true})}
addEventListener('keydown',e=>{if(e.isTrusted&&e.key==='Escape'&&notes&&!sheet){e.preventDefault();e.stopImmediatePropagation();closeNotes()}},true);

/* ---------- Full screen: a tab on the right edge of the view ---------- */
const D=document,H=D.documentElement;
const fsEl=()=>D.fullscreenElement||D.webkitFullscreenElement||null;
const canFs=()=>!!((D.fullscreenEnabled||D.webkitFullscreenEnabled)&&(H.requestFullscreen||H.webkitRequestFullscreen));
const ICON_IN='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1.75 5.5V1.75H5.5M10.5 1.75h3.75V5.5M14.25 10.5v3.75H10.5M5.5 14.25H1.75V10.5"/></svg>';
const ICON_OUT='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5.5 1.75V5.5H1.75M14.25 5.5H10.5V1.75M10.5 14.25V10.5h3.75M1.75 10.5H5.5v3.75"/></svg>';
let full=false,fsBtn=null;
function paint(){if(!fsBtn)return;const l=full?'Exit full screen':'Full screen';fsBtn.innerHTML=full?ICON_OUT:ICON_IN;fsBtn.setAttribute('aria-label',l);fsBtn.title=l+(full?' (Esc)':'');fsBtn.setAttribute('aria-pressed',full?'true':'false')}
function setFull(on){if(full===on)return;full=on;H.classList.toggle('stu-full',on);paint();
 requestAnimationFrame(()=>dispatchEvent(new Event('resize')))} // pages that size on window resize redraw at once
async function enter(){
 if(canFs())try{await(H.requestFullscreen?H.requestFullscreen({navigationUI:'hide'}):H.webkitRequestFullscreen());setFull(true);return}catch(e){}
 setFull(true); // no true full screen here: fill the browser window
 if(!canFs())toast('This browser keeps its own bars, so the view fills the window instead. Tap the tab on the right to come back.',5200)}
function leave(){setFull(false);if(fsEl())try{(D.exitFullscreen||D.webkitExitFullscreen).call(D)}catch(e){}}
function onFsChange(){if(fsEl())setFull(true);else if(full)setFull(false)}
D.addEventListener('fullscreenchange',onFsChange);D.addEventListener('webkitfullscreenchange',onFsChange);
addEventListener('keydown',e=>{if(e.key==='Escape'&&full&&!sheet&&!notes)leave()},true); // browsers usually take Escape themselves in true full screen; this covers the rest
function addFs(){const st=D.getElementById('stage');if(!st||(fsBtn&&st.contains(fsBtn)))return;
 if(!fsBtn){fsBtn=el('button','stu-fs');fsBtn.type='button';fsBtn.dataset.stu='fs';
  fsBtn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();full?leave():enter()});
  ['pointerdown','pointerup','mousedown','touchstart','wheel','dblclick'].forEach(ev=>fsBtn.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  paint()}
 st.appendChild(fsBtn)}
whenReady(addFs);

/* ---------- Floor plan: the 3D view seen from straight above, cut through one level ----------
   A page offers it by setting window.STUDIO_3D = {R, scene, plan()} once its scene exists:
     plan() -> {levels:[[name, floor y, cut height above the floor (default 1.2), [x,z] inside the outer walls to measure the whole level, [x0,x1,z0,z1] to frame this level]…], level: index to open on,
               box:[x0,x1,z0,z1] (what the plan frames), rooms:[[name, x, z, level, size?]…], up: 'z-'|'z+'|'x-'|'x+' (plan's top), reach? (farthest wall a room looks for, default 16 m), note?}
   Rooms come from the study's own code. A room's size is measured on the model itself: wall to wall at the cut height,
   counting only things that rise from the floor to above the cut (walls, glass, tall joinery), never furniture.
   size: false leaves a room unmeasured (an open zone in a larger room); [w,d] gives sizes the study already states.
   While the plan is open the page's own drawing pauses (R.render is held), so it costs nothing to keep the 3D scene behind it. */
let plan=null;
const P_PAPER='#f7f3ec',P_INK='#221d18',P_MUTE='#6d6457';
function planOK(){const h=window.STUDIO_3D;return !!(h&&h.R&&h.scene&&typeof h.plan==='function'&&window.THREE)}
/* Two passes: the tops of things in light tones by height (front faces), then the solids the cut opens up in ink
   (their back faces, pulled a little toward the eye so a wall's underside wins over the floor slab it stands on). */
function planMat(back){const T=THREE,m=new T.MeshBasicMaterial({side:back?T.BackSide:T.FrontSide,fog:false,toneMapped:false});
 if(back){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-12}
 m.userData.u={uF:{value:0},uC:{value:1.2}};
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,m.userData.u);
  sh.vertexShader='varying float vWY;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vec4 stuW=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\n stuW=instanceMatrix*stuW;\n#endif\n vWY=(modelMatrix*stuW).y;');
  sh.fragmentShader='varying float vWY;uniform float uF;uniform float uC;\n'+sh.fragmentShader.replace('#include <dithering_fragment>',back?
   `#include <dithering_fragment>
   gl_FragColor=vec4(.133,.114,.094,1.);`:
   `#include <dithering_fragment>
   vec3 paper=vec3(.969,.953,.925),hi=vec3(.70,.67,.62),lo=vec3(.80,.82,.83);
   float up=clamp((vWY-uF)/max(.3,uC-uF),0.,1.),dn=clamp((uF-.05-vWY)/4.,0.,1.);
   vec3 c=vWY<uF-.05?mix(vec3(.90,.90,.89),lo,dn):mix(paper,hi,pow(up,.8));
   gl_FragColor=vec4(c,1.);`)};
 m.customProgramCacheKey=()=>'stuPlan'+(back?'B':'F');return m}
/* what never belongs in a plan: sky domes, stars, glows, haze, lines and sprites */
function hideForPlan(scene){const off=[],T=THREE;
 scene.traverse(o=>{if(!o.visible)return;let h=o.isPoints||o.isLine||o.isSprite;
  if(!h&&o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material],m=ms[0]||{};
   if(m.side===T.BackSide||m.blending===T.AdditiveBlending||(m.transparent&&m.opacity<.05))h=true;
   else if(m.transparent&&(m.depthWrite===false||m.opacity<.6))h=!pane(o)}
  if(h){o.visible=false;off.push(o)}
  /* three r128 reuses one program for every instanced mesh under an override material, colour or not,
     so lend the uncoloured ones a plain white colour while the plan draws */
  else if(o.isInstancedMesh&&!o.instanceColor){let c=lent.get(o);if(!c||c.count<o.count){c=new T.InstancedBufferAttribute(new Float32Array(o.count*3).fill(1),3);lent.set(o,c)}o.instanceColor=c;off.push({lent:o})}});
 return off}
const lent=new WeakMap(),pbb=new WeakMap();
/* see-through things stay in the plan only as panes of glass (thin and upright); haze, beams and water films go */
function pane(o){if(o.isInstancedMesh||!o.geometry)return false;let r=pbb.get(o.geometry);
 if(r===undefined){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();r=o.geometry.boundingBox;pbb.set(o.geometry,r)}
 const b=r.clone().applyMatrix4(o.matrixWorld),x=b.max.x-b.min.x,y=b.max.y-b.min.y,z=b.max.z-b.min.z;
 return y>.4&&Math.min(x,z)<.2}
const unhide=off=>off.forEach(o=>{if(o.lent)o.lent.instanceColor=null;else o.visible=true});
/* Walls for measuring: meshes that stand on the floor and rise past the cut. */
function wallsFor(scene,y0,y1){const T=THREE,out=[],bb=new T.Box3();
 scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.visible||!o.geometry)return;let v=true;for(let p=o.parent;p;p=p.parent)if(!p.visible){v=false;break}if(!v)return;
  const m=Array.isArray(o.material)?o.material[0]:o.material;if(!m||m.side===T.BackSide||m.blending===T.AdditiveBlending||(m.transparent&&(m.depthWrite===false||m.opacity<.6)&&!pane(o)))return;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
  if(bb.min.y<=y0+.45&&bb.max.y>=y1+.15&&bb.max.y-bb.min.y<60)out.push(o)});
 return out}
/* glass and thin sheets vanish from a plan drawn from above (glass is left out of the render, a sheet is seen edge-on),
   so the plan slices them at the cut and draws the cut as lines; measuring treats those lines as walls */
function sheetsFor(scene,c){const T=THREE,out=[],bb=new T.Box3(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
 scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.visible||!o.geometry)return;for(let p=o.parent;p;p=p.parent)if(!p.visible)return;
  const g=o.geometry,pa=g.attributes&&g.attributes.position;if(!pa)return;
  const m=Array.isArray(o.material)?o.material[0]:o.material;if(!m||m.blending===T.AdditiveBlending||m.side===T.BackSide)return;
  const glass=m.transparent&&m.opacity>=.05&&m.depthWrite!==false;if(!glass&&pa.count>64)return;
  if(!g.boundingBox)g.computeBoundingBox();bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
  if(!(bb.min.y<c-.02&&bb.max.y>c+.02&&bb.max.y-bb.min.y<60))return;
  if(!glass){const sx=bb.max.x-bb.min.x,sz=bb.max.z-bb.min.z;if(Math.min(sx,sz)>.12&&!(pa.count<=6))return}
  const ix=g.index,n=ix?ix.count:pa.count;if(n>60000)return;const mw=o.matrixWorld,get=(k,v)=>v.fromBufferAttribute(pa,ix?ix.getX(k):k).applyMatrix4(mw);
  for(let k=0;k+2<n;k+=3){get(k,A);get(k+1,B);get(k+2,C);const q=[];
   for(const [u,v] of [[A,B],[B,C],[C,A]]){const du=u.y-c,dv=v.y-c;if((du<0)!==(dv<0)){const t=du/(du-dv);q.push([u.x+(v.x-u.x)*t,u.z+(v.z-u.z)*t])}}
   if(q.length===2&&Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])>.02)out.push({a:q[0],b:q[1],glass})}});
 return out}
function hitSheet(sh,x,z,a,b,far){let best=null;
 for(const s of sh){const ex=s.b[0]-s.a[0],ez=s.b[1]-s.a[1],den=a*ez-b*ex;if(Math.abs(den)<1e-9)continue;
  const t=((s.a[0]-x)*ez-(s.a[1]-z)*ex)/den,u=((s.a[0]-x)*b-(s.a[1]-z)*a)/den;
  if(t>.03&&t<=far&&u>=0&&u<=1&&(best==null||t<best))best=t}
 return best}
function measure(walls,x,y,z,far,sh){const T=THREE,rc=new T.Raycaster(),d=[[1,0],[-1,0],[0,1],[0,-1]],r=[];rc.far=far||16;
 for(const [a,b] of d){rc.set(new T.Vector3(x,y,z),new T.Vector3(a,0,b));
  const h=rc.intersectObjects(walls,false).find(i=>i.distance>.03),k=sh?hitSheet(sh,x,z,a,b,rc.far):null;r.push(h&&k!=null?Math.min(h.distance,k):h?h.distance:k)}
 return r} // [+x,-x,+z,-z]
const nice=v=>{const p=Math.pow(10,Math.floor(Math.log10(v))),f=v/p;return (f<1.5?1:f<3.5?2:f<7.5?5:10)*p};
const fmtM=v=>(v<10?v.toFixed(1):Math.round(v)).toString().replace(/\.0$/,'');

function openPlan(){
 if(plan)return closePlan();
 if(!planOK()){toast('The floor plan appears once the 3D view has loaded.');return}
 closeNotes();
 const H3=window.STUDIO_3D,T=THREE,R3=H3.R,scene=H3.scene,st=D.getElementById('stage')||R3.domElement.parentNode;
 let cfg;try{cfg=H3.plan()}catch(e){cfg=null}
 if(!cfg||!cfg.levels||!cfg.levels.length){toast('This study has no floor plan yet.');return}
 const levels=cfg.levels,rooms=(cfg.rooms||[]).filter(r=>r&&isFinite(r[1])&&isFinite(r[2]));
 const box=cfg.box||(rooms.length?rooms.reduce((b,r)=>[Math.min(b[0],r[1]-5),Math.max(b[1],r[1]+5),Math.min(b[2],r[2]-5),Math.max(b[3],r[2]+5)],[1e9,-1e9,1e9,-1e9]):[-20,20,-20,20]),upd=cfg.up||'z-';
 /* plan axes: screen right = (ax,az) in the world, screen up = (bx,bz) */
 const AX={'z-':[[1,0],[0,-1]],'z+':[[-1,0],[0,1]],'x-':[[0,1],[-1,0]],'x+':[[0,-1],[1,0]]}[upd]||[[1,0],[0,-1]];
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,4000);cam.up.set(AX[1][0],0,AX[1][1]);
 const mat=planMat(false),matB=planMat(true),orig=R3.render;let hold=true,lv=Math.max(0,Math.min(levels.length-1,cfg.level|0)),cx=(box[0]+box[1])/2,cz=(box[2]+box[3])/2,span=0,raf=0;
 R3.render=function(){if(hold)return;return orig.apply(this,arguments)};
 const w0=el('div','stu-plan');w0.innerHTML=`<svg class="stu-plan-svg" aria-hidden="true"></svg><div class="stu-plan-labs"></div>
<div class="stu-plan-top"><div class="stu-plan-tt"><b>Floor plan</b><span></span></div><div class="stu-plan-lv" role="group" aria-label="Level"></div></div>
<button class="stu-b stu-plan-x" type="button">Back to 3D</button>
<div class="stu-plan-foot"><div class="stu-plan-scale"><i></i><span></span></div><p></p></div>`;
 w0.setAttribute('role','region');w0.setAttribute('aria-label','Floor plan of '+R.t);
 const svg=w0.querySelector('svg'),labsEl=w0.querySelector('.stu-plan-labs'),lvEl=w0.querySelector('.stu-plan-lv'),sub=w0.querySelector('.stu-plan-tt span'),scl=w0.querySelector('.stu-plan-scale'),foot=w0.querySelector('.stu-plan-foot p');
 levels.forEach((l,i)=>{const b=el('button','stu-b');b.type='button';b.textContent=l[0];b.onclick=()=>setLevel(i);lvEl.appendChild(b)});
 if(levels.length<2)lvEl.style.display='none';
 foot.textContent=cfg.note||'Cut 1.2 m above each floor. Sizes are measured inside, wall to wall.';
 st.appendChild(w0);H.classList.add('stu-plan-on');
 let measured=[],curBox=box,sheets=[];
 function setLevel(i){if(levels[i][4]||levels[lv][4]){const b=levels[i][4]||box;cx=(b[0]+b[1])/2;cz=(b[2]+b[3])/2;span=0;curBox=b}lv=i;[...lvEl.children].forEach((b,j)=>{b.classList.toggle('pri',j===i);b.setAttribute('aria-pressed',j===i?'true':'false')});
  const L=levels[i],f=L[1],c=f+(L[2]||1.2),walls=wallsFor(scene,f,c),hy=f+Math.min(1.1,(c-f)*.9);sheets=sheetsFor(scene,hy);sub.textContent=L[0];
  if(L[3]){const m=measure(walls,L[3][0],hy,L[3][1],cfg.reach*2||40,sheets);if(m.every(v=>v!=null)){const a=m[0]+m[1],b=m[2]+m[3];sub.textContent+=` · ${fmtM(a)} × ${fmtM(b)} m inside · ${Math.round(a*b)} m²`}}
  measured=rooms.filter(r=>(r[3]|0)===i).map(r=>{let s=null,rect=null;
   if(Array.isArray(r[4]))s=r[4];else if(r[4]!==false){const m=measure(walls,r[1],hy,r[2],cfg.reach,sheets);
    if(m.every(v=>v!=null)){rect=[r[1]-m[1],r[1]+m[0],r[2]-m[3],r[2]+m[2]];s=[m[0]+m[1],m[2]+m[3]]}}
   return {n:r[0],x:r[1],z:r[2],s,rect}});
  labsEl.innerHTML=measured.map(m=>`<div class="stu-plan-room"><b>${esc(m.n)}</b>${m.s?`<span>${fmtM(m.s[0])} × ${fmtM(m.s[1])} m · ${Math.round(m.s[0]*m.s[1])} m²</span>`:''}</div>`).join('');
  draw()}
 function frame(){const w=st.clientWidth||1,h=st.clientHeight||1,a=w/h;
  if(!span){const B=curBox,bw=Math.abs(AX[0][0]?B[1]-B[0]:B[3]-B[2]),bh=Math.abs(AX[1][0]?B[1]-B[0]:B[3]-B[2]);span=Math.max(bh,bw/a)*1.08}
  const hh=span/2,hw=hh*a;cam.left=-hw;cam.right=hw;cam.top=hh;cam.bottom=-hh;cam.position.set(cx,400,cz);cam.lookAt(cx,0,cz);cam.updateProjectionMatrix();cam.updateMatrixWorld();return [w,h]}
 const toScr=(x,z,w,h)=>{const dx=x-cx,dz=z-cz,u=dx*AX[0][0]+dz*AX[0][1],v=dx*AX[1][0]+dz*AX[1][1];return [w/2+u/(cam.right-cam.left)*w,h/2-v/(cam.top-cam.bottom)*h]};
 function draw(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!plan)return;const [w,h]=frame(),L=levels[lv],f=L[1],c=f+(L[2]||1.2);
  for(const q of [mat,matB]){q.userData.u.uF.value=f;q.userData.u.uC.value=c}
  const planes=[new T.Plane(new T.Vector3(0,-1,0),c)];
  const sv={cp:R3.clippingPlanes,bg:scene.background,fog:scene.fog,ov:scene.overrideMaterial,au:R3.shadowMap.autoUpdate,ac:R3.autoClear,tm:R3.toneMapping,rt:R3.getRenderTarget(),sc:R3.getScissorTest(),cc:R3.getClearColor(new T.Color()),ca:R3.getClearAlpha()};
  const off=hideForPlan(scene);
  try{R3.clippingPlanes=planes;scene.background=null;scene.fog=null;scene.overrideMaterial=mat;R3.shadowMap.autoUpdate=false;R3.autoClear=true;R3.toneMapping=T.NoToneMapping;
   R3.setRenderTarget(null);R3.setScissorTest(false);const sz=R3.getSize(new T.Vector2());R3.setViewport(0,0,sz.x,sz.y);R3.setClearColor(P_PAPER,1);
   hold=false;R3.render(scene,cam);R3.autoClear=false;scene.overrideMaterial=matB;R3.render(scene,cam)}
  catch(e){console.warn('floor plan',e)}
  finally{hold=true;unhide(off);R3.clippingPlanes=sv.cp;scene.background=sv.bg;scene.fog=sv.fog;scene.overrideMaterial=sv.ov;R3.shadowMap.autoUpdate=sv.au;R3.autoClear=sv.ac;R3.toneMapping=sv.tm;R3.setRenderTarget(sv.rt);R3.setScissorTest(sv.sc);R3.setClearColor(sv.cc,sv.ca)}
  /* labels, room outlines and the scale bar */
  const ppm=w/(cam.right-cam.left);
  const put=[];[...labsEl.children].forEach((d,i)=>{const m=measured[i],p=toScr(m.x,m.z,w,h);d.classList.toggle('sm',ppm<14);
   /* nudge a label down past any label it would cover */
   const lw=d.offsetWidth,lh=d.offsetHeight;let y=p[1];for(let k=0;k<6;k++){const hit=put.find(q=>Math.abs(q[0]-p[0])<(q[2]+lw)/2&&Math.abs(q[1]-y)<(q[3]+lh)/2);if(!hit)break;y=hit[1]+(hit[3]+lh)/2+1}
   put.push([p[0],y,lw,lh]);d.style.transform=`translate(${p[0].toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`});
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
  svg.innerHTML=sheets.map(q=>{const p=toScr(q.a[0],q.a[1],w,h),r=toScr(q.b[0],q.b[1],w,h);return `<line class="${q.glass?'gl':''}" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${r[0].toFixed(1)}" y2="${r[1].toFixed(1)}"/>`}).join('')+measured.filter(m=>m.rect).map(m=>{const r=m.rect,ps=[[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]]].map(q=>toScr(q[0],q[1],w,h));return `<polygon points="${ps.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}"/>`}).join('');
  const m1=nice(110/ppm);scl.querySelector('i').style.width=(m1*ppm).toFixed(1)+'px';scl.querySelector('span').textContent=m1+' m'})}
 /* pan and zoom: drag, wheel, pinch */
 const pts=new Map();let pinch=0;
 const zoom=(k,sx,sy)=>{const w=st.clientWidth,h=st.clientHeight,ns=Math.max(2,Math.min(3000,span*k));
  if(sx!=null){const u=(sx/w-.5)*(span*w/h),v=(.5-sy/h)*span,f=1-ns/span;cx+=(u*AX[0][0]+v*AX[1][0])*f;cz+=(u*AX[0][1]+v*AX[1][1])*f}span=ns;draw()};
 w0.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;w0.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const [a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}});
 w0.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;
  if(pts.size===2){pts.set(e.pointerId,[e.clientX,e.clientY]);const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&d){const r=st.getBoundingClientRect();zoom(pinch/d,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top)}pinch=d;return}
  const h=st.clientHeight,k=span/h,du=-(e.clientX-p[0])*k,dv=(e.clientY-p[1])*k;cx+=du*AX[0][0]+dv*AX[1][0];cz+=du*AX[0][1]+dv*AX[1][1];pts.set(e.pointerId,[e.clientX,e.clientY]);draw()});
 const up=e=>{pts.delete(e.pointerId);pinch=0};w0.addEventListener('pointerup',up);w0.addEventListener('pointercancel',up);
 w0.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();const r=st.getBoundingClientRect();zoom(Math.exp(e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)},{passive:false});
 ['keydown','keyup','keypress','click','dblclick','mousedown','touchstart','touchmove'].forEach(ev=>w0.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
 w0.querySelector('.stu-plan-x').onclick=closePlan;
 const ro=window.ResizeObserver?new ResizeObserver(()=>draw()):null;if(ro)ro.observe(st);
 const onR=()=>setTimeout(draw,60);addEventListener('resize',onR);
 plan={close(){cancelAnimationFrame(raf);if(ro)ro.disconnect();removeEventListener('resize',onR);R3.render=orig;w0.remove();H.classList.remove('stu-plan-on');mat.dispose();matB.dispose();
  dispatchEvent(new Event('resize'))}};
 setLevel(lv);w0.querySelector('.stu-plan-x').focus({preventScroll:true})}
function closePlan(){if(plan){const p=plan;plan=null;p.close()}}
addEventListener('keydown',e=>{if(e.isTrusted&&e.key==='Escape'&&plan&&!sheet&&!notes){e.preventDefault();e.stopImmediatePropagation();closePlan()}},true);

/* ---------- chips in the Show menu, after "Save image" (menus are rebuilt often, so keep watching) ---------- */
function closeMenus(){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))}
function addChips(){for(const b of document.querySelectorAll('button')){
 if(b.textContent.trim()!=='Save image'||b.dataset.stu||b.closest('.stu-rev'))continue;
 const nx=b.nextElementSibling;if(nx&&nx.dataset.stu)continue;
 const mk=(label,fn)=>{const c=document.createElement('button');c.type='button';c.className=b.className.replace(/\bon\b/,'').trim();c.dataset.stu='1';c.textContent=label;
  c.addEventListener('click',e=>{e.preventDefault();closeMenus();fn()});return c};
 b.after(...[R.plan!==false&&mk('Floor plan',openPlan),mk('Share this setup',share),mk('Revisions',revisions),mk('Design notes',why)].filter(Boolean))}}
let q=0;whenReady(()=>{addChips();new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;addChips();addFs()})}).observe(document.body,{childList:true,subtree:true})});
window.STUDIO={share,revisions,why,plan:openPlan,fullscreen:on=>on===undefined?(full?leave():enter()):on?enter():leave()};
})();
