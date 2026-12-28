"""Screenshots of the local site with headless Chrome over CDP.

Used for the README images (home, details, mobile) and the design review boards.
Needs: pip install websocket-client. Build and serve the site first:
    python scripts/build_site.py
    python -m http.server 8000
Then: python scripts/screenshots.py   (images go to _shots/, which is not committed)
Set CHROME to the Chrome executable if it is not in the default Windows place.
"""
import base64, json, os, subprocess, sys, time, urllib.request, tempfile
import websocket
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(HERE,"..","_shots"); os.makedirs(OUT,exist_ok=True)
URL="http://localhost:8000/_site/"
CHROME=os.environ.get("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
UA=("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
proc=subprocess.Popen([CHROME,"--headless=new","--remote-debugging-port=9333",f"--user-data-dir={tempfile.mkdtemp(prefix='cdp-')}","--no-first-run","--hide-scrollbars","--lang=es-ES","about:blank"])
for _ in range(80):
    try: pag=next(o for o in json.load(urllib.request.urlopen("http://127.0.0.1:9333/json")) if o["type"]=="page"); break
    except Exception: time.sleep(0.25)
ws=websocket.create_connection(pag["webSocketDebuggerUrl"],max_size=None); n=0
def cdp(m,**p):
    global n; n+=1; ws.send(json.dumps({"id":n,"method":m,"params":p}))
    while True:
        r=json.loads(ws.recv())
        if r.get("id")==n:
            if "error" in r: raise RuntimeError(r["error"])
            return r.get("result",{})
def js(c): return cdp("Runtime.evaluate",expression=f"(async()=>{{{c}}})()",awaitPromise=True,returnByValue=True).get("result",{}).get("value")
def screen(mobile,scale=None):
    if mobile:
        cdp("Emulation.setDeviceMetricsOverride",width=375,height=812,deviceScaleFactor=2,mobile=True)
        cdp("Emulation.setTouchEmulationEnabled",enabled=True,maxTouchPoints=5); cdp("Emulation.setUserAgentOverride",userAgent=UA)
    else:
        cdp("Emulation.setDeviceMetricsOverride",width=1280,height=800,deviceScaleFactor=scale or 1,mobile=False)
        cdp("Emulation.setTouchEmulationEnabled",enabled=False); cdp("Emulation.setUserAgentOverride",userAgent="")
def open_(q="",store=None):
    cdp("Page.navigate",url=URL); time.sleep(1.5)
    js("localStorage.clear();"+"".join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k,v in (store or {}).items()))
    cdp("Page.navigate",url=URL+q); time.sleep(5)
def shot(name):
    time.sleep(1.2); open(os.path.join(OUT,name+".png"),"wb").write(base64.b64decode(cdp("Page.captureScreenshot",format="png")["data"])); print("ok",name)
cdp("Page.enable"); cdp("Runtime.enable"); cdp("Network.enable"); cdp("Network.setCacheDisabled",cacheDisabled=True)
cdp("Emulation.setTimezoneOverride",timezoneId="Europe/Madrid")
C=lambda sel:f"document.querySelector({json.dumps(sel)}).click(); await new Promise(r=>setTimeout(r,500));"
W={"welcome":"1","phone-notice":"1","language":"es"}
screen(False)
open_(store={"language":"es"}); shot("Escritorio-bienvenida")
open_(store=W); shot("Main")
open_("?country=Spain&country=Portugal",W); js(C('.multi[data-field="country"] .multi-button')); shot("Escritorio-filtro-pais")
open_("?band=HF&band=VHF",W); js(C('.multi[data-field="band"] .multi-button')); shot("Escritorio-filtro-bandas")
open_("?text=EA5TB",W); js(C(".show-map")+"await new Promise(r=>setTimeout(r,2500));"); shot("Escritorio-ficha")
open_("?text=EA5TB",W); js(C(".open-sheet")+"await new Promise(r=>setTimeout(r,2500));"); shot("Escritorio-ficha-detalle")
screen(True)
open_(store={"language":"es"}); shot("Movil-aviso")
for v,nm in (("both","Movil-mixta"),("map","Movil-mapa"),("list","Movil-lista")): open_(store={**W,"view":v}); shot(nm)
open_("?country=Spain",{**W,"view":"both"}); js(C("#show-filters")+C('.multi[data-field="country"] .multi-button')); shot("Movil-filtro-pais")
open_("?text=EA5TB",{**W,"view":"list"}); js(C(".open-sheet")+"await new Promise(r=>setTimeout(r,2500));"); shot("Movil-ficha")
E={**W,"language":"en"}; cdp("Emulation.setTimezoneOverride",timezoneId="Europe/London")
screen(False,1.5); open_(store=E); shot("home")
open_("?text=EA5TB",E); js(C(".open-sheet")+"await new Promise(r=>setTimeout(r,2500));"); shot("details")
screen(True); open_(store={**E,"view":"both"}); time.sleep(5); shot("mobile")
ws.close(); proc.terminate()
