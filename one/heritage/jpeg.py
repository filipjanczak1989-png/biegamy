"""Izolowany dekoder testowy. Do wejścia dopuszczamy wyłącznie JPEG."""
import sys, io, json, base64, warnings
from PIL import Image, ImageOps
warnings.simplefilter('error',Image.DecompressionBombWarning)
Image.MAX_IMAGE_PIXELS=12000000
raw=sys.stdin.buffer.read(1048577)
if not (0<len(raw)<=1048576 and raw.endswith(b'\xff\xd9')):
    raise ValueError()
with Image.open(io.BytesIO(raw),formats=['JPEG']) as src:
    if src.width*src.height>12000000:
        raise ValueError()
    clean=ImageOps.exif_transpose(src).convert('RGB')
    clean.info.clear()
    def jpeg(edge):
        clean.thumbnail((edge,edge))
        b=io.BytesIO()
        clean.save(b,format='JPEG',quality=84)
        if b.tell()>1048576:
            raise ValueError()
        return base64.b64encode(b.getvalue()).decode()
    data=jpeg(1920)
    print(json.dumps(dict(data=data,width=clean.width,height=clean.height,thumb=jpeg(256))))
