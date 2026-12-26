"""Hand (WebXR generic-hand, MIT) -> Poster-Pose -> glaetten -> kompaktes Binaerformat."""
import sys,json,struct,numpy as np,trimesh
from collections import defaultdict
sys.path.insert(0,sys.argv[3]); from handview import load
j,P,F,J,W,I,N=load(sys.argv[1])
R0=np.array([[0,0,-1],[0,-1,0],[-1,0,0]],float)
V=P@R0.T; B={n:R0@np.linalg.inv(m)[:3,3] for n,m in zip(N,I)}
def rot(ax,a,piv):
    ax=ax/np.linalg.norm(ax); a=np.radians(a); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]])
    R=np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K; M=np.eye(4); M[:3,:3]=R; M[:3,3]=piv-R@piv; return M
Z=np.array([0,0,1.])
pose={ # spread(Z), flex prox, flex mid, flex dist
 'index-finger':(-9,8,30,26),'middle-finger':(-2,2,30,26),'ring-finger':(4,5,34,30),'pinky-finger':(12,10,38,32)}
M={n:np.eye(4) for n in N}
for f,(s,a,b,c) in pose.items():
    k=[f+'-phalanx-proximal',f+'-phalanx-intermediate',f+'-phalanx-distal',f+'-tip']; p=[B[x] for x in k]
    acc=np.eye(4)
    for i,ang in enumerate((a,b,c)):
        d=p[i+1]-p[i]; m=rot(np.cross(d,Z),ang,p[i])
        if i==0: m=rot(Z,s,p[0])@m
        acc=acc@m; M[k[i]]=acc.copy()
    M[k[3]]=acc
t=['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip']; p=[B[x] for x in t]; acc=np.eye(4)
for i,(sp,fl) in enumerate(((-4,24),(6,6),(10,-8))):
    d=p[i+1]-p[i]; acc=acc@rot(Z,sp,p[i])@rot(np.cross(d,Z),fl,p[i]); M[t[i]]=acc.copy()
M[t[3]]=acc
MS=np.stack([M[n] for n in N]); H=np.c_[V,np.ones(len(V))]
W=W/W.sum(1,keepdims=True)
Vp=np.einsum('vk,vkij,vj->vi',W,MS[J],H)[:,:3]
# verschweissen
key=np.round(P,5); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
Vp=Vp[ix]; F=inv[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
# offene Kante(n) am Handgelenk nach unten verlaengern
E=defaultdict(int)
for a,b,c in F:
    for e in((a,b),(b,c),(c,a)): E[e]+=1
bd=[e for e in E if (e[1],e[0]) not in E]; nx=dict(bd); print('verts',len(Vp),'faces',len(F),'boundary',len(bd))
if bd:
    st=min(bd,key=lambda e:Vp[e[0]][1])[0]; loop=[st]
    while nx[loop[-1]]!=st: loop.append(nx[loop[-1]])
    print('loop',len(loop),Vp[loop].min(0),Vp[loop].max(0))
    prev=loop; cen=Vp[loop].mean(0)
    for dy,sc in((.014,.97),(.03,.99),(.055,1.06),(.09,1.12)):
        base=Vp[loop]; q=cen+(base-cen)*[sc,1,sc]; q[:,1]=cen[1]+(base[:,1]-cen[1])*max(0,1-dy*18)-dy
        n0=len(Vp); Vp=np.r_[Vp,q]; cur=list(range(n0,n0+len(loop)))
        for i in range(len(loop)):
            a,b=prev[i],prev[(i+1)%len(loop)]; c,d=cur[i],cur[(i+1)%len(loop)]
            F=np.r_[F,[[b,a,c],[b,c,d]]]
        prev=cur
vs,fs=trimesh.remesh.subdivide_loop(Vp,F,iterations=2)
m=trimesh.Trimesh(vs,fs,process=False); 
if m.volume<0: m.invert()
if len(sys.argv)>4: m=m.simplify_quadric_decimation(face_count=int(sys.argv[4]))
n=np.array(m.vertex_normals); v=np.array(m.vertices); f=np.array(m.faces)
print('out',len(v),len(f),v.min(0),v.max(0))
s=np.abs(v).max(); 
with open(sys.argv[2],'wb') as o:
    o.write(struct.pack('<IIf',len(v),len(f),s)); o.write(np.round(v/s*32767).astype('<i2').tobytes()); o.write(np.round(n*127).astype('i1').tobytes())
    if (len(v)*9)%2: o.write(b'\0')
    o.write(f.astype('<u2').tobytes())
