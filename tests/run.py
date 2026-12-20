"""Run both implementations against the same reference cases."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess as sp
import os
import sys

root = Path(__file__).resolve().parents[1]
os.chdir(root)
sp.run([sys.executable, 'build.py'], check=True)
with TemporaryDirectory() as directory:
    def compile_cpp(source):
        output = Path(directory) / (Path(source).stem + '.exe')
        sp.run(['g++','-std=c++17','-O2','-Wall','-Wextra','-pedantic',source,'-o',str(output)],check=True)
        return str(output)

    planner = compile_cpp('planner.cpp')
    reference = compile_cpp('tests/reference.cpp')
    result = sp.run([reference],stdout=sp.PIPE,check=True)
    sp.run(['node','tests/check.js'],input=result.stdout,check=True)
    script = 'bad\n1\n-1\n1\n13\n2\n23\n1\n1\n13\n4\n2\n15\n2\n30\n1\n1\n19\n4\n3\n5\n1\n1\n13\n0\n'
    console=sp.run([planner],input=script,capture_output=True,text=True,timeout=5,check=True)
    for expected in ['Enter a whole number','11 min | Nishtar','14 min | Nishtar','No route','(1) | South Gate','15 min | Nishtar']:
        assert expected in console.stdout,expected
    raw=Path('city.txt').read_text()
    invalid=['0','',raw.replace('Police Gulgasht','Police'),raw.replace('Police Gulgasht','Unknown Gulgasht'),raw.replace('95 80','950 80')]
    for road in ['0 1 0 B','0 1 -1 B','0 1 4 X','0 21 2 B','0 1 4 B extra','1 1 4 B','1 2 2 F','0 1 4','0 1 200000 B']:
        invalid.append(raw.replace('0 1 4 B',road))
    for data in invalid:
        Path(directory,'city.txt').write_text(data)
        assert sp.run([planner],cwd=directory,input=b'',capture_output=True,timeout=3).returncode==1
    print('Console scenarios and',len(invalid),'invalid map checks passed')
