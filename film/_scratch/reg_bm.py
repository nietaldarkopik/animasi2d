import sys,numpy as np
sys.path.insert(0,'.'); import split_tts as st
for who in ['uki','pitri']:
    from pathlib import Path; a=st.load(Path(f'out/belum-monetisasi/tts/{who}.wav')); sr=st.SR
    R=st.regions(a); print(who, len(R))
    prev=0
    for i,(s,e) in enumerate(R):
        seg=a[int(s*sr):int(e*sr)]; pk=20*np.log10(np.abs(seg).max()+1e-9); z=np.mean(np.abs(np.diff(np.sign(seg))))/2
        print(f'  {i:2d} {s:6.2f}-{e:6.2f} len {e-s:4.2f} gap {s-prev:4.2f} pk {pk:5.1f} zcr {z:.2f}'); prev=e
