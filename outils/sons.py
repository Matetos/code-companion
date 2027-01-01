import numpy as np, wave
R=22050; rng=np.random.default_rng(3)
def T(d): return np.arange(int(R*d))/R
def env(n,a=.008,p=3.):
    t=np.linspace(0,1,n); e=np.exp(-p*t)*(1-t)**.7; k=max(1,int(R*a)); e[:k]*=np.linspace(0,1,k); return e
def gl(f0,f1,d,p=3.,h=.2,k=1.):
    t=T(d); f=f0*(f1/f0)**((t/d)**k); ph=2*np.pi*np.cumsum(f)/R
    return (np.sin(ph)+h*np.sin(2*ph))*env(len(t),p=p)
def bruit(d,c0,c1,p=3.):
    n=int(R*d); x=rng.normal(size=n); y=np.zeros(n); s=0
    a=np.linspace(c0,c1,n)
    for i in range(n): s+=a[i]*(x[i]-s); y[i]=s
    y=y-np.concatenate([np.zeros(20),y[:-20]]); return y/abs(y).max()*env(n,a=.03,p=p)
def seq(*xs):
    n=max(int(R*o)+len(x) for o,x in xs); y=np.zeros(n)
    for o,x in xs: i=int(R*o); y[i:i+len(x)]+=x
    return y
def sons(k):
    t=T(.55); ron=np.sin(2*np.pi*95*k*t)*(.55+.45*np.sin(2*np.pi*24*t))*np.sin(np.pi*t/.55)+.25*np.sin(2*np.pi*190*k*t)*np.sin(np.pi*t/.55)
    return {
     'pique':gl(330*k,760*k,.12),
     'attrape':gl(260*k,620*k,.18,2.2),
     'lance':seq((0,.5*bruit(.35,.1,.5)),(0,.6*gl(820*k,300*k,.33,2))),
     'tombe':seq((0,gl(170*k,60*k,.16,4)),(0,.25*bruit(.08,.3,.05,5)),(.15,.35*gl(900*k,820*k,.16)),(.28,.3*gl(1100*k,1000*k,.18))),
     'parachute':seq((0,.7*bruit(.22,.05,.3)),(.05,.35*gl(400*k,520*k,.25))),
     'pop':gl(900*k,160*k,.07,5,.4),
     'fusee':seq((0,.5*bruit(.5,.05,.25,2)),(0,.35*gl(180*k,620*k,.5,1.5))),
     'eclair':gl(300*k,2000*k,.16,2,.1,2),
     'caresse':ron,
     'secoue':seq(*[(i*.06,.7*gl((500+i%2*180)*k,(420+i%2*180)*k,.06,3)) for i in range(6)]),
     'blague':seq((0,gl(392*k,392*k,.11)),(.12,gl(330*k,330*k,.11)),(.26,gl(523*k,523*k,.22))),
     'vexe':seq((0,.8*gl(240*k,200*k,.14)),(.17,.8*gl(200*k,140*k,.24))),
    }
def sauve(n,y,v):
    y=y/abs(y).max()*v; y[-60:]*=np.linspace(1,0,60)
    w=wave.open(f'sons/{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((y*32767).astype('<i2').tobytes()); w.close()
for n,y in sons(1).items(): sauve(n,y,.45)
for n,y in sons(1.8).items(): sauve('petit-'+n,y,.3)
sauve('arrive',seq((0,gl(660,660,.13,3,.05)),(.1,gl(990,990,.26,3,.05))),.2)
sauve('part',seq((0,gl(990,990,.13,3,.05)),(.1,gl(660,660,.28,3,.05))),.2)
N=lambda f,d,p=3.,h=.2: gl(f,f,d,p,h)
croc=lambda s: bruit(.09,.5,.25,6)+.25*gl(240*s,120*s,.09,5)
mel=[392,494,587,784,587,494,659,587,392,494,587,988]
plus={
 'biscuit':(seq(*[(.1+i*.42,croc(1+.1*i)) for i in range(3)]),.3),
 'cafe':(seq(*[(.15+i*.22,.6*gl(260+60*i,420+60*i,.12)) for i in range(3)],*[(2.2+i*.07,.5*gl(900+(i%2)*300,1100+(i%2)*300,.06)) for i in range(7)]),.3),
 'balle':(seq(*[(.35+i*.7,(1-.08*i)*gl(300,150,.1,5)) for i in range(7)]),.35),
 'guitare':(seq(*[(.1+i*.2,N(f,.5,4,.5)+.25*gl(2*f,2*f,.5,6)) for i,f in enumerate(mel*2)]),.35),
 'savon':(seq(*[(.3+i*.55,.6*gl(500+((i*3)%5)*130,1100+((i*3)%5)*130,.09,3)) for i in range(8)]),.22),
 'neige':(seq((0,.4*bruit(.4,.1,.3,1)),(.42,bruit(.22,.35,.06,4)),(.42,.6*gl(200,80,.15,4))),.45),
 'skate':(seq((0,.5*bruit(2.1,.05,.09,.3)),(2.1,.7*gl(300,700,.25)),(3.0,gl(200,80,.12,5)),(3.05,.5*bruit(2,.09,.05,.6))),.3),
 'cadeau':(seq(*[(i*.22,.25*bruit(.06,.3,.2,5)) for i in range(7)],*[(1.7+i*.09,N(f,.3,3)) for i,f in enumerate([523,659,784,1047])]),.4),
 'clic':(gl(700,900,.05,4),.25),
 'tic':(N(440,.07,4,.4),.3),'tac':(N(330,.07,4,.4),.3),
 'point':(seq((0,N(660,.09)),(.09,N(880,.16))),.35),
 'rate':(seq((0,N(260,.12)),(.11,N(196,.2))),.35),
 'miam':(seq((0,gl(500,800,.07)),(.07,gl(700,1100,.09))),.3),
 'aie':(gl(420,130,.25,2,.5),.4),
 'tape':(seq((0,gl(220,70,.1,5,.5)),(0,.3*bruit(.06,.4,.1,5))),.45),
 'saut':(gl(280,640,.16,2.4),.3),
 'gagne':(seq(*[(i*.12,N(f,.3)) for i,f in enumerate([523,659,784,1047])],(.5,N(1319,.5))),.4),
 'perdu':(seq(*[(i*.18,N(f,.28)) for i,f in enumerate([392,349,311,262])]),.35),
}
for n,(y,v) in plus.items(): sauve(n,y,v)

# Les objets et les façons de rentrer. Chaque bruit tombe sur les temps forts de son dessin : les secondes sont celles de
# `hooks/gadgets-….ts` et de `hooks/voyages.ts`.
def fondu(y,a=.03,r=.08):
    y=np.array(y); i,j=int(R*a),int(R*r); y[:i]*=np.linspace(0,1,i); y[-j:]*=np.linspace(1,0,j); return y
def voix(f0,f1,d,vib=.02,bat=5.5,h=.4,trem=0.):
    t=T(d); f=f0*(f1/f0)**(t/d)*(1+vib*np.sin(2*np.pi*bat*t)); ph=2*np.pi*np.cumsum(f)/R
    return fondu((np.sin(ph)+h*np.sin(2*ph)+h/2*np.sin(3*ph))*(1-trem*(.5+.5*np.sin(2*np.pi*13*t))))
def cuivre(f,d):
    t=T(d); ph=2*np.pi*np.cumsum(f*(1-.06*np.exp(-t/.03)))/R; return fondu(sum(np.sin(i*ph)/i**.8 for i in range(1,8))*(.75+.25*np.exp(-t/.1)),.02,.06)
def cloche(f,d=.5): return gl(f,f,d,5,0)+.4*gl(2.76*f,2.76*f,d,7,0)+.2*gl(5.4*f,5.4*f,d,9,0)
def souffle(d,c0,c1): return fondu(bruit(d,c0,c1,.01),.06,.12)
verre=lambda: seq((0,.5*bruit(.12,.9,.7,5)),*[(rng.uniform(0,.28),rng.uniform(.3,.7)*cloche(rng.uniform(1700,3900),.35)) for _ in range(9)])
toc=lambda f=700: gl(f,.7*f,.06,5)+.4*np.resize(bruit(.06,.6,.3,6),len(T(.06)))
def bonk(k=1.): return seq((0,gl(260*k,95*k,.17,4,.4)),(0,.3*bruit(.06,.4,.1,5)),(.1,.25*cloche(1250*k,.35)))
def boum(k=1.): return seq((0,gl(130*k,48*k,.32,3,.4)),(0,.5*bruit(.28,.25,.03,4)))
def floc(): return seq((0,.7*bruit(.16,.35,.06,4)),(0,gl(260,90,.13)))
def plouf(): return seq((0,.6*bruit(.3,.4,.1,3)),(.03,.6*gl(280,900,.12)))
bouchon=lambda k=1.: seq((0,gl(900*k,170*k,.07,5,.4)),(0,.3*bruit(.04,.6,.4,6)))
paillettes=lambda f=1319: seq(*[(i*.05,.4*cloche(f*r,.25)) for i,r in enumerate([1,1.25,1.5,2])])
ronfle=lambda: voix(95,70,.55,.0,1,.8,.9)
def quand(de,a,pas): return np.arange(de,a,pas)

objets={
 'crepe':seq((0,.05*souffle(4,.7,.7)),*[(s,.5*gl(330,820,.22,2)) for s in (.5,1.5,2.8)],*[(s,.35*bruit(.2,.05,.3,2)) for s in (.5,1.5,2.8)],*[(s,.5*toc(300)) for s in (1.25,2.25)],(4,floc())),
 'piment':seq((.8,croc(1)),(1.3,.35*gl(260,950,.8,.6)),(2.1,.8*souffle(1.7,.1,.3)*(.7+.3*np.sin(2*np.pi*17*T(1.7)))),*[(s,.6*bruit(.14,.3,.1,4)) for s in (4,4.35)],*[(s,.4*gl(240,150,.13)) for s in (4,4.35)]),
 'glace':seq((.5,.5*gl(480,900,.12)),(1.1,.5*gl(480,980,.12)),(1.8,.5*gl(1000,220,.4,1)),(2.2,floc()),(3,.6*N(392,.28)),(3.3,.6*gl(330,235,.6))),
 'popcorn':seq(*[(s,.7*croc(1+.1*(i%3))) for i,s in enumerate(quand(.5,3,.7))],*[(3.4+.07*i+rng.uniform(0,.05),rng.uniform(.5,1)*bouchon(rng.uniform(.7,1.4))) for i in range(13)]),
 'haltere':seq((.9,.4*voix(105,150,1,.05,9,.8)),(2.2,.6*gl(150,480,.5,1)),(2.75,.4*N(523,.3)),(3.8,1.3*boum()),(4.15,.4*toc(240))),
 'corde':seq(*[(s,.45*bruit(.16,.05,.28,2)) for s in [.1,.74,1.38,*quand(2.02,3.4,.4)]],*[(s+.2,.5*toc(210)) for s in [.1,.74,1.38,*quand(2.02,3.4,.4)]],(3.5,.8*gl(700,140,.4,2,.5)),(3.95,bonk())),
 'cerceau':seq(*[(s,.5*gl(190,290,.34,2,.3)) for s in quand(.3,2.9,.5)],(3,.5*gl(290,1100,.7,1)),(3.9,.5*gl(1100,300,.3,1)),(4.25,.6*cloche(988,.4))),
 'yoyo':seq(*[(s,.45*gl(560,260,.3,1)) for s in (.3,1.1)],*[(s,.45*gl(260,560,.3,1)) for s in (.68,1.48)],*[(s,.5*bruit(.2,.05,.3,2)) for s in (2.1,2.45,2.75,3)],(3.6,bonk())),
 'tambour':seq(*[(s,(.35+.2*s)*(.6*bruit(.08,.7,.5,5)+.7*np.resize(gl(200,140,.08,5),len(T(.08))))) for s in [*quand(.3,1.7,.36),*quand(1.74,3.3,.18)]],(4.5,.8*bruit(1,.95,.85,4)),(4.5,.7*gl(110,50,.25,4))),
 'trompette':seq(*[(s,.3*bruit(.45,.2,.12,1.5)) for s in (.7,1.6)],(3,cuivre(233,.45)),*[(3.7+i*.16,.6*cuivre(f,.15 if i<3 else .5)) for i,f in enumerate([349,440,523,698])]),
 'disco':seq(*[(s,.8*gl(130,50,.16,4)) for s in quand(.2,4.3,.5)],*[(s+.25,.22*bruit(.06,.95,.9,6)) for s in quand(.2,4,.5)],*[(.2+.25*i,.4*N(f,.2,3,.5)) for i,f in enumerate([220,220,262,220,330,294,262,196]*2)],(4.65,verre())),
 'micro':seq(*[(.4+i*.33,.6*voix(f,f,.3)) for i,f in enumerate([392,440,494,440,392,523])],(2.5,.7*voix(523,1480,1.2,.03)),(3.7,verre())),
 'magie':seq((.6,paillettes()),(1.3,bouchon()),*[(s,.35*toc(260)) for s in (2.4,2.62,3.05)],(2.8,paillettes(1568)),(3.5,bouchon(1.2)),(3.6,.5*N(523,.15)),(3.75,.5*N(784,.35)),(4.75,.4*voix(230,170,.3,0,1,.8))),
 'loupe':seq(*[(s,.5*N(196 if i%2 else 233,.1,4)) for i,s in enumerate(quand(.3,2.3,.4))],(2.4,.5*gl(260,620,.6,1)),(4.3,.7*cuivre(311,.12)),(4.3,.6*gl(500,1300,.16))),
 'chantier':seq((.5,.6*souffle(2.5,.35,.3)*(np.sin(2*np.pi*19*T(2.5))>0)),(.5,.4*fondu(np.sin(2*np.pi*70*T(2.5)))*(np.sin(2*np.pi*19*T(2.5))>0)),(3.35,bonk(.8)),(3.5,.5*bruit(.3,.3,.08,4))),
 'marteau':seq(*[(s,toc(780)) for s in (.7,1.3,1.9)],(2.6,.5*gl(420,1500,.6,1)),(3.45,.4*gl(1500,500,.5,1)),(4,bonk())),
 'peinture':seq(*[(s,.3*bruit(.26,.12,.28,2)) for s in quand(.3,3.2,.42)],(3.5,.4*N(523,.2)),(4.3,.5*cloche(1319,.3)),(4.45,.5*cloche(1760,.4))),
 'ampoule':seq(*[(rng.uniform(.5,1.25),rng.uniform(.2,.5)*bruit(.04,.95,.9,6)) for _ in range(12)],(1.3,.7*cloche(1047,.6)),(1.35,.10*fondu(np.sin(2*np.pi*120*T(1.5))+.5*np.sin(2*np.pi*240*T(1.5)))),(2.9,bouchon(.8)),(2.9,verre()),(3.6,.4*gl(330,180,.5))),
 'bouton':seq((2,toc(520)),(2.06,.4*toc(900)),(2.8,gl(180,1300,.55,1.2,.4)),(2.8,.5*bruit(.2,.3,.1,3)),(3.5,.35*gl(1300,400,.6,1)),(4.2,boum())),
 'cube':seq(*[(s,.45*toc(rng.uniform(600,900))) for s in quand(.3,3.5,.17)],(3.7,bouchon(.7)),(3.7,.5*bruit(.15,.5,.2,4)),*[(4+.09*i,.4*toc(rng.uniform(450,1000))) for i in range(7)]),
 'parapluie':seq((.1,.16*souffle(5,.75,.75)),*[(rng.uniform(.2,4.8),.2*gl(1300,900,.03,4)) for _ in range(40)],(.9,.6*bruit(.22,.05,.4,2)),(.9,.5*gl(200,420,.18)),(2.9,.8*souffle(1,.03,.2)),(3.15,.5*gl(280,900,.2))),
 'arrosoir':seq(*[(s,rng.uniform(.2,.45)*gl(rng.uniform(450,800),rng.uniform(900,1400),.06)) for s in quand(.5,2.9,.075)],(3,.5*gl(260,1000,.6,1)),*[(s,croc(1)) for s in (3.72,3.97,4.22)],(5.1,.8*voix(120,72,.38,.02,9,.9,.8))),
 'peche':seq((.56,.4*gl(1100,300,.5,1)),(1.15,.7*plouf()),*[(s,.5*cloche(1568,.15)) for s in (2.3,2.45,2.6)],*[(s,.25*toc(1100)) for s in quand(2.5,3.2,.07)],(3.2,plouf()),(4,bonk(.9))),
 'livre':seq(*[(s,.45*bruit(.3,.35,.7,2)) for s in (1,2.1)],*[(2.7+i*.15,.6*voix(390-18*i,300-16*i,.11)) for i in range(7)],(4.3,.6*bruit(.25,.1,.3,2)),(4.65,boum(1.4)),(5,.5*ronfle())),
 'tricot':seq(*[(s,.35*gl(2100 if i%2 else 1700,1500,.03,5)) for i,s in enumerate(quand(.3,2.4,.24))],*[(s,.3*bruit(.18,.1,.3,2)) for s in quand(2.4,4.1,.2)],(2.4,.25*gl(230,800,1.8,.6)),*[(s,.6*voix(210,180,.18,0,1,.9)) for s in (4.35,4.62,4.95)]),
 'douche':seq((.2,.2*souffle(5,.6,.6)),*[(.6+i*.34,.6*voix(f,f,.32)) for i,f in enumerate([330,392,440,392,494,440,392])],(3,1.1*voix(520,1250,.6,.03,8)),*[(3.9+i*.08,.3*toc(1000)) for i in range(12)]),
 'spa':seq(*[(.3+i*.6,.4*cloche(f,1.1)) for i,f in enumerate([523,659,784,1047])],(3.1,croc(1.1)),(3.5,.3*cloche(784,1)),(4.6,croc(.9))),
 'yoga':seq((.9,.5*voix(131,131,3,.004,4,.5)),(.9,.25*voix(196,196,3,.004,4,.3)),(4.15,boum(1.2)),(4.5,.4*gl(330,240,.4))),
 'moutons':seq(*[(s,v*voix(430*f,350*f,.5,.05,13,.9,.8)) for s,f,v in ((1.35,1,.7),(2.8,1.15,.7),(4.3,.8,.9))],(5.2,.5*ronfle())),
 'cartes':seq(*[(s,.5*toc(900+60*i)) for i,s in enumerate((.4,.75,1.15,1.5,1.95,2.4,2.8))],(3,.35*fondu(bruit(.6,.05,.35,.01),.5,.05)),(3.7,bruit(.35,.8,.15,3)),(3.7,.7*gl(620,200,.3)),*[(3.85+.07*i,.3*bruit(.07,.5,.3,4)) for i in range(9)]),
}
def sage(n,y,v):
    # Un long chant paraît bien plus fort qu'un choc de même hauteur : on le baisse.
    y=y/abs(y).max(); sauve(n,y,min(v,.065/float(np.sqrt((y**2).mean()))))
for n,y in objets.items(): sage(n,y,.32)

def voyages(k):
    ge=lambda f0,f1,d,p=3.,h=.2: gl(f0*k,f1*k,d,p,h)
    return {
     'catapulte':seq(*[(s,.4*toc(420*k)) for s in quand(.1,.85,.12)],(.9,ge(110,520,.16,2,.5)),(.9,.5*bruit(.2,.2,.05,3)),(1,.4*ge(1250,420,.9,1)),(1.9,boum(k))),
     'velo':seq(*[(s+i*.05,.35*cloche(1900*k**.5,.18)) for s in (.1,.45) for i in range(5)],*[(s,.25*toc(900*k)) for s in quand(.8,2.3,.11)],(2.3,bonk(k)),(2.4,.4*bruit(.25,.5,.2,4))),
     'taupe':seq(*[(s,.6*bruit(.12,.3,.12,3)) for s in quand(.05,.65,.13)],*[(s,.5*bruit(.16,.07,.05,2)) for s in quand(.7,1.9,.17)],(1.95,bouchon(k)),(2.05,.5*ge(400,800,.14))),
     'teleport':seq(*[(i*.08,.3*ge(300*1.14**i,300*1.14**i,.1)) for i in range(10)],(.8,.7*ge(2200,180,.35,1.5)),(1.15,.7*bouchon(.8*k)),(1.5,.7*bouchon(1.1*k)),(2.5,ge(250,900,.16)),(2.65,.5*cloche(1319*k**.5,.3))),
     'escargot':seq(*[(s,.4*ge(170,140,.3,1.5,.6)) for s in (.1,.6,1.1)],(1.5,.5*voix(75*k,420*k,1,.01,20,.9)),(1.5,.3*souffle(1,.1,.3)),(2.5,.5*bruit(.28,.7,.4,2))),
     'soucoupe':seq((0,.5*voix(520*k,980*k,.6,.05,7,.15)),(.6,.45*voix(980*k,740*k,1.1,.06,7,.15)),(1.7,.45*voix(740*k,990*k,1.2,.06,7,.15)),(2.95,bouchon(k)),(3.05,.3*voix(990*k,1900*k,.4,.05,9,.1))),
     'tapis':seq(*[(.15+i*.27,.5*voix(f*k,f*k,.25,.03,6,.6)) for i,f in enumerate([294,311,370,392,370,311,294])],(2.2,.5*bruit(.3,.1,.35,2)),(2.5,.7*bonk(k))),
     'pigeon':seq(*[(s,.5*voix(430*k,370*k,d,.03,22,.3,.5)) for s,d in ((.15,.18),(.38,.4),(1.3,.18),(1.53,.4))],*[(s,.35*bruit(.1,.1,.25,3)) for s in quand(.1,2.9,.19)],(2.4,.5*ge(800,260,.3,1)),(2.72,bonk(k))),
     'ascenseur':seq(*[(.3+i*.2,.35*N(f*k,.24,3,.3)) for i,f in enumerate([392,494,587,494,440,523,659,523])],(1.95,.8*cloche(1319*k**.5,.5)),(2.25,.4*bruit(.35,.1,.3,2))),
     'liane':seq(*[(o,.6*voix(f*k,g*k,d,.03,7,.5)) for o,f,g,d in ((.05,392,587,.4),(.7,587,587,.14),(.86,440,440,.14),(1.02,587,587,.14),(1.18,440,587,.38),(2,392,587,.5))],(.5,.8*bonk(k)),(1.6,.8*bonk(k)),(2.7,.6*ge(300,700,.14))),
     'colis':seq((.1,.4*bruit(.28,.9,.6,1)),(.5,.4*ge(1500,380,1.1,.6)),(1.6,boum(k)),(2.4,.6*bruit(.2,.8,.4,3)),(2.45,.6*ge(523,523,.14)),(2.6,.6*ge(784,784,.4))),
    }
for n,y in voyages(1).items(): sage(n,y,.35)
for n,y in voyages(1.6).items(): sage('petit-'+n,.7*y,.25)

# Les scènes, quand un petit s'en va. Elles ont leur propre hasard : un bruit ajouté plus haut ne les change pas.
rng=np.random.default_rng(4)
def trem(f0,f1,d,v,w,p=1.):
    t=T(d); f=(f0+(f1-f0)*t/d)*(1+w*np.sin(2*np.pi*v*t)); return np.sin(2*np.pi*np.cumsum(f)/R)*env(len(t),.03,p)
scenes={
 'pan':(seq((0,bruit(.16,.8,.15,6)),(0,.8*gl(320,60,.14,5,.5)),(.1,.25*bruit(.3,.12,.04,3))),.42),
 'boum':(seq((0,gl(130,36,.5,3,.5)),(0,.7*bruit(.5,.3,.03,3)),(.22,.25*bruit(.4,.08,.03,2))),.45),
 'ding':(seq((0,N(1568,.5,4,.3)),(0,.4*N(2349,.4,5,0)),(0,.2*N(3951,.2,6,0))),.28),
 'boing':(trem(170,330,.5,17,.22,2.2)+.4*trem(340,660,.5,17,.22,3),.36),
 'chute':(gl(1500,260,.85,.8,.08,1.2),.24),
 'ovni':(trem(420,760,1.1,9,.12,.6)+.35*trem(630,1140,1.1,9,.12,.6),.24),
 'photo':(seq((0,bruit(.03,.9,.6,5)),(.07,.8*bruit(.05,.7,.3,5)),(.14,.18*gl(2400,3600,.3,2,0))),.34),
 'gong':(sum(a*N(f,1.5,q,0) for f,a,q in [(196,1,2.5),(293,.6,3),(411,.5,3.5),(587,.35,4.5),(829,.2,6)]),.34),
 'glisse':(seq((0,gl(500,1700,.3,1.2,.1)),(.28,.5*gl(1700,900,.22,2,.1)),(0,.2*bruit(.4,.4,.2,2))),.28),
 'splat':(seq((0,bruit(.2,.45,.05,4)),(0,.7*gl(260,70,.14,4,.4)),(.13,.4*gl(420,190,.08,4)),(.22,.3*gl(360,160,.07,4))),.42),
}
for n,(y,v) in scenes.items(): sauve(n,y,v)
