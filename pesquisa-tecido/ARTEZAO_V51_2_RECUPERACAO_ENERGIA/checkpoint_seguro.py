"""Two-slot durable checkpoints; Windows and POSIX process-owned locks."""
import atexit, json, os, time
from pathlib import Path
import numpy as np


def replace_durable(src, dst):
    # Flush file contents before replacing an older generation.
    with open(src, 'r+b') as f:
        f.flush(); os.fsync(f.fileno())
    if os.name == 'nt':
        import ctypes
        from ctypes import wintypes
        move = ctypes.WinDLL('kernel32', use_last_error=True).MoveFileExW
        move.argtypes = [wintypes.LPCWSTR, wintypes.LPCWSTR, wintypes.DWORD]
        move.restype = wintypes.BOOL
        if not move(str(src), str(dst), 0x1 | 0x8):  # REPLACE_EXISTING | WRITE_THROUGH
            raise ctypes.WinError(ctypes.get_last_error())
    else:
        os.replace(src, dst)
        fd = os.open(str(Path(dst).parent), os.O_RDONLY | getattr(os, 'O_DIRECTORY', 0))
        try: os.fsync(fd)
        finally: os.close(fd)


def acquire_lock(path):
    # The lock belongs to the open handle, not the existence of the file.
    f = open(path, 'a+b')
    try:
        if os.fstat(f.fileno()).st_size == 0:
            f.write(b'0'); f.flush()
        f.seek(0)
        if os.name == 'nt':
            import msvcrt
            msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(f.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError as exc:
        f.close()
        raise RuntimeError('Outra execucao esta ativa nesta pasta. Feche-a antes de continuar.') from exc
    atexit.register(f.close)
    return f


class Checkpoints:
    def __init__(self, work, fingerprint, device, dims, critics):
        self.slots = [work/'checkpoint.npz', work/'checkpoint_anterior.npz']
        self.fp, self.device, self.dims, self.critics = fingerprint, device, dims, critics
        self.active = None; self.generation = 0; self.saved_done = -1; self.saved_batch = None

    def read(self, path):
        with np.load(path, allow_pickle=False) as z:
            # Eagerly read all entries: numpy checks ZIP CRC while reading.
            d = {k:z[k] for k in z.files}
        if str(d['fingerprint']) != self.fp or str(d['device']) != self.device:
            raise ValueError('configuracao, dados ou modo CPU/GPU incompativeis')
        done=int(d['done']); elite=d['elite']; loss=d['loss']; ids=d['ids']; elapsed=float(d['elapsed'])
        if done < 0 or not np.isfinite(elapsed) or elapsed < 0: raise ValueError('contadores invalidos')
        if elite.ndim != 2 or elite.shape[1] != self.dims or loss.shape != (len(elite),self.critics) or ids.shape != (len(elite),): raise ValueError('dimensoes invalidas')
        if not np.isfinite(elite).all() or not np.isfinite(loss).all() or np.any(elite<0) or np.any(elite>1): raise ValueError('valores invalidos')
        if (done>0 and not len(ids)) or (done==0 and len(ids)) or np.any(ids<1) or np.any(ids>done) or len(np.unique(ids))!=len(ids): raise ValueError('IDs invalidos')
        state=json.loads(str(d['rng'])); test=np.random.default_rng(); test.bit_generator.state=state
        history=json.loads(str(d['history']));
        if not isinstance(history,list): raise ValueError('historico invalido')
        gen=int(d.get('generation',0)); batch=int(d.get('batch',0));
        if gen<0 or batch<0: raise ValueError('metadados invalidos')
        return d

    def load(self, fresh=False):
        if fresh:
            for path in self.slots: path.unlink(missing_ok=True)
            return None
        valid=[]; bad=[]
        for i,path in enumerate(self.slots):
            if not path.exists(): continue
            try:
                d=self.read(path); valid.append((int(d['done']),int(d.get('generation',0)),i,d))
            except Exception as exc:
                bad.append((path,exc)); print('Checkpoint ignorado:',path.name,'|',exc,flush=True)
        if not valid:
            if bad: raise RuntimeError('Nenhum checkpoint valido. Arquivos preservados; recupere uma copia antes de reiniciar.')
            return None
        done,gen,i,d=max(valid,key=lambda x:(x[0],x[1]))
        self.active=i; self.generation=gen; self.saved_done=done; self.saved_batch=int(d.get('batch',0))
        if bad:
            self.saved_batch=None  # Rebuild damaged slot at the next save, even at same count.
            print('RECUPERACAO: usando copia integra com',done,'candidatos.',flush=True)
        return d

    @property
    def current(self):
        return self.slots[self.active] if self.active is not None else None

    def save(self, **state):
        done=int(state['done']); batch=int(state['batch'])
        if done < self.saved_done: raise ValueError('checkpoint nao pode retroceder')
        if self.active is not None and done==self.saved_done and batch==self.saved_batch: return
        i=0 if self.active is None else 1-self.active
        path=self.slots[i]; tmp=path.with_suffix('.npz.tmp')
        with tmp.open('wb') as f:
            np.savez_compressed(f, **state, generation=self.generation+1, fingerprint=self.fp, device=self.device)
            f.flush(); os.fsync(f.fileno())
        self.read(tmp) # Validate before touching either committed slot.
        replace_durable(tmp,path)
        self.active=i; self.generation+=1; self.saved_done=done; self.saved_batch=batch
