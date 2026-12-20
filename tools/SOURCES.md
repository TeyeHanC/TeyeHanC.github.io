# Particle scene

The cortex uses the FreeSurfer fsaverage5 template distributed by Nilearn.
The two inputs are [left](https://github.com/nilearn/nilearn/blob/main/nilearn/datasets/data/fsaverage5/pial_left.gii.gz)
and [right](https://github.com/nilearn/nilearn/blob/main/nilearn/datasets/data/fsaverage5/pial_right.gii.gz)
pial surfaces. See the [Nilearn surface documentation](https://nilearn.github.io/stable/modules/generated/nilearn.datasets.load_fsaverage_data.html)
and the [FreeSurfer citation guide](https://surfer.nmr.mgh.harvard.edu/fswiki/FreeSurferMethodsCitation).

Run tools/cortex.py from the website folder with the two downloaded inputs to
regenerate cortex.js. The sampler uses NumPy and SciPy. The page itself runs
offline. It adds a stylized cerebellum and brainstem. Brightness encodes
geometry, never recorded neural activity. All other shapes are illustrations.

## PRIME chapter protein
- Structure: ubiquitin, RCSB PDB entry 1UBQ (Vijay-Kumar, Bugg & Cook, 1987), https://www.rcsb.org/structure/1UBQ. PDB data are released under CC0 1.0.
- Only the 76 Cα positions and the HELIX/SHEET records are used, converted with `node tools/ubq.mjs 1UBQ.pdb -41` into the `UBQ` array in engine.js.
- The page labels it as an illustrative structure. It is not a PRIME prediction.

## OnlySignals figure
- An original sculpture, built from blended geometric shapes by `node tools/body.mjs > body.js`. No scanned or licensed human mesh is used.
