"""Restrict a fresh Linux worker before importing inference libraries."""
import ctypes as c,os,socket,errno
def lock():
    os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',HF_HUB_DISABLE_TELEMETRY='1',TOKENIZERS_PARALLELISM='false')
    sc=c.CDLL('libseccomp.so.2')
    sc.seccomp_init.restype=c.c_void_p
    ptr=c.c_void_p(sc.seccomp_init(0x7fff0000))
    if not ptr: raise RuntimeError('seccomp init')
    for name in (b'socket',b'connect',b'io_uring_setup'):
        code=sc.seccomp_syscall_resolve_name(name)
        if code<0 or sc.seccomp_rule_add(ptr,0x50000|errno.EPERM,code,0): raise RuntimeError(name)
    if sc.seccomp_load(ptr):raise RuntimeError('seccomp load')
    sc.seccomp_release(ptr)
    try: socket.socket()
    except PermissionError:return
    raise RuntimeError('socket allowed')
