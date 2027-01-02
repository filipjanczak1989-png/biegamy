import sys, hashlib, zipfile, struct, collections, pathlib, zlib
p=pathlib.Path(sys.argv[1])
raw=p.read_bytes()
def check(ok,msg):
    if not ok: raise ValueError(msg)
check(hashlib.sha256(raw).hexdigest()=="b88ca735f284b5c19ae687e9d874eb2a37966aa970fa0c0f936b1def9e1dc55a","SHA APK")
eocd=len(raw)-22
magic,disk,cdisk,n,total,sz,cd,comment=struct.unpack_from("<4s4H2IH",raw,eocd)
check(magic==b'PK\x05\x06' and disk==cdisk==comment==0 and n==total and cd+sz==eocd,"EOCD")
check(raw[cd-16:cd]==b"APK Sig Block 42","signature block")
length=struct.unpack_from("<Q",raw,cd-24)[0]
sign=cd-length-8
check(struct.unpack_from("<Q",raw,sign)[0]==length,"signing sizes")
with zipfile.ZipFile(p) as z:
    names=z.namelist()
    check(len(names)==len(set(names))==n,"duplicates")
    check(z.testzip() is None,"CRC")
    check(not any(f.startswith("lib/") or f.endswith(".so") for f in names),"native")
    count=collections.Counter()
    end=0
    for i in sorted(z.infolist(),key=lambda i:i.header_offset):
        name=i.filename
        off=i.header_offset
        check(not name.startswith("/") and "\\" not in name and ".." not in name.split("/"),"path")
        magic,ver,flag,method,tm,dt,crc,csize,size,nl,xl=struct.unpack_from("<4s5H3I2H",raw,off)
        check(magic==b"PK\x03\x04" and off>=end and raw[off+30:off+30+nl]==name.encode(),"local header")
        check(method==i.compress_type and method in [0,8] and flag==i.flag_bits and not flag&1,"method or flags")
        check((crc,csize,size)==(i.CRC,i.compress_size,i.file_size),"sizes")
        start=off+30+nl+xl
        end=start+csize
        check(end<=sign and (method!=0 or start%4==0),"bounds/alignment")
        count[method]+=1
        if name.endswith(".dex"):
            b=z.read(i)
            check(b[:8]==b"dex\n039\0" and zlib.adler32(b[12:])==int.from_bytes(b[8:12],"little") and hashlib.sha1(b[32:]).digest()==b[12:32],"DEX")
        if name in ["resources.arsc","AndroidManifest.xml"] or name.endswith(".dex"):print(name,method,start,size)
    print("CRC OK",n,"methods",dict(count),"sign",sign,"central",cd,"EOCD",eocd)
    lines=pathlib.Path(sys.argv[2]).read_text().splitlines()
    check({s.split("  ")[1] for s in lines}=={f for f in names if f.startswith("assets/")} and len(lines)==26,"asset list")
    for line in lines:
        h,f=line.split("  ")
        check(hashlib.sha256(z.read(f)).hexdigest()==h,f)
    print("assets",sum(f.startswith("assets/") for f in names))
