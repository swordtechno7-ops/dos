# Collects the Georgian hearing and voice files that ship inside the app.
import os, shutil, tarfile, urllib.request
D = 'Res/models'; os.makedirs(D, exist_ok=True)
get = lambda u, p: urllib.request.urlretrieve(u, p)
H = 'https://huggingface.co/OpenVoiceOS/stt_ka_fastconformer_hybrid_large_pc_onnx/resolve/main/'
G = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/'
get(H + 'model.int8.onnx', D + '/asr.onnx'); get(H + 'vocab.txt', D + '/asr-tokens.txt')
get(G + 'asr-models/silero_vad.onnx', D + '/vad.onnx')
n = 'vits-piper-ka_GE-natia-medium'
get(G + f'tts-models/{n}.tar.bz2', 'v.tar.bz2'); tarfile.open('v.tar.bz2').extractall('.', filter='data')
os.makedirs(D + '/voice', exist_ok=True)
shutil.copy(n + '/ka_GE-natia-medium.onnx', D + '/voice/voice.onnx'); shutil.copy(n + '/tokens.txt', D + '/voice/tokens.txt')
shutil.copytree(n + '/espeak-ng-data', D + '/voice/espeak-ng-data', dirs_exist_ok=True)
shutil.rmtree(n); os.remove('v.tar.bz2')
def varint(x):
    b = b''
    while True:
        b += bytes([x & 127 | (128 if x > 127 else 0)]); x >>= 7
        if not x: return b
def entry(k, v):
    k, v = k.encode(), v.encode(); m = b'\x0a' + varint(len(k)) + k + b'\x12' + varint(len(v)) + v
    return b'\x72' + varint(len(m)) + m   # ModelProto.metadata_props
size = sum(1 for l in open(D + '/asr-tokens.txt', encoding='utf8') if l.strip())
with open(D + '/asr.onnx', 'ab') as f:
    for k, v in dict(vocab_size=str(size - 1), normalize_type='per_feature', subsampling_factor='8', model_type='EncDecHybridRNNTCTCBPEModel', version='1').items(): f.write(entry(k, v))
