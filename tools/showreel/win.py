import re,json,sys
def load(k):
    sc=[];t=None
    for l in open(f'sc_{k}.txt'):
        m=re.search(r'pts_time:([\d.]+)',l)
        if m: t=float(m.group(1))
        m=re.search(r'scd.score=([\d.]+)',l)
        if m: sc.append((t,float(m.group(1))))
    return sc
S={k:load(k) for k in ['ame','kam','kur','neo']}
def mx(k,t,d=2.0):
    w=[(s,tt) for tt,s in S[k] if t+0.02<tt<t+d]
    return max(w) if w else (0,0)
if __name__=='__main__':
    plan=json.load(open(sys.argv[1]))
    for i,p in enumerate(plan['pages']):
        for c in p['cells']:
            s,tt=mx(c['song'],c['t']); print(i,c['song'],c['t'],'max %.1f at %.2f'%(s,tt), '<<' if s>8 else '')
