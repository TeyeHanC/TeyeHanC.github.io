"""Build ink mesh from the same pair of fsaverage5 files as cortex.py."""
from pathlib import Path
import sys,gzip,base64,zlib
from xml.etree import ElementTree as ET
import numpy as np
points=[];faces=[]
for path in sys.argv[1:]:
    root=ET.fromstring(gzip.open(path,'rb').read())
    xyz,f=[np.frombuffer(zlib.decompress(base64.b64decode(a.text)),dtype).reshape(-1,3)
           for a,dtype in zip(root.findall('DataArray/Data'),('<f4','<i4'))]
    x,y,z=xyz.T
    faces.append(f+len(points))
    points.extend(np.stack((-(y+17)/102,(z-7)/102+.09,-x/102),axis=1))
p=np.array(points); f=np.concatenate(faces)
i,j=f.ravel(),np.roll(f,1,axis=1).ravel()
def avg(a):
    m=np.zeros_like(a)
    np.add.at(m,i,a[j])
    return m/np.bincount(i)[:,None]
for _ in range(1): p=.63*p+.37*avg(p)
a,b,c=p[f].transpose(1,0,2)
n=np.zeros_like(p)
for k in f.T:np.add.at(n,k,np.cross(b-a,c-a))
for _ in range(1): n=avg(n)
n/=np.linalg.norm(n,axis=1)[:,None]
# Signed relief relative to a smoothed envelope, in mesh coordinates.
envelope=p.copy()
for _ in range(24): envelope=avg(envelope)
delta=p-envelope
outward=envelope.copy()
outward[:,2]-=.30*np.sign(outward[:,2])
outward[:,1]-=.12
outward/=np.maximum(.01,np.linalg.norm(outward,axis=1)[:,None])
relief=(delta*outward).sum(axis=1)[:,None]
relief=.62*relief+.38*avg(relief)
def enc(a):return '"'+base64.b64encode(a.tobytes()).decode()+'"'
Path('ink-data.js').write_text('// fsaverage5 via Nilearn, see tools/ink.py and tools/SOURCES.md\nconst INK=['+enc(np.round(np.c_[p,n]*28000).astype('<i2'))+','+enc(f.astype('<u2'))+','+enc(np.round(relief*28000).astype('<i2'))+'];')
