import glob, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
js=''.join(open(f).read() for f in sorted(glob.glob('[0-9][0-9]*.js')))
out=open('head.html').read()+'<style>'+open('style.css').read()+'</style>\n'+'</head><body>'+open('body.html').read()+'\n<script>\n'+js+'</script>\n</body></html>\n'
open(os.path.join(os.path.dirname(__file__),'..','public','index.html'),'w').write(out); print(len(out))
