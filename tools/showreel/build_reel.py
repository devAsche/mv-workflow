"""2x2 showreel builder (silent). usage: python3 build_reel.py plan.json out.mp4"""
import json,subprocess,sys,os
plan=json.load(open(sys.argv[1])); out=sys.argv[2]
W,H,G,FPS=plan.get('w',1920),plan.get('h',1080),plan.get('gap',8),plan.get('fps',30)
cw,ch=(W-G)//2,(H-G)//2
pos=[(0,0),(cw+G,0),(0,ch+G),(cw+G,ch+G)]
os.makedirs('pages',exist_ok=True); parts=[]
for i,pg in enumerate(plan['pages']):
    d=pg.get('dur',plan.get('dur',2.0)); args=['ffmpeg','-v','error','-y']
    for c in pg['cells']:
        args+=['-ss',str(c['t']),'-t',str(d),'-i',plan['src'][c['song']]]
    f=[]
    for j,c in enumerate(pg['cells']):
        f.append(f"[{j}:v]fps={FPS},scale={cw}:-2:flags=lanczos,crop={cw}:{ch},setsar=1,trim=duration={d},setpts=PTS-STARTPTS[c{j}]")
    f.append(f"color=black:s={W}x{H}:r={FPS}:d={d}[bg]")
    last='bg'
    for j,(x,y) in enumerate(pos):
        f.append(f"[{last}][c{j}]overlay={x}:{y}:shortest=1[o{j}]"); last=f'o{j}'
    p=f'pages/p{i:02d}.mp4'
    args+=['-filter_complex',';'.join(f),'-map',f'[{last}]','-an','-c:v','libx264','-preset','slow','-crf','16','-pix_fmt','yuv420p','-r',str(FPS),p]
    subprocess.run(args,check=True); parts.append(p)
open('pages/list.txt','w').write(''.join(f"file '{os.path.basename(p)}'\n" for p in parts))
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','pages/list.txt','-c','copy','-movflags','+faststart',out],check=True)
