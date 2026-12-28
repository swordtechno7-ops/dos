import time,os,litert_lm as L
KA="""შენ ხარ ჯიქო, ქართველი ხმოვანი ასისტენტი. უპასუხე მხოლოდ გამართული ქართულით, მოკლედ: ერთი ან ორი მარტივი წინადადება. თუ რამე არ იცი, თქვი, რომ არ იცი. მომხმარებელს ჰქვია გიორგი და უყვარს მაინკრაფტი."""
EN="""You are Jiko, a warm, slightly teasing voice assistant. Answer in English in one or two short, simple, complete sentences that are easy to translate. No idioms, lists or emoji. If you do not know, say so. If the message makes no sense, reply exactly: I did not understand that. Please repeat it. The user's name is Giorgi and he loves Minecraft."""
Q=['გამარჯობა, როგორ ხარ?','რა მქვია მე?','რატომ არის ცა ლურჯი?','მომიყევი ხუმრობა','ბლარგ ფუმ ტაკა','რამდენია თორმეტი გამრავლებული რვაზე?','როგორ მოვხარშო კვერცხი?','რა ვაჩუქო დედას დაბადების დღეზე?','რა არის დინოზავრი?','მოწყენილი ვარ, რა გავაკეთო?']
from transformers import AutoTokenizer,AutoModelForSeq2SeqLM
def mt(name):
    m=AutoModelForSeq2SeqLM.from_pretrained(name);tk={s:AutoTokenizer.from_pretrained(name,src_lang=s) for s in('eng_Latn','kat_Geor')}
    def f(x,s,d,b=3):
        i=tk[s](x,return_tensors='pt');o=m.generate(**i,forced_bos_token_id=tk[s].convert_tokens_to_ids(d),num_beams=b,max_new_tokens=160,no_repeat_ngram_size=4);return tk[s].batch_decode(o,skip_special_tokens=True)[0]
    return f
n6=mt('facebook/nllb-200-distilled-600M')
txt=lambda r:''.join(c.get('text','') for c in r['content']).replace('\n',' / ')
def ask(e,s,q):
    with e.create_conversation(messages=[{'role':'system','content':[{'type':'text','text':s}]}],sampler_config=L.SamplerConfig(top_k=20,top_p=.9,temperature=.4)) as c:return txt(c.send_message(q))
import re
for f in('e2.litertlm','e4.litertlm'):
    if os.path.getsize(f)<1e9: print('missing',f);continue
    print('=====',f,flush=True)
    with L.Engine(f,backend=L.Backend.CPU()) as e:
        for q in Q:
            t=time.time();a=ask(e,KA,q);t1=time.time();b=ask(e,EN,q);t2=time.time()
            eq=n6(q,'kat_Geor','eng_Latn');b2=ask(e,EN,eq);t3=time.time()
            tr=lambda x:' '.join(n6(p,'eng_Latn','kat_Geor') for p in re.split(r'(?<=[.!?])\s+',x) if p)
            print('Q  ',q,'| MT:',eq,'\n KA direct :',a,round(t1-t,1),'\n EN from ka:',b,round(t2-t1,1),'\n   -> ka   :',tr(b),'\n EN from MT:',b2,'\n   -> ka   :',tr(b2),flush=True)
