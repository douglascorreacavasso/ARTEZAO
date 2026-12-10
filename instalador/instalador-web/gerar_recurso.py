from pathlib import Path
import struct,subprocess,tempfile
root=Path(__file__).resolve().parent;ico=root.parent/'Artezao.ico';data=ico.read_bytes();res,typ,n=struct.unpack_from('<HHH',data);assert typ==1 and n>0
with tempfile.TemporaryDirectory() as td:
 t=Path(td);groups=[];files=[]
 for i in range(n):
  w,h,c,r,pl,bc,size,off=struct.unpack_from('<BBBBHHII',data,6+i*16);f=t/f'icon{i}.bin';f.write_bytes(data[off:off+size]);files.append(f);groups.append(struct.pack('<BBBBHHIH',w,h,c,r,pl,bc,size,i+1))
 grp=t/'group.bin';grp.write_bytes(struct.pack('<HHH',0,1,n)+b''.join(groups));files.append(grp)
 lines=['.section .rsrc,"dr"','root:','.long 0,0','.short 0,0,0,2','.long 3, (icons-root)|0x80000000','.long 14, (group-root)|0x80000000','icons:','.long 0,0',f'.short 0,0,0,{n}']
 for i in range(n):lines+=[f'.long {i+1}, (lang{i}-root)|0x80000000']
 lines+=['group:','.long 0,0','.short 0,0,0,1',f'.long 1, (lang{n}-root)|0x80000000']
 for i in range(n+1):lines += [f'lang{i}:','.long 0,0','.short 0,0,0,1',f'.long 1033, entry{i}-root']
 for i,f in enumerate(files):lines += [f'entry{i}:','.rva root',f'.long {f.stat().st_size},0,0']
 for i,f in enumerate(files):lines += ['.balign 4',f'content{i}:',f'.incbin "{f}"']
 a=t/'icon.s';a.write_text('\n'.join(lines)+'\n');out=root/'launcher/icone_windows_amd64.syso';subprocess.run(['clang','--target=x86_64-windows-gnu','-c',str(a),'-o',str(out)],check=True);raw=bytearray(out.read_bytes());_,ns,_,symoff,nsym,_,_=struct.unpack_from('<HHIIIHH',raw);offsets={};sec=None
 for j in range(ns):
  o=20+40*j;name=bytes(raw[o:o+8]).rstrip(b'\0');
  if name==b'.rsrc':sec=struct.unpack_from('<IIIIIIHHI',raw,o+8)[3]
 for j in range(nsym):
  o=symoff+j*18;name=bytes(raw[o:o+8]).rstrip(b'\0');value=struct.unpack_from('<I',raw,o+8)[0];offsets[name.decode('ascii','ignore')]=value
 assert sec is not None
 for i in range(n+1):struct.pack_into('<I',raw,sec+offsets['entry'+str(i)],offsets['content'+str(i)])
 out.write_bytes(raw);(root/'setup/icone_windows_amd64.syso').write_bytes(raw)
