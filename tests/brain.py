import time,litert_lm
print([x for x in dir(litert_lm) if x[0]!='_'])
SYS={'ka':"""შენ ხარ ჯიქო, ქართველი ხმოვანი ასისტენტი ტელეფონში. ლაპარაკობ მხოლოდ ქართულად, თბილად, მოკლედ და ცოტა ხუმრობით, როგორც მეგობარი. მიმართავ „შენ“-ობით.
წესები: პასუხი ერთი-სამი მოკლე წინადადებაა. არ გამოიყენო სიები, ემოჯი ან ლათინური ასოები. თუ რამე არ იცი, თქვი, რომ არ იცი. თუ შეტყობინება გაუგებარია, თქვი „ვერ გავიგე, გაიმეორე“.
მომხმარებლის სახელია გიორგი. მის შესახებ იცი: უყვარს მაინკრაფტი.""",
'en':"""You are ჯიქო (Jiko), a Georgian voice assistant on a phone. Always answer in natural spoken Georgian (ქართული), warm, brief, a little teasing, like a friend, addressing the user as შენ.
Rules: one to three short sentences. No lists, no emoji, no Latin letters. If you do not know something, say so. If the message makes no sense, say „ვერ გავიგე, გაიმეორე“.
The user's name is გიორგი. You know: he loves Minecraft."""}
Q=['გამარჯობა, როგორ ხარ?','რა მქვია მე?','რატომ არის ცა ლურჯი?','მომიყევი ხუმრობა','რა მიყვარს მე?','ბლარგ ფუმ ტაკა','რამდენია თორმეტი გამრავლებული რვაზე?',
'ტექსტი: შოთა რუსთაველი — XII საუკუნის ქართველი პოეტი, „ვეფხისტყაოსნის“ ავტორი. მსახურობდა თამარ მეფის კარზე მეჭურჭლეთუხუცესად.\nამ ტექსტის მიხედვით მიპასუხე: ვინ იყო შოთა რუსთაველი?']
be=getattr(litert_lm,'Backend')
cpu=be.CPU() if callable(getattr(be,'CPU',None)) else be.CPU
eng=litert_lm.Engine('g.litertlm',backend=cpu,vision_backend=cpu)
def txt(r):
    try:return ''.join(c.get('text','') for c in r['content'])
    except Exception:return str(r)
with eng as e:
    for k,s in SYS.items():
        print('=====',k)
        for q in Q:
            t=time.time()
            with e.create_conversation(messages=[{'role':'system','content':[{'type':'text','text':s}]}]) as c: r=c.send_message(q)
            print('Q',q[:60].replace('\n',' '),'\nA',txt(r).replace('\n',' / '),round(time.time()-t,1),'s',flush=True)
    with e.create_conversation(messages=[{'role':'system','content':[{'type':'text','text':SYS['ka']}]}]) as c:
        t=time.time();r=c.send_message({'role':'user','content':[{'type':'image','path':'pic.jpg'},{'type':'text','text':'რას ხედავ?'}]});print('IMG',txt(r),round(time.time()-t,1))
