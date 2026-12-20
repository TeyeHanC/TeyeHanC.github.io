"""Resample FreeSurfer fsaverage5 pial meshes distributed by Nilearn.
Usage: python3 tools/cortex.py /path/to/pial_left.gii.gz /path/to/pial_right.gii.gz
The point colors encode geometric exposure only, not EEG or other activity.
"""
from pathlib import Path
import sys, gzip, base64, zlib
from xml.etree import ElementTree as ET
import numpy as np
from scipy.spatial import cKDTree

rng=np.random.default_rng(310)
surfaces=[]
for path in sys.argv[1:]:
    root=ET.fromstring(gzip.open(path,'rb').read())
    xyz,faces=[np.frombuffer(zlib.decompress(base64.b64decode(a.text)),dtype).reshape(-1,3)
               for a,dtype in zip(root.findall('DataArray/Data'),('<f4','<i4'))]
    print(xyz.min(0),xyz.max(0))
    surfaces.append(xyz[faces])
tri=np.concatenate(surfaces)
area=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)
samples=tri[rng.choice(len(area),290000,p=area/area.sum())]
p=(samples*rng.dirichlet((1,1,1),len(samples))[:,:,None]).sum(1)
# Estimate visibility with orthographic depth maps across the sphere.
vis=np.zeros(len(p))
for i in range(56):
    z=1-(i+.5)/28
    a=i*2.399963
    N=np.array([np.sqrt(1-z*z)*np.cos(a),np.sqrt(1-z*z)*np.sin(a),z])
    U=np.array([-np.sin(a),np.cos(a),0])
    V=np.cross(N,U)
    screen=((p@np.stack([U,V],1)+180)/2.6).astype(int)
    ix=screen[:,0]*160+screen[:,1]
    depth=p@N
    front=np.full(160**2,-200.)
    np.maximum.at(front,ix,depth)
    vis+=np.exp((depth-front[ix])/2.8)
vis/=56
# Keep a full contour with a lower sample density in deep fissures.
w=vis**.55
sel=rng.choice(len(p),36000,p=w/w.sum(),replace=False)
xyz=p[sel]
light=vis[cKDTree(p).query(xyz,k=26)[1]].mean(1)
x,y,z=xyz.T
out=np.stack((-(y+17)/102,-(z-7)/102-.09,-x/102,np.clip(light*2.4,0,1)),axis=1)
print(out.min(0),out.max(0),np.quantile(light,[.1,.5,.9]))
packed=base64.b64encode(np.round(out*28000).astype('<i2').tobytes()).decode()
Path('cortex.js').write_text('// FreeSurfer fsaverage5 via Nilearn. See tools/cortex.py.\nconst cortexData="'+packed+'";\n')
