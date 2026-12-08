import json, urllib.request, io, os, sys
from PIL import Image
o=json.load(open('refs.json',encoding='utf8'))
pre={'equipement-et-immobilier':'som','conduite-de-projet-et-accompagnement-operationnel':'con','operations-d-amenagement':'pil','formation':'for'}
def get(url):
    req=urllib.request.Request(url.split('?')[0],headers={'User-Agent':'Mozilla/5.0'})
    return urllib.request.urlopen(req,timeout=60).read()
def save(data,out,maxw):
    im=Image.open(io.BytesIO(data))
    if im.mode in ('RGBA','LA','P'):
        im=im.convert('RGBA'); bg=Image.new('RGB',im.size,(255,255,255)); bg.paste(im,mask=im.split()[-1]); im=bg
    else: im=im.convert('RGB')
    if im.width>maxw: im=im.resize((maxw,round(im.height*maxw/im.width)),Image.LANCZOS)
    im.save(out,'JPEG',quality=78,optimize=True,progressive=True)
    return im.size
for p,v in o.items():
    for i,r in enumerate(v['refs']):
        rid=f"{pre[p]}-{i+1:02d}"; r['id']=rid
        out=f"../site/img/refs/{rid}.jpg"
        if not os.path.exists(out):
            try: r['size']=save(get(r['img']),out,1200)
            except Exception as e: print('ERR',rid,e); continue
        else: r['size']=Image.open(out).size
json.dump(o,open('refs.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
team=[('vincent-thourin','https://aamo.fr/wp-content/uploads/2022/10/VTH_nb-1-1.png'),('mathilde-pavard','https://aamo.fr/wp-content/uploads/2022/12/MPA_nb-434x600.png'),('stephane-sallee','https://aamo.fr/wp-content/uploads/2022/10/SSA_nb-1-1.png'),('coralie-bally','https://aamo.fr/wp-content/uploads/2026/07/Coralie-3.png'),('barthelemy-guibourg','https://aamo.fr/wp-content/uploads/2022/10/BGU_nb-1-1.png'),('evgenia-moskalyuk','https://aamo.fr/wp-content/uploads/2022/12/EMO_nb.png'),('ines-symoneaux','https://aamo.fr/wp-content/uploads/2024/12/Ines-photo-5-436x600.png'),('svitlana-zalomaikina','https://aamo.fr/wp-content/uploads/2024/12/Svitlana-nb-4-436x600.png')]
for n,u in team: print(n,save(get(u),f"../site/img/team/{n}.jpg",600))
for n,u in [('carte-france','https://aamo.fr/wp-content/uploads/2023/07/France_points-references-2.png'),('carte-aura','https://aamo.fr/wp-content/uploads/2023/07/AuRA_points-references-1.png'),('logo','https://aamo.fr/wp-content/uploads/2017/03/logo-aamo-sans-ss-txt-e1490019268999.png')]:
    try: open(f'raw/{n}.png','wb').write(get(u)); print(n,'ok')
    except Exception as e: print(n,e)
print('done')
