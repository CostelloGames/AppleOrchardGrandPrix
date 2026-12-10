# Family Portrait "Cinematic": the cloaked family (sheet rows 7-13) redrawn at twice the pixel density, same silhouettes:
# fabric grain, folds, bevelled edges, a patch with stitches, dirty hems. A second set is the same people soaked: darker,
# more contrast, cool, with glint pixels (marker colours the lighting pass makes sparkle only when a light finds them) and drips.
import sys, hashlib
from PIL import Image
src = Image.open(sys.argv[1]).convert('RGBA'); out = sys.argv[2]
C = 44; N = 18; ROW0 = 7
MARK = {(201,61,33),(254,66,22),(96,206,252),(150,212,238)}
G1 = (205,214,226); G2 = (176,188,200)
def h(*a): return int(hashlib.md5(repr(a).encode()).hexdigest()[:8],16)/0xffffffff
def lum(c): return .299*c[0]+.587*c[1]+.114*c[2]
def cl(v): return max(0,min(255,int(round(v))))
def mul(c,k): return tuple(cl(c[i]*(k[i] if isinstance(k,tuple) else k)) for i in range(3))
sheet = Image.new('RGBA',(N*88,14*88),(0,0,0,0))
for who in range(7):
  for f in range(N):
    cell = src.crop((f*C,(ROW0+who)*C,(f+1)*C,(ROW0+who+1)*C)); P = cell.load()
    on = lambda x,y: 0<=x<C and 0<=y<C and P[x,y][3]>0
    ys=[y for y in range(C) for x in range(C) if on(x,y)]
    if not ys: continue
    top,bot = min(ys),max(ys); hgt = bot-top+1
    mid=[x for y in range(top+int(hgt*.3),top+int(hgt*.7)) for x in range(C) if on(x,y) and lum(P[x,y])>30]
    cx = sum(mid)/len(mid) if mid else C/2
    # 2x
    D = [[None]*88 for _ in range(88)]
    for y in range(88):
      for x in range(88):
        p = P[x//2,y//2]
        if p[3]==0: continue
        D[y][x]=p[:3]
    isO = lambda c: c is not None and lum(c)<32 and c not in MARK
    def get(x,y): return D[y][x] if 0<=x<88 and 0<=y<88 else None
    # thin the outline to one hi-res pixel: an outline pixel with no empty neighbour becomes dark cloth
    E=[row[:] for row in D]
    for y in range(88):
      for x in range(88):
        c=D[y][x]
        if not isO(c): continue
        nb=[get(x+dx,y+dy) for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))]
        if all(n is not None for n in nb):
          cloth=[n for n in nb if not isO(n) and n not in MARK]
          if cloth: c2=cloth[0]; E[y][x]=mul(c2,.62)
    D=E
    cloth = lambda c: c is not None and not isO(c) and c not in MARK
    T2,B2,H2,CX = top*2,bot*2+1,hgt*2,cx*2+1
    dry=[row[:] for row in D]
    # lowest cloth pixel per column (the hem), so the dirt and drips know where it is
    hem={}
    for x in range(88):
      for y in range(87,-1,-1):
        if cloth(D[y][x]): hem[x]=y; break
    folds=[(-4,.36,-.05),(1,.42,.0),(5,.5,.06)]
    for y in range(88):
      for x in range(88):
        c=D[y][x]
        if not cloth(c): continue
        k=1+((x+y)%2)*.05-.025+(h(who,x,y)-.5)*.06            # weave + grain
        up,lf,rt,dn=get(x,y-1),get(x-1,y),get(x+1,y),get(x,y+1)
        if up is None or isO(up): k*=1.2                          # edges catch the light from above
        if lf is None or isO(lf): k*=1.08
        if rt is None or isO(rt): k*=.84
        rel=(y-T2)/max(1,H2)
        for off,start,spread in folds:                            # folds hanging from the shoulders, spreading at the hem
          if rel<start or rel>.93: continue
          fx=round(CX+off+(rel-start)*spread*H2*.5)
          if x==fx: k*=.68
          elif x==fx-1: k*=1.16
        if who in (0,1,3) and .5<rel<.62 and abs(x-(CX-5))<=2 and abs(y-(T2+.56*H2))<=3:   # a patch, stitched round the edge
          k*=1.0; c=mul(c,(1.12,.96,.84))
          if abs(x-(CX-5))==2 or abs(y-(T2+.56*H2))==3: k*=1.3 if (x+y)%2 else .8
        if x in hem and hem[x]-y<3: k*=.72 if h(who,f,x,y)<.7 else .55   # a dirty hem
        dry[y][x]=mul(c,k)
    # wet: darker, more contrast, cooler; glints on the top edges and fold highlights, short sheen streaks, drips off the hem
    wet=[row[:] for row in dry]
    for y in range(88):
      for x in range(88):
        c=dry[y][x]
        if not cloth(D[y][x]): continue
        m=lum(c); c=tuple(cl(((c[i]*.6)-m*.6)*1.2+m*.6) for i in range(3)); c=mul(c,(.94,.98,1.06))
        if x in hem and hem[x]-y<4: c=mul(c,.8)
        wet[y][x]=c
    for y in range(88):
      for x in range(88):
        if not cloth(D[y][x]): continue
        up=get(x,y-1); rel=(y-T2)/max(1,H2)
        if (up is None or isO(up)) and h('g',who,f,x)<.45: wet[y][x]=G1
        elif h('s',who,x,y//3)<.035 and rel>.2: wet[y][x]=mul(wet[y][x],1.6)
        else:
          for off,start,spread in folds:
            if rel>start and rel<.9 and x==round(CX+off+(rel-start)*spread*H2*.5)-1 and h('f',who,f,y//2)<.06: wet[y][x]=G2
    for k in range(3):
      xs=[x for x in hem]; 
      if not xs: break
      x=xs[int(h('d',who,f,k)*len(xs))%len(xs)]; y=hem[x]+1+int(h('dy',who,f,k)*3)
      if y<88 and D[y][x] is None: wet[y][x]=G2
    # shoes and trousers below the hem: polished shoes with a shine pixel on each toe cap (a marker the lighting makes gleam),
    # trousers with a pressed crease down each leg
    SH=(132,136,146)
    lowest=max([y for y in range(88) for x in range(88) if D[y][x] is not None] or [0])
    for img,wetk in ((dry,1.),(wet,.8)):
      for y in range(88):
        x=0
        while x<88:
          if D[y][x] is None or not isO(D[y][x]) or (x in hem and y<=hem[x]): x+=1; continue
          x0=x
          while x<88 and D[y][x] is not None and isO(D[y][x]) and not (x in hem and y<=hem[x]): x+=1
          run=list(range(x0,x)); 
          if y>=lowest-2:
            for xx in run: img[y][xx]=(17,15,15)
            if y==lowest-2 and len(run)>=2: img[y][run[1]]=SH; img[y][run[0]]=(54,56,62)
          else:
            for xx in run: img[y][xx]=mul((34,32,38),wetk)
            if len(run)>=3: img[y][run[len(run)//2]]=mul((64,62,70),wetk); img[y][run[0]]=mul((22,20,24),wetk)
    # the belt: a leather strap either side of the brass buckle, with shine pixels along its top edge and on the buckle
    LE=(74,44,30); LS=(150,104,70); BK=(216,190,110)
    bk=[(x,y) for y in range(88) for x in range(88) if D[y][x]==(184,154,80)]
    if bk:
      by0=min(y for _,y in bk); by1=max(y for _,y in bk); bxs=[x for x,_ in bk]
      clothL=[lum(D[y][x]) for y in range(88) for x in range(88) if cloth(D[y][x])]; med=sorted(clothL)[len(clothL)//2] if clothL else 60
      for img,wk in ((dry,1.),(wet,.75)):
        for (x,y) in bk: img[y][x]=BK
        img[by0][min(bxs)]=(250,232,170)
        for y in range(by0,by1+1):
          for d in (-1,1):
            x=(min(bxs)-1) if d<0 else (max(bxs)+1)
            while 0<=x<88 and cloth(D[y][x]) and lum(D[y][x])<med*.92:
              img[y][x]=LS if (y==by0 and (x%3==0)) else mul(LE,wk); x+=d
    for s,img in ((0,dry),(7,wet)):
      for y in range(88):
        for x in range(88):
          c=img[y][x]
          if c is not None: sheet.putpixel((f*88+x,(who+s)*88+y),c+(255,))
sheet.save(out)
