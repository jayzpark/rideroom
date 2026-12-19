import shutil
s=open('/home/claude/rideroom-repo/index.html').read()
s=s.replace("<head>","<head><script src=\"/three.min.js\"></script>",1)
s=s.replace("stTr();setScn('world');render();initStore();loadYT();","stTr();setScn('world');render();initStore();loadYT();window.__t={run:n=>{for(let i=0;i<n&&S;i++)step()},S:()=>S};")
open('/tmp/wt/index.html','w').write(s)
shutil.copy('/home/claude/rideroom-repo/world3d.js','/tmp/wt/world3d.js')
