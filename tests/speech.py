# Checks the Georgian voice and the Georgian speech model against each other.
import os,urllib.request,tarfile,struct,re,time
import sherpa_onnx,numpy as np,onnxruntime as ort
G='https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/'
n='vits-piper-ka_GE-natia-medium'
urllib.request.urlretrieve(G+n+'.tar.bz2','v.tar.bz2');tarfile.open('v.tar.bz2').extractall('.')
print(os.listdir(n))
H='https://huggingface.co/OpenVoiceOS/stt_ka_fastconformer_hybrid_large_pc_onnx/resolve/main/'
import json
fs=json.load(urllib.request.urlopen('https://huggingface.co/api/models/OpenVoiceOS/stt_ka_fastconformer_hybrid_large_pc_onnx/tree/main'))
for f in fs:
    if f['path'].endswith(('.onnx','.txt','.json')): urllib.request.urlretrieve(H+f['path'],os.path.basename(f['path']))
print(open('config.json').read() if os.path.exists('config.json') else '')
v=open('vocab.txt',encoding='utf8').read().split('\n');print(len(v),v[:5],v[-4:])
import shutil;shutil.copy('model.int8.onnx','model.onnx')
s=ort.InferenceSession('model.onnx');print([(i.name,i.shape,i.type) for i in s.get_inputs()],[(o.name,o.shape) for o in s.get_outputs()],s.get_modelmeta().custom_metadata_map);del s
# add the fields the runtime wants by appending protobuf entries (ModelProto.metadata_props = 14)
def vi(x):
    b=b''
    while True:
        b+=bytes([x&127|(128 if x>127 else 0)]);x>>=7
        if not x:return b
def entry(k,val):
    k=k.encode();val=val.encode();m=b'\x0a'+vi(len(k))+k+b'\x12'+vi(len(val))+val
    return b'\x72'+vi(len(m))+m
size=len([x for x in v if x.strip()])
with open('model.onnx','ab') as f:
    for k,val in {'vocab_size':str(size-1),'normalize_type':'per_feature','subsampling_factor':'8','model_type':'EncDecHybridRNNTCTCBPEModel','version':'1'}.items(): f.write(entry(k,val))
r=sherpa_onnx.OfflineRecognizer.from_nemo_ctc(model='model.onnx',tokens='vocab.txt',num_threads=2)
t=sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=n+'/ka_GE-natia-medium.onnx',tokens=n+'/tokens.txt',data_dir=n+'/espeak-ng-data'),num_threads=2)))
import wave;os.makedirs('out',exist_ok=True)
for q,x in enumerate(['ჯიქო','ჯიქო, გადაიღე','ჯიქო, რა ამინდია დღეს თბილისში?','ჯიქო ჩაწერე ვიდეო','შეწყვიტე','დაასკანერე','დაიმახსოვრე რომ მე გიორგი მქვია','მოძებნე ვინ იყო შოთა რუსთაველი','დაიძინე','გამარჯობა, მე ჯიქო ვარ. აბა, რას ვაკეთებთ დღეს?']):
    for sp in (1.0,.85):
        a=t.generate(x,sid=0,speed=sp);pad=np.zeros(int(a.sample_rate*.4),np.float32);y=np.asarray(a.samples,np.float32).reshape(-1);print(np.shape(a.samples),a.sample_rate);wv=wave.open(f'out/{q}_{sp}.wav','wb');wv.setnchannels(1);wv.setsampwidth(2);wv.setframerate(int(a.sample_rate));wv.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes());wv.close();w=np.concatenate([pad,y,pad])
        st=r.create_stream();st.accept_waveform(a.sample_rate,w);t0=time.time();r.decode_stream(st);print(repr(x),sp,'->',repr(st.result.text),round(time.time()-t0,2),'s')
