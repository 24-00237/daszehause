#!/usr/bin/env python3
"""Build the Villa Aurelia test page (night lighting + spoken guide) from the live game.

  python3 games/villa-aurelia/patch/build.py --live   # adds night + spoken guide to games/villa-aurelia/index.html
  python3 games/villa-aurelia/patch/build.py          # or writes an unlinked trial at games/villa-aurelia/test/index.html

The live game file is Andre's own build. Night lighting can only live inside the game's lighting code and
shaders, so it is a short list of marked text replacements below; each must match exactly once, or the script
stops and changes nothing. When Andre sends a new build, run this again (with --live) and check every replacement
still applies. The spoken guide is a separate block (guide.html), appended at the end like the touch controls.
"""
import pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
GAME = HERE.parent / "index.html"

NIGHT = [
    # 1. Settings: a fourth Lighting button.
    ('<button data-set="sun" data-val="2">Dusk</button></div>',
     '<button data-set="sun" data-val="2">Dusk</button><button data-set="sun" data-val="3">Night</button></div>'),

    # 2. Saved settings stay readable by a build without night: night is saved as dusk plus a night flag.
    ('Object.assign(gt,i.settings),',
     'Object.assign(gt,i.settings),gt.night&&gt.sun===2&&(gt.sun=3),delete gt.night,'),
    ('JSON.stringify({settings:gt,',
     'JSON.stringify({settings:{...gt,sun:Math.min(gt.sun,2),night:gt.sun>2},'),

    # 3. The moon: a fourth light direction, high enough to shine through the oculus onto the rotunda wall.
    ('[-.865,.133,-.471]][i]', '[-.865,.133,-.471],[.3,.8,-.4]][i]'),

    # 4. Night sky: deep blue, a glow along the horizon under the moon, the moon itself and stars.
    (' return c+vec3(1.,.77,.49)*(pow(g,24.)*.19+pow(g,620.)*.58+smoothstep(.9998,.99998,g))*(1.-eve);\n}',
     ' c+=vec3(1.,.77,.49)*(pow(g,24.)*.19+pow(g,620.)*.58+smoothstep(.9998,.99998,g))*(1.-eve);\n'
     ' if(day>2.5){\n'
     '  float z=clamp(d.y,0.,1.);\n'
     '  vec2 mh=normalize(sun.xz+vec2(1e-5)),dh=normalize(d.xz+vec2(1e-5));\n'
     '  c=mix(vec3(.15,.18,.26),vec3(.028,.04,.085),pow(z,.42));\n'
     '  c+=vec3(.07,.08,.1)*exp(-z*7.)*(.35+.65*max(dot(mh,dh),0.));\n'
     '  c+=vec3(.5,.56,.68)*(pow(g,36.)*.11+pow(g,520.)*.3);\n'
     '  float disc=smoothstep(.99984,.9999,g);\n'
     '  c=mix(c,vec3(1.08,1.06,.98)*(.86+.14*texture2D(veins,(d.xz-sun.xz)*24.+.3).r),disc);\n'
     '  vec3 q=d*170.,cell=floor(q);\n'
     '  float h1=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453);\n'
     '  if(h1>.982&&disc<.01){\n'
     '   vec3 j=fract(vec3(h1*17.3,h1*31.7,h1*53.1))-.5;\n'
     '   vec3 v=q-(cell+.5+j*.55);v-=d*dot(v,d);\n'
     '   float b=pow(fract(h1*913.7),3.)*1.1+.26;\n'
     '   c+=vec3(.92,.95,1.)*b*exp(-dot(v,v)*80.)*(.78+.22*sin(clock*2.7+h1*90.))*smoothstep(.03,.22,d.y)*(1.-pow(g,10.));\n'
     '  }\n'
     ' }\n'
     ' return c;\n}'),

    # 5. Moonlight and a darker, cooler sky light at night. Dusk's lamps stay on.
    ('float type=hue.a, eve=step(1.5,day),mid=step(.5,day)-eve;',
     'float type=hue.a, eve=step(1.5,day),mid=step(.5,day)-eve,ngt=step(2.5,day);'),
    ('bounce=mix(bounce,bounce*vec3(.31,.402,.64),eve);',
     'bounce=mix(bounce,bounce*vec3(.31,.402,.64),eve);\n'
     ' direct=mix(direct,vec3(.14,.19,.31),ngt);\n'
     ' bounce*=mix(vec3(1.),vec3(.38,.46,.68),ngt);'),

    # 6. Lamps a little brighter at night; lantern light under the portico and on the terrace; light from the pool.
    ('bounce+=vec3(1.,.57,.245)*lit*(.37+2.05*eve);',
     'bounce+=vec3(1.,.57,.245)*lit*(.37+2.05*eve+.45*ngt);\n'
     ' if(ngt>.5){\n'
     '  vec3 dl=vec3(q.x-2.95,p.y-3.57,q.y-8.95);\n'
     '  bounce+=vec3(1.,.6,.27)*(1.-interior)*2.4/(1.+dot(dl,dl)*.5)*(.35+.65*max(0.,dot(N,normalize(-dl))));\n'
     '  vec2 pd=max(abs(p.xz-vec2(0.,28.82))-vec2(3.95,9.75),0.);\n'
     '  bounce+=vec3(.05,.3,.32)*exp(-length(pd)*1.15-max(0.,p.y+1.1)*.55)*(.45+.55*max(N.y,0.));\n'
     ' }'),
    ('vec3(.865,.492,.158)*chand*(.66+eve*1.4)',
     'vec3(.865,.492,.158)*chand*(.66+eve*1.4+ngt*.4)'),

    # 7. Lantern bodies glow brighter; the wing windows glow warm when seen from outside.
    ('col+=emit*vec3(1.9,1.,.303)*(1.+eve);',
     'col+=emit*vec3(1.9,1.,.303)*(1.+eve+.7*ngt);\n'
     ' if(ngt>.5&&type>6.5&&type<7.5&&abs(N.y)<.4&&abs(p.x)>10.&&abs(p.z)>7.5){\n'
     '  float inside=boxMask(cameraPosition.xz,vec2(27.6,8.02));\n'
     '  col+=vec3(1.,.56,.21)*(1.-inside)*(.75+.35*smoothstep(1.,5.,p.y))*(.85+.3*fract(sin(floor(p.x/4.25)*7.13+sign(p.z))*91.7));\n'
     ' }'),

    # 8. Night haze instead of dusk haze.
    ('fog=mix(fog,mix(vec3(.641,.721,.767),vec3(.332,.367,.514),eve),smoothstep(60.,134.,dist)*.86);',
     'fog=mix(fog,mix(vec3(.641,.721,.767),vec3(.332,.367,.514),eve),smoothstep(60.,134.,dist)*.86);\n'
     ' fog=mix(fog,mix(vec3(.09,.11,.165),vec3(.15,.18,.26),smoothstep(60.,134.,dist)),ngt);'),

    # 9. Water: a darker sea with a moon path, and the pool lit from below.
    ('c=mix(c,vec3(.842,.82,.733),smoothstep(25.,181.,length(p-cameraPosition))*.77);\n  c*=1.-step(1.5,day)*.54;',
     'c=mix(c,mix(vec3(.842,.82,.733),vec3(.15,.18,.26),step(2.5,day)),smoothstep(25.,181.,length(p-cameraPosition))*.77);\n'
     '  c*=(1.-step(1.5,day)*.54)*(1.-step(2.5,day)*.42);'),
    ('c=mix(base,ref*vec3(.945,.996,.997),f);\n }',
     'c=mix(base,ref*vec3(.945,.996,.997),f);\n'
     ' if(day>2.5){\n'
     '  float shimmer=texture2D(veins,uv*.31+shift*.12+vec2(clock*.011)).g;\n'
     '  c=mix(base*vec3(.85,1.25,1.22)+vec3(.0,.03,.035)*shimmer,ref,f*.5);\n'
     ' }\n'
     ' }'),
    ('c+=pow(max(0.,dot(R,sun)),295.)*vec3(.93,.71,.423);',
     'c+=pow(max(0.,dot(R,sun)),295.)*mix(vec3(.93,.71,.423),vec3(.62,.68,.8),step(2.5,day));'),

    # 10. Fountain spray takes the pool's light at night.
    ('fragmentShader:"varying float alpha;void main(){gl_FragColor=vec4(.76,.864,1.,alpha*',
     'fragmentShader:"uniform float day;varying float alpha;void main(){float nt=step(2.5,day);gl_FragColor=vec4(mix(vec3(.76,.864,1.),vec3(.34,.8,.86),nt),(1.-.3*nt)*alpha*'),
]

TEST = [
    ('<title>Villa Aurelia · An architectural walk</title>',
     '<title>Villa Aurelia · Night and audio guide test</title>\n<meta name="robots" content="noindex">'),
    ('<a id="parrocho" href="../../">', '<a id="parrocho" href="../../../">'),
]


def apply(text, pairs, label):
    for old, new in pairs:
        n = text.count(old)
        if n != 1:
            sys.exit(f"{label}: expected one match, found {n}:\n{old[:120]}")
        text = text.replace(old, new)
    return text


def main():
    live = "--live" in sys.argv
    src = GAME.read_text(encoding="utf-8")
    if 'data-val="3">Night' in src:
        sys.exit("The game already has night lighting.")
    out = apply(src, NIGHT, "night")
    if not live:
        out = apply(out, TEST, "test page")
    guide = (HERE / "guide.html").read_text(encoding="utf-8").strip()
    if out.count("</body>") != 1:
        sys.exit("expected one </body>")
    out = out.replace("</body>", guide + "\n</body>")
    target = GAME if live else HERE.parent / "test" / "index.html"
    target.parent.mkdir(exist_ok=True)
    target.write_text(out, encoding="utf-8")
    print("wrote", target.relative_to(HERE.parent.parent.parent), len(out), "bytes")


if __name__ == "__main__":
    main()
