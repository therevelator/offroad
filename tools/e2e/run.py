"""python3 tools/e2e/run.py <first|ride|mount|way|camp|nav|sights|slope|themes|places|tls> app.apk out"""
import json, math, os, re, subprocess, sys, time
from driver import App, FILES, PKG, adb, part, sh


def setup(a):
    """configurarea de la prima pornire, pas cu pas, cu proba de filmare"""
    a.start(); a.wait('Choose your language', 40); a.shot('limba')
    a.tap('^Română$'); a.tap('^Continuă$')
    a.check(bool(a.wait('^Permite$', 25)), 'configurarea: pasul cu permisiunile'); a.shot('setup-permisiuni'); a.tap('^Permite$', 2)
    # ferestrele de permisiuni vin la intervale neregulate pe un emulator lent; după ultima se trece singur mai departe
    allow, end = r'(?i)^(while using the app|allow|allow all)$', time.time() + 150
    while time.time() < end and not a.find('^Ce poate opri filmarea$'):
        if a.find(allow): a.tap(allow, 1)
        elif a.find('^Deschide setările$'):
            # uneori fereastra de locație a Androidului se închide singură („Group … LOCATION invalid”), fără să întrebe
            a.shot('permisiune-neintrebata'); a.say('Android nu a întrebat de toate permisiunile: se dau din adb')
            for p in ('ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION'): sh(f'pm grant {PKG} android.permission.{p}')
            a.stop(); a.start(); a.tap('^Permite$', 2, must=False)
        time.sleep(2)
    a.check(bool(a.find('^Ce poate opri filmarea$')), 'cu toate permisiunile date se trece singur mai departe')
    # pasul se ține minte: ieșită la jumătate, aplicația revine aici
    a.stop(); time.sleep(2); a.start(); a.check(bool(a.wait('^Ce poate opri filmarea$', 40)), 'închisă la jumătate, configurarea continuă de unde a rămas'); time.sleep(3)
    a.shot('setup-sistem'); a.say(a.texts()); a.scroll_to('^Mai departe( oricum)?$'); a.tap('^Mai departe( oricum)?$', 2)
    a.wait('^Cum vrei să filmeze$', 10); a.shot('setup-optiuni'); a.say(a.texts())
    a.check(not any(m['recordAudio'] for m in a.settings()['modes']), 'sunetul pornește oprit și se întreabă'); a.scroll_to('^Mai departe$'); a.tap('^Mai departe$', 2)
    a.check(bool(a.wait('^Filmează proba$', 15)), 'configurarea: proba'); time.sleep(6); a.tap('^Filmează proba$', 1); time.sleep(4); a.shot('setup-proba-merge')
    if int(sh('getprop ro.build.version.sdk')) < 30:
        # codorul video al emulatorului vechi nu dă imagine: proba spune că n-a mers, iar omul poate termina fără ea
        time.sleep(75); a.shot('setup-proba-fara-imagine')
        a.scroll_to('^(Termină fără probă|Se vede bine, gata)$'); a.tap('^(Termină fără probă|Se vede bine, gata)$', 3); time.sleep(3)
        a.check(bool(a.settings().get('setupDone')), 'configurarea se termină și fără probă'); a.stop(); sh(f'rm -f {FILES}/loop/*'); a.start(); return
    a.check(bool(a.wait('^Se vede bine, gata$', 70)), 'proba de 10 secunde a filmat și se vede'); time.sleep(3); a.shot('setup-proba'); a.say('probă', a.clips()); a.say(a.texts())
    a.check(any(x[1] > 100_000 for x in a.clips()), 'clipul probei e în buclă'); a.scroll_to('^Se vede bine, gata$'); a.tap('^Se vede bine, gata$', 3)
    a.check(bool(a.settings().get('setupDone')), 'configurarea s-a terminat')
    # clipul probei nu încurcă testele care numără clipurile
    a.stop(); sh(f'rm -f {FILES}/loop/*'); a.start()


def home(a):
    """ecranul principal, fără cartela de nivel peste el"""
    ok = a.wait('^Traseu$', 40); time.sleep(4); a.tap('^Închide$', must=False, sec=2); return bool(ok)


def places_button(a):
    """derulează până la butonul „Locuri (n)”; partea care se mișcă e scundă, deci cu pași mici"""
    w, h = a.d.window_size()
    for _ in range(12):
        n = a.find(r'^Locuri \(\d+\)$')
        if n and n['b'][3] < h * .86 and n['b'][3] - n['b'][1] > 20: return n
        sh(f'input swipe {w//2} {int(h*.85)} {w//2} {int(h*.79)} 500'); time.sleep(.5)


def track(a):
    """pornește un traseu; nivela de la pornire se închide"""
    a.tap('^Traseu$'); time.sleep(3); a.tap('^Închide$', must=False, sec=2)


def first_run(a):
    setup(a)
    a.check(home(a), 'aplicația se deschide direct pe ecranul principal'); time.sleep(6)
    a.shot('acasa'); a.say(a.texts())
    a.check(not a.clips(), 'la deschidere nu se înregistrează nimic')
    a.check(bool(a.find('^Meniu$')) and not a.find('Ieși din Offroad'), 'sus e Meniu, nu Ieși')
    lv = a.settings().get('live', {}); a.check(not lv.get('enabled') and not lv.get('tunnel'), 'la instalare nouă Live și linkul public sunt oprite')


def line(s):
    """polyline cu 6 zecimale, cum o dă Valhalla"""
    out, i, v = [], 0, [0, 0]
    while i < len(s):
        for k in (0, 1):
            r = shift = 0
            while True:
                b = ord(s[i]) - 63; i += 1; r |= (b & 31) << shift; shift += 5
                if b < 32: break
            v[k] += ~(r >> 1) if r & 1 else r >> 1
        out.append((v[0] / 1e6, v[1] / 1e6))
    return out


def ride(a):
    """două trasee cu filmare, meniul, lista de trasee, aplicația închisă pe drum"""
    seen = a.texts()
    size = lambda: sum(x[1] for x in a.clips())
    def go(name):
        n0 = size(); track(a); a.gps.kmh = 40; time.sleep(25); a.shot(name); seen.extend(a.texts())
        a.check(bool(a.find('^Stop$')), f'{name}: traseul e pornit')
        a.check(size() > n0 and all(x[0].startswith('OffRoad_') for x in a.clips()), f'{name}: filmează, cu OffRoad_ în nume')
    def finish(name):
        a.gps.kmh = 0; a.tap('^Stop$'); time.sleep(2); a.tap('(?i)^stop$'); time.sleep(20); a.shot(f'{name}-rezumat'); a.say(a.texts()); seen.extend(a.texts())
        a.back(); time.sleep(3); n0 = size(); time.sleep(12); a.shot(f'{name}-dupa')
        a.check(size() == n0, f'{name}: după Stop nu mai filmează')
        a.check(home(a), f'{name}: după Stop rămâne pe ecranul principal, gata de alt traseu')
    go('traseu-1')
    a.tap('^Meniu$'); time.sleep(3); a.shot('meniu'); menu = a.texts(); a.say(menu)
    w, h = a.d.window_size()
    for _ in range(5): sh(f'input swipe {w//2} {int(h*.75)} {w//2} {int(h*.35)} 300'); time.sleep(.8); menu += a.texts()
    a.shot('meniu-jos'); seen.extend(menu)
    a.check('Trasee și clipuri' in menu, 'meniul are Trasee și clipuri')
    road = [t for t in menu if t in ('Panou de bord', 'Semne de circulație', 'Viteză, limite și semne', 'Parcare', 'Supraveghere', 'Scor șofer', 'Gropi')]
    a.check(not road, f'meniul nu are pagini de dashcam {road}')
    a.back(); time.sleep(3); a.check(bool(a.wait('^Stop$', 10)), 'Înapoi din meniu duce la traseul în curs')
    finish('traseu-1')
    a.tap('^Meniu$'); a.tap('^Trasee și clipuri$'); time.sleep(4); a.shot('trasee-si-clipuri'); a.say(a.texts()); seen.extend(a.texts())
    a.back(); a.back(); home(a)
    a.gps.hdg = 90; go('traseu-2')
    # aplicația închisă pe drum: traseul rămâne deschis
    a.stop(); time.sleep(2); a.start(); a.check(bool(a.wait('^Stop$', 40)), 'după o închidere forțată traseul e tot deschis')
    a.gps.kmh = 40; time.sleep(12); finish('traseu-2')
    a.back(); time.sleep(3); a.check(PKG not in sh('dumpsys activity activities | grep -m1 -i ResumedActivity'), 'fără traseu, Înapoi iese din aplicație')
    a.start(); time.sleep(4)
    old = sorted({t for t in seen if re.search(r'IronGate Drive|(?i:parcare|motocicl)', t)}); a.check(not old, f'niciun text rămas din DashCam {old}')


def press_zero(a):
    """„Pune la zero” de pe cartela de nivel, nu cel de pe ecranul din spatele ei: ordinea lor în listă diferă de la o rulare la alta"""
    all = a.nodes(); shut = a.find('^Închide$', all)
    hit = [n for n in all if n['text'] == 'Pune la zero' and shut and abs(n['b'][1] + n['b'][3] - shut['b'][1] - shut['b'][3]) < 60]
    if not a.check(bool(hit), 'cartela de nivel are butonul Pune la zero'): return
    b = hit[0]['b']; x, y = (b[0] + b[2]) // 2, (b[1] + b[3]) // 2; sh(f'input swipe {x} {y} {x} {y} 90')


def tilt_alert(a):
    """mașina se lasă încet pe o parte, peste unghiul de alertă: ecran roșu, fără sunet din start"""
    lean = lambda deg: adb('emu', 'sensor', 'set', 'acceleration', f'{9.81 * math.sin(math.radians(deg)):.2f}:{9.81 * math.cos(math.radians(deg)):.2f}:0')
    o = a.settings()['offroad']
    a.check(o.get('tiltAlerts') is not False and not o.get('tiltSound'), 'ecranul roșu pornit, sunetul oprit de la început')
    # senzorii simulați sar fără ca giroscopul să simtă rotirea: filtrul crede accelerometrul abia după 20 s
    time.sleep(25)
    a.tap('^Pune la zero$', must=False); a.wait('^Orizont drept$', 60); a.shot('nivel'); press_zero(a); time.sleep(3); a.tap('^Închide$', must=False, sec=2)
    a.check(bool(a.settings()['offroad'].get('zero')), 'înclinometrul e pus la zero')
    for d in range(4, 37, 4): lean(d); time.sleep(1.5)
    time.sleep(25)
    a.check(bool(a.wait('^PERICOL DE RĂSTURNARE$', 25)), 'peste unghiul ales apare alerta')
    for i in range(4): a.shot(f'ecran-rosu-{i}'); time.sleep(.3)
    a.say(a.texts()); a.tap('^Oprește avertizarea acum$'); time.sleep(2); a.shot('ecran-rosu-oprit')
    a.check(not a.find('^Oprește avertizarea acum$') and a.settings()['offroad'].get('tiltAlerts') is not False, 'se oprește doar acum, setarea rămâne pornită')
    for d in range(32, -1, -4): lean(d); time.sleep(.6)
    time.sleep(20)
    # repornită pe loc, fără zero nou: avertizarea trebuie să meargă, și peste harta mare
    a.stop(); a.start(); time.sleep(30); a.tap('^Închide$', must=False, sec=2)
    a.tap('^Camera pe tot ecranul$'); time.sleep(4)
    for d in range(4, 37, 4): lean(d); time.sleep(1.5)
    a.check(bool(a.wait('^PERICOL DE RĂSTURNARE$', 45)), 'după repornire, pe loc: alerta apare și peste camera mare'); a.shot('pericol-camera')
    a.tap('^Harta pe tot ecranul$'); time.sleep(5); a.check(bool(a.find('^PERICOL DE RĂSTURNARE$')), 'alerta apare și peste harta mare'); a.shot('pericol-harta')
    a.back(); time.sleep(2)
    if a.find('^Fă o poză$') and not a.find('^Setări$'): a.back()
    for d in range(32, -1, -4): lean(d); time.sleep(.6)
    a.scroll_to('^Alarmă oprită$')
    time.sleep(3); n = a.wait('^Alarmă oprită$', 5)
    if n: a.tap('^Alarmă oprită$', must=False); time.sleep(1); a.check(a.settings()['offroad'].get('tiltSound') is True, 'butonul pornește sunetul'); a.shot('alarma-pornita')


def in_mount(a, on):
    """butonul „Telefon în suport”, mai jos pe ecranul Offroad"""
    a.tap('^Închide$', must=False, sec=2); a.scroll_to('^Telefon în suport$'); a.tap('^Telefon în suport$')
    w, h = a.d.window_size()
    for _ in range(3): sh(f'input swipe {w//2} {int(h*.62)} {w//2} {int(h*.85)} 250'); time.sleep(.5)
    a.check(a.settings()['offroad'].get('phoneIn') == ('mount' if on else 'free'), f'telefon {"în suport" if on else "liber"}')


def mount(a):
    """portret și landscape alese de om, pe traseu și cu telefonul liber, harta mare, întoarcerea, alerta de răsturnare"""
    track(a)
    a.shot('offroad-1'); a.gps.kmh = 12; time.sleep(20); a.shot('offroad-mers'); a.say(a.texts())
    a.land(True); a.shot('offroad-traseu-landscape'); a.land(False); in_mount(a, False)
    a.land(True); time.sleep(2); a.shot('offroad-landscape'); a.say(a.texts()); a.land(False); time.sleep(3); a.shot('offroad-portret')
    # un colț de drum, ca întoarcerea să aibă ce urma; fără cartela de nivel, ascunsă din mers
    a.gps.kmh = 40; time.sleep(25); a.gps.hdg = 90; time.sleep(25)
    # camera e în busolă: butonul din colț deschide imaginea, iar de acolo harta
    a.tap('^Camera pe tot ecranul$'); time.sleep(2); a.tap('^Harta pe tot ecranul$'); time.sleep(10); a.shot('harta-mare-portret'); a.say(a.texts())
    a.land(True); time.sleep(5); a.shot('harta-mare-landscape'); a.say(a.texts()); a.land(False)
    a.tap('^Drumul înapoi$'); a.gps.hdg = 270; a.gps.kmh = 20; time.sleep(10); a.shot('harta-mare-intoarcere-portret'); a.say(a.texts())
    a.check(bool(a.find('până la start')), 'harta mare arată drumul înapoi')
    w, h = a.d.window_size(); n = a.find('^Oprește$')
    a.check(bool(n) and n['b'][1] > h * .7, 'săgeata și Oprește stau jos')
    a.land(True); time.sleep(5); a.shot('harta-mare-intoarcere-landscape'); a.say(a.texts())
    w, h = a.d.window_size(); n = a.find('^Busolă: ')
    a.check(bool(n) and n['b'][3] <= h and n['b'][1] > h * .6, 'busola-bandă încape jos în landscape')
    a.land(False); a.tap('^Oprește$'); a.back(); time.sleep(2); a.back(); time.sleep(2); a.shot('offroad-dupa-harta')
    a.check(bool(a.find('^Stop$')), 'Înapoi din harta mare duce la ecranul Offroad'); a.gps.kmh = 0
    in_mount(a, True)
    # alegerea din Setări, cum o face omul, și ținută minte după repornire
    a.tap('^Setări$'); a.scroll_to('^Landscape întors$', 10); a.shot('orientarea'); a.tap('^Landscape întors$'); time.sleep(3); a.shot('landscape-intors')
    w, h = a.d.window_size(); a.check(w > h and a.settings().get('orientation') == 'flipped', 'Landscape întors din Setări')
    a.stop(); a.start(); time.sleep(8); w, h = a.d.window_size(); a.check(w > h, 'orientarea se păstrează după repornire'); a.shot('landscape-repornit')
    sh(f'am start -a android.intent.action.VIEW -d overland://screen/portrait {PKG}'); time.sleep(4); home(a)
    tilt_alert(a)


def way(a):
    """drumul înapoi cu busola, camera și harta 3D; munte, ca să se vadă relieful"""
    a.gps.lat, a.gps.lon = 45.4130, 25.5350; a.gps.hdg = 0; a.gps.kmh = 0; time.sleep(4)
    both = lambda n, wait=3: (time.sleep(wait), a.shot(f'{n}-portret'), a.say(a.texts()), a.land(True), time.sleep(wait), a.shot(f'{n}-landscape'), a.land(False), time.sleep(2))
    track(a); in_mount(a, False)
    a.gps.kmh = 40; time.sleep(25); a.gps.hdg = 90; time.sleep(20); a.shot('offroad')
    a.tap('^Întoarcere$'); a.gps.hdg = 270; a.gps.kmh = 25; time.sleep(5); both('offroad-busola', 1)
    a.tap('^Camera pe tot ecranul$'); both('offroad-camera', 2)
    a.check(bool(a.find('^Fă o poză$')) and bool(a.find('^Busolă: ')), 'camera pe tot ecranul are butoane și busolă')
    a.tap('^Harta pe tot ecranul$'); both('offroad-harta-3d', 8)
    a.tap('^Arată camera$'); time.sleep(3); a.shot('offroad-camera-din-harta'); a.check(bool(a.find('^Fă o poză$')), 'din hartă se trece la cameră')
    a.back(); time.sleep(2); a.check(bool(a.find('^Stop$')), 'Înapoi duce la ecranul Offroad'); a.shot('offroad-la-loc')


def camp(a):
    """noaptea la cort: Stop, aplicația închisă, dimineața înapoi pe traseul salvat, de la jumătatea lui"""
    a.gps.lat, a.gps.lon = 45.4130, 25.5350; a.gps.hdg = 0; a.gps.kmh = 0; time.sleep(4)
    size = lambda: sum(x[1] for x in a.clips())
    close_level = lambda: a.tap('^Închide$', must=False, sec=3)
    track(a)
    a.gps.kmh = 40; time.sleep(30); a.gps.hdg = 90; time.sleep(30); a.gps.kmh = 0; time.sleep(4); close_level()
    a.check(not a.find('^Pauză$'), 'nu mai există pauză')
    a.tap('^Stop$'); time.sleep(2); a.shot('intrebare'); a.tap('(?i)^Stop$'); time.sleep(20); a.shot('rezumat'); a.say(a.texts())
    a.check(bool(a.wait('^Întoarce-te pe traseu$', 15)), 'rezumatul are butonul de întoarcere')
    a.land(True); a.land(False)
    n0 = size(); time.sleep(12); a.check(size() == n0, 'după Stop nu filmează')
    # noaptea: aplicația închisă de tot; dimineața telefonul e la jumătatea traseului
    a.stop(); time.sleep(4); a.gps.hdg = 270; a.gps.kmh = 40; time.sleep(18); a.gps.kmh = 0
    a.start(); time.sleep(15); a.shot('dimineata')
    a.check(bool(a.wait('^Traseu$', 20)), 'dimineața nimic nu e pornit')
    close_level()
    a.tap('^Întoarcere$'); time.sleep(6); a.shot('alege-traseul'); a.say(a.texts())
    a.check(bool(a.find('ești pe el|de tine')), 'traseul salvat apare cu distanța până la el')
    a.tap('ești pe el|de tine'); a.gps.kmh = 25; time.sleep(8); a.shot('inapoi-de-la-jumatate'); a.say(a.texts())
    a.check(bool(a.wait('până la start', 10)), 'întoarcerea pornește de la jumătatea traseului salvat')
    # aplicația închisă în plină întoarcere
    a.stop(); time.sleep(3); a.start(); time.sleep(15); a.shot('intoarcere-dupa-repornire'); a.say(a.texts())
    a.check(bool(a.wait('până la start', 20)), 'drumul înapoi continuă după repornire')
    a.gps.kmh = 0


def navigate(a):
    """descarcă rutele, caută vf. Leaota, alege drumul, merge pe el, iese de pe el; trasee marcate"""
    sample = json.load(open(os.path.join(os.path.dirname(__file__), '../nav-app/sample.json')))
    road = line(json.loads(sample['route'])['trip']['legs'][0]['shape'])
    walk = line(json.loads(sample['walk'])['trip']['legs'][0]['shape'])
    a.gps.lat, a.gps.lon = road[0]; a.gps.alt = 700; a.gps.kmh = 0; time.sleep(5)
    both = lambda n, wait=2: (time.sleep(wait), a.shot(f'{n}-portret'), a.say(a.texts()), a.land(True), time.sleep(wait), a.shot(f'{n}-landscape'), a.land(False), time.sleep(1))
    field = lambda: next((n for n in a.nodes() if 'EditText' in (n['cls'] or '')), None)
    def write(q):
        n = a.wait('^Caută', 5) or field(); sh(f"input tap {(n['b'][0] + n['b'][2]) // 2} {(n['b'][1] + n['b'][3]) // 2}"); time.sleep(2)
        sh('input text ' + q.replace(' ', '%s'))
        # pe un emulator lent literele vin pe rând; căutarea contează abia pe textul întreg
        a.wait('^' + re.escape(q) + '$', 60); time.sleep(4)
    a.tap('^Navigație$'); time.sleep(3); a.shot('fara-fisier'); a.say(a.texts())
    a.tap('^Descarcă$'); time.sleep(5); a.shot('descarcare')
    if not a.check(bool(a.wait('^Trasee marcate$', 400)), 'fișierul de navigație se descarcă'): a.say(a.texts()); return
    a.say(sh(f'ls -la {FILES}/offroad-map')); a.shot('cautare')
    # o adresă întreagă: numărul casei nu e pe hartă și nu are voie să golească lista
    write('bd Unirii nr 10 Bucuresti'); a.shot('cautare-adresa'); a.say(a.texts())
    a.check(bool(a.find('Bulevardul Unirii')), 'găsește strada dintr-o adresă cu număr'); a.check(bool(a.find('Bulevardul Unirii 10|numere de case|nu e pe hartă')), 'găsește numărul casei sau spune că nu îl are')
    sh('input keyevent KEYCODE_MOVE_END ' + 'KEYCODE_DEL ' * 30); time.sleep(2)
    write('vf Leaota'); a.shot('cautare-leaota'); a.say(a.texts())
    a.check(bool(a.find(r'2\.?133')), 'găsește vf. Leaota, 2133 m'); a.land(True); time.sleep(2); a.shot('cautare-landscape'); a.land(False)
    a.tap(', Leaota, Vârf'); t0 = time.time(); ok = a.wait('^Recomandat$', 90); a.say(f'rutele în {time.time() - t0:.0f} s')
    a.check(bool(ok), 'calculează drumurile'); time.sleep(6); both('alegere')
    a.say(sh(f'ls -la {FILES}/offroad-map; du -sm {FILES}/offroad-map'))
    a.check(bool(a.find('^Cu mașina, apoi pe jos$')), 'recomandă mașina, apoi pe jos')
    n = a.scroll_to('^Pornește navigația$', 6); a.check(bool(n), 'are butonul de pornire'); a.tap('^Pornește navigația$'); time.sleep(3)
    a.check(bool(a.find('până la Leaota')), 'navigația pornește'); a.gps.path = road[1:]; a.gps.kmh = 30; both('mers', 25)
    a.check(bool(a.wait('DJ725|DN72A', 60)), 'spune virajul următor'); a.shot('viraj'); a.tap('^Arată harta în busolă$'); time.sleep(3); a.tap('^Harta pe tot ecranul$'); both('mers-harta', 8); a.back(); time.sleep(2)
    time.sleep(20); a.shot('dupa-viraj'); a.say(a.texts())
    said = lambda texts: {m[1] for t in texts if (m := re.match(r'[\d.,]+ k?m: (.+)', t))}; old = said(a.texts())
    # ieșit de pe drum: trebuie alt drum, nu cel vechi
    a.gps.path = None; a.gps.hdg = 200; a.gps.kmh = 60; seen = []
    for _ in range(25): seen += a.texts(); time.sleep(1)
    a.shot('iesit'); a.say(sorted(set(seen))); a.say('înainte', old, 'după', said(seen)); a.check(bool(old and said(seen) - old), 'ieșit de pe rută, primește alte indicații'); a.gps.kmh = 0
    # capătul drumului, apoi poteca
    a.tap('^Oprește navigația$'); time.sleep(2); a.check(not a.find('până la Leaota'), 'navigația se oprește')
    a.gps.lat, a.gps.lon = road[-12]; time.sleep(5)
    a.tap('^Navigație$'); time.sleep(4); a.shot('cautare-a-doua'); write('vf Leaota'); a.tap(', Leaota, Vârf'); a.wait('^Recomandat$', 60); time.sleep(4); a.shot('aproape'); a.say(a.texts())
    a.back(); time.sleep(1); a.check(bool(a.find('^Trasee marcate$')), 'Înapoi duce la căutare'); a.tap('^Trasee marcate$'); time.sleep(3); a.shot('trasee'); a.say(a.texts())
    a.tap('Vârful Leaota', 40); a.check(bool(a.wait('^Recomandat$', 60)), 'drumul până la traseul marcat'); time.sleep(5); a.shot('traseu-marcat'); a.say(a.texts()); a.back()
    if not a.find('^Meniu$'): a.back(); time.sleep(1)
    a.check(bool(a.find('^Meniu$')), 'Înapoi închide căutarea')


def sights(a):
    """vârfurile pe imaginea camerei pornind fără fișierul lor, ca la prima folosire; apoi marca și modelul mașinii"""
    field = lambda: next((n for n in a.nodes() if 'EditText' in (n['cls'] or '')), None)
    car = lambda: a.settings()['offroad'].get('vehicle', {})
    # pe Leaota, mergând încet: vârful Omu și refugiile sunt în jur
    a.gps.lat, a.gps.lon, a.gps.alt, a.gps.kmh = 45.3170, 25.3060, 2050, 8
    time.sleep(5); track(a); time.sleep(6); a.shot('offroad'); a.say(a.texts())
    a.tap('^Camera pe tot ecranul$'); a.check(bool(a.wait('au nevoie de fișierul de navigație', 15)), 'camera spune că lipsește fișierul cu vârfuri'); a.shot('fara-fisier')
    a.check(bool(a.find('^Arată vârfurile și reperele$')), 'fără fișier, butonul e stins'); a.tap('^Arată vârfurile și reperele$')
    a.check(bool(a.wait('^Navigație, România$', 8)), 'butonul duce la descărcare'); a.shot('descarcare'); a.back(); time.sleep(1)
    a.back(); time.sleep(2); a.tap('^Vârfuri pe imaginea camerei$'); a.check(bool(a.wait('^Navigație, România$', 8)), 'butonul de lângă busolă duce la descărcare')
    a.tap('^Descarcă$'); ok = a.wait('^Deschide camera pe tot ecranul$', 400)
    if not a.check(bool(ok), 'fișierul se descarcă'): a.shot('descarcare-esuata'); a.say(a.texts()); return
    a.shot('descarcat'); a.scroll_to('^Deschide camera pe tot ecranul$', 4); a.tap('^Deschide camera pe tot ecranul$')
    a.check(bool(a.wait('^Ascunde vârfurile și reperele$', 10)), 'cu fișierul, butonul e aprins')
    seen = []
    for hdg in range(0, 360, 45):
        a.gps.hdg = hdg; time.sleep(6); seen += [t for t in a.texts() if re.search(r' m · [\d.,]+ k?m$', t)]
        a.shot(f'varfuri-{hdg}')
        if len(set(seen)) > 2: break
    a.say(sorted(set(seen))); a.check(bool(seen), 'numele vârfurilor apar peste imagine'); a.land(True); time.sleep(3); a.shot('varfuri-landscape'); a.land(False); time.sleep(2)
    # aceleași vârfuri la orizontul hărții 3D
    a.tap('^Harta pe tot ecranul$|^Harta mică$', must=False); time.sleep(12); on = lambda: [t for t in a.texts() if re.search(r' m · [\d.,]+ k?m$', t)]
    a.check(bool(a.find('^Ascunde vârfurile$')), 'harta 3D are butonul de vârfuri')
    # prima apăsare le ascunde și închide oferta de descărcare, sub care nu s-ar vedea
    a.tap('^Ascunde vârfurile$'); time.sleep(1); a.tap('^Arată vârfurile$'); time.sleep(4); a.shot('harta-varfuri'); a.say(on()); a.check(bool(on()), 'vârfurile apar la orizontul hărții')
    a.land(True); time.sleep(6); a.shot('harta-varfuri-landscape'); a.say(on()); a.land(False); time.sleep(3)
    a.tap('^Ascunde vârfurile$'); time.sleep(2); a.check(not on(), 'butonul le ascunde'); a.tap('^Arată vârfurile$'); time.sleep(2); a.check(bool(on()), 'butonul le arată la loc'); a.back(); time.sleep(2)
    if a.find('^Ascunde vârfurile și reperele$'): a.back(); time.sleep(2)
    a.gps.kmh = 0
    # marca, apoi modelul
    a.tap('^Alege mașina$'); a.check(bool(a.wait('^Marca$', 8)), 'lista mărcilor e deschisă'); a.shot('marci')
    a.tap('^Dacia$'); time.sleep(2); a.shot('modele'); a.scroll_to('^Spring$', 6); a.tap('^Spring$'); time.sleep(2); a.shot('masina-aleasa')
    a.check(car().get('id') == 'dacia-spring', 'modelul ales se salvează')
    # un model care nu e în listă
    a.tap('^Schimbă mașina$'); time.sleep(1); n = field(); sh(f"input tap {(n['b'][0] + n['b'][2]) // 2} {(n['b'][1] + n['b'][3]) // 2}"); time.sleep(2); sh('input text Rover%s75'); time.sleep(2); a.shot('model-scris')
    a.scroll_to('^Alt model: îl scriu eu$', 4); a.tap('^Alt model: îl scriu eu$'); time.sleep(2); a.scroll_to('^Sedan$', 6); a.tap('^Sedan$'); time.sleep(2); a.shot('masina-scrisa')
    a.check(car().get('id') == 'any-sedan' and car().get('name') == 'Rover 75', 'modelul scris de mână se salvează')
    a.back(); time.sleep(1); a.shot('offroad-masina'); a.land(True); time.sleep(2); a.shot('offroad-masina-landscape'); a.land(False)
    # desenele pe ecranul adevărat: lista modelelor Dacia și Duster-ul pe înclinometre
    a.put(lambda s: s['offroad'].update(vehicle={'id': 'dacia-duster-2', 'color': 'orange', 'drive': '4x4'})); home(a); a.shot('duster')
    a.tap('^Schimbă mașina$|Duster'); time.sleep(3); a.shot('duster-ales'); a.back(); time.sleep(1)


def slope(a):
    """„4x4 recomandat”: aceeași urcare de 18% fără hartă (prag 20%) și cu harta descărcată (drum de pământ, prag 15%)"""
    def climb(percent):
        # un drum de pământ drept, de 775 m, din drum.pmtiles (bucată din harta României)
        a.gps.kmh = 0; a.gps.lat, a.gps.lon, a.gps.hdg, a.gps.alt, a.gps.slope = 45.65438, 25.47400, -57.4, 700.0, 0
        time.sleep(8); track(a)
        a.gps.kmh = 12; time.sleep(25); a.gps.slope = percent; seen = []
        for _ in range(14):
            seen += [t for t in a.texts() if '4x4 recomandat' in t]; time.sleep(1)
            if seen: break
        time.sleep(1); a.say(percent, seen[:2]); return seen[0] if seen else ''
    def again(fn=lambda s: None):
        a.gps.kmh = 0; a.gps.slope = 0
        a.stop(); sh(f'rm -f {FILES}/offroad/current.csv'); a.put(fn); home(a)
    got = climb(18); a.shot('panta-18-fara-harta'); a.check(not got, 'fără hartă, 18% nu dă mesaj')
    again(); got = climb(24); a.shot('panta-24-fara-harta'); a.check('urcare de 2' in got and 'drum' not in got, 'fără hartă, 24% dă „4x4 recomandat”')
    own = sh(f'stat -c %U:%G {FILES}').strip(); d = f'{FILES}/offroad-map'; size = os.path.getsize('tools/e2e/drum.pmtiles')
    sh(f'mkdir -p {d}'); adb('push', 'tools/e2e/drum.pmtiles', f'{d}/romania-proba.pmtiles')
    open('/tmp/state.json', 'w').write(json.dumps({'file': {'version': 'proba', 'bytes': size}})); adb('push', '/tmp/state.json', f'{d}/state.json')
    sh(f'chown -R {own} {d}; chmod 700 {d}; restorecon -R {d}')
    again(); got = climb(18); a.shot('panta-18-pamant'); a.land(True); a.shot('panta-18-pamant-landscape'); a.land(False)
    a.check('urcare de 1' in got and 'drum de pământ' in got, 'pe drum de pământ din hartă, 18% dă mesajul')
    a.gps.slope = 0; time.sleep(45); a.shot('dupa-panta'); a.check(not a.find('4x4 recomandat'), 'după pantă mesajul dispare')
    again(lambda s: s['offroad'].update(fourByFour=False)); got = climb(24); a.check(not got, 'oprit din setări, tace')
    a.tap('^Meniu$'); a.scroll_to('^Offroad$', 14); a.tap('^Offroad$'); time.sleep(2); a.scroll_to('^Anunță când e recomandat 4x4$', 10); a.shot('setarea')
    # același drum, cu GPS-ul 4 m alături: linia și mașina trebuie să stea pe el
    a.back(); again(); a.gps.lat, a.gps.lon = 45.65438 + 3.03e-5, 25.47400 + 2.77e-5; time.sleep(6)
    track(a); a.gps.kmh = 25; time.sleep(50); a.tap('^Arată harta în busolă$'); time.sleep(3); a.tap('^Harta pe tot ecranul$'); time.sleep(8); a.shot('linia-pe-drum-3d')
    a.tap('^Harta plată$'); time.sleep(3)
    for _ in range(3): a.tap('^Apropie$', must=False); time.sleep(1)
    time.sleep(3); a.shot('linia-pe-drum-2d'); a.land(True); a.shot('linia-pe-drum-landscape'); a.land(False)
    a.gps.kmh = 0; a.gps.slope = None


def old_roots(a):
    """rădăcinile de certificate din Android 7.0 în locul celor din emulator: serverele Let's Encrypt trebuie să meargă
    doar cu cele puse în aplicație (dashcam_roots.crt). Emulatorul Android 7 nu pornește pe GitHub."""
    d = '/tmp/a7roots'; os.makedirs(d, exist_ok=True)
    subprocess.run(f'curl -fsSL https://android.googlesource.com/platform/system/ca-certificates/+archive/refs/tags/android-7.0.0_r1/files.tar.gz | tar xz -C {d}', shell=True, check=True)
    adb('push', d, '/data/local/tmp/'); store = '/system/etc/security/cacerts'
    a.say(sh(f'mount -t tmpfs tmpfs {store} && cp /data/local/tmp/a7roots/* {store}/ && chmod 755 {store} && chmod 644 {store}/* && chcon -R u:object_r:system_file:s0 {store}; ls {store} | wc -l'))
    first_run(a)


THEMES = {'avionics': 'Avionics', 'rugged': 'Rough & Rugged', 'sunlight': 'Sunlight', 'nightVision': 'Night Vision', 'slate': 'Overland'}


def themes(a):
    """fiecare temă aleasă de om din Setări: portret și landscape, cu traseu pornit, apoi ținută minte după repornire"""
    track(a); a.gps.kmh = 12; time.sleep(15)
    for id, name in THEMES.items():
        a.tap('^Setări$'); time.sleep(1); a.scroll_to(rf'^{name}\. ')
        if id == 'avionics': a.shot('alegerea-temei')
        a.tap(rf'^{name}\. ', 2); a.check(a.settings()['offroad'].get('theme') == id, f'tema {name} e aleasă')
        a.back(); time.sleep(2); a.check(bool(a.find('^Stop$')), f'{name}: ecranul principal, cu traseul pornit'); a.shot(f'{id}-portret')
        a.land(True); time.sleep(3); a.shot(f'{id}-landscape')
        w, h = a.d.window_size(); n = a.find('^Setări$'); a.check(bool(n) and n['b'][2] <= w and n['b'][3] <= h, f'{name}: butoanele încap în landscape')
        a.land(False); time.sleep(2)
        if id in ('rugged', 'nightVision'): a.tap('^Camera pe tot ecranul$'); time.sleep(3); a.shot(f'{id}-camera-mare'); a.back(); time.sleep(2)
    a.tap('^Setări$'); time.sleep(1); a.scroll_to(r'^Avionics\. '); a.tap(r'^Avionics\. ', 2); a.stop(); a.start(); time.sleep(8)
    a.check(a.settings()['offroad'].get('theme') == 'avionics', 'tema se păstrează după repornire'); a.shot('avionics-repornit')
    # comutatorul L ⇄ P: sus și în grilă, lângă „Telefon în suport”, amândouă la vedere fără derulare
    size = lambda: a.d.window_size()
    def flip(to):
        n = [x for x in a.nodes() if x['desc'] == f'Întoarce ecranul pe {to}']; w, h = size()
        a.check(len(n) == 2 and all(x['b'][3] <= h * .93 for x in n), f'comutatorul pe {to} e sus și lângă Telefon în suport ({[x["b"] for x in n]})')
        m = a.find('^Telefon în suport$'); a.check(bool(m) and m['b'][3] <= h * .93, 'Telefon în suport se vede fără derulare')
        return n
    a.tap('^Pune la zero$', must=False); a.wait('^Orizont drept$', 60); press_zero(a); time.sleep(3); a.tap('^Închide$', must=False, sec=2)  # fără mesajul care împinge butoanele
    n = flip('landscape'); a.tap('^Întoarce ecranul pe landscape$'); time.sleep(3); w, h = size(); a.check(w > h, 'comutatorul întoarce pe landscape'); a.shot('comutator-landscape')
    a.stop(); a.start(); time.sleep(8); w, h = size(); a.check(w > h, 'landscape se păstrează după repornire')
    flip('portret'); a.tap('^Întoarce ecranul pe portret$'); time.sleep(3); w, h = size(); a.check(h > w, 'comutatorul întoarce pe portret')


def tilt(a):
    """ruliu și tangaj: la vedere pe busolă, pe harta mare și pe cameră; mutate cu apăsare lungă; totul ținut minte după repornire"""
    track(a); a.gps.kmh = 12; time.sleep(12); a.shot('busola-portret'); a.say(a.texts())
    G = ('Ruliu', 'Tangaj'); box = lambda l: max((n['b'] for n in a.nodes() if l in (n['text'], n['desc'])), key=lambda b: (b[2] - b[0]) * (b[3] - b[1]), default=None)  # cadranul, nu eticheta din el
    seen = lambda where: a.check(all(box(l) for l in G), f'{where}: ruliu și tangaj sunt la vedere')
    pos = lambda: a.settings()['offroad'].get('tiltPos') or {}
    def drag(l, fx, fy, screen, side='portrait'):
        b = box(l); w, h = a.d.window_size()
        if not b: return a.check(False, f'{screen}: nu găsesc {l}')
        x, y = (b[0] + b[2]) // 2, (b[1] + b[3]) // 2; tx, ty = int(w * fx), int(h * fy)
        sh(f'input swipe {x} {y} {tx} {ty} 200'); time.sleep(1)
        a.check(l_key(l) not in pos().get(screen, {}).get(side, {}), f'{screen}: un tras scurt nu mută {l}')
        sh(f'input draganddrop {x} {y} {tx} {ty} 1500'); time.sleep(1.5); n = box(l)
        a.check(bool(n) and abs((n[0] + n[2]) / 2 - tx) < w * .06 and abs((n[1] + n[3]) / 2 - ty) < h * .06, f'{screen}: {l} stă unde l-am dus ({n}, cerut {tx},{ty})')
        a.check(l_key(l) in pos().get(screen, {}).get(side, {}), f'{screen}: locul lui {l} e salvat')
    l_key = lambda l: 'roll' if l == 'Ruliu' else 'pitch'
    def again(name):
        was = {l: box(l) for l in G}; a.stop(); a.start(); time.sleep(12); a.tap('^Închide$', must=False, sec=2)
        now = {l: box(l) for l in G}
        a.check(all(was[l] and now[l] and max(abs(p - q) for p, q in zip(was[l], now[l])) < 6 for l in G), f'{name}: după repornire sunt în același loc ({was} / {now})'); a.shot(f'{name}-repornit')
    seen('busola'); a.check(not a.find('^Altitudine$'), 'terenul și drumul nu mai sunt pe ecranul principal')
    # locul care se derulează e scund: pași mici
    w, h = a.d.window_size()
    for _ in range(12):
        n = a.find('^Teren și drum$')
        if n and n['b'][3] < h * .86 and n['b'][3] - n['b'][1] > 60: break
        sh(f'input swipe {w//2} {int(h*.85)} {w//2} {int(h*.79)} 500'); time.sleep(.5)
    a.tap('^Teren și drum$'); time.sleep(1.5); a.shot('teren-si-drum'); a.check(bool(a.find('^Altitudine$')), 'panoul Teren și drum arată altitudinea'); a.back(); time.sleep(1)
    drag('Tangaj', .5, .3, 'compass'); a.shot('busola-mutat'); again('busola')
    a.land(True); time.sleep(2); seen('busola landscape'); a.shot('busola-landscape'); a.land(False); time.sleep(2)
    a.tap('^Camera pe tot ecranul$'); time.sleep(3); seen('camera'); a.shot('camera-portret'); drag('Ruliu', .5, .45, 'camera'); a.shot('camera-mutat'); again('camera')
    a.check(bool(a.find('^Fă o poză$')), 'camera mare e deschisă și după repornire')
    a.land(True); time.sleep(3); seen('camera landscape'); a.shot('camera-landscape'); a.land(False); time.sleep(2)
    a.tap('^Harta pe tot ecranul$'); time.sleep(8); seen('harta'); a.shot('harta-portret'); drag('Tangaj', .4, .4, 'map'); a.shot('harta-mutat'); again('harta')
    a.land(True); time.sleep(4); seen('harta landscape'); a.shot('harta-landscape'); w, h = a.d.window_size(); n = a.find('^Busolă: '); a.check(bool(n) and n['b'][3] <= h, 'rândul de jos încape în landscape'); drag('Ruliu', .5, .4, 'map', 'landscape'); a.shot('harta-landscape-mutat'); a.land(False); time.sleep(2)
    a.back(); time.sleep(2)
    if not a.find('^Stop$'): a.back(); time.sleep(2)
    a.tap('^Setări$'); a.scroll_to('^Resetează$', 30); a.shot('locul-cadranelor'); a.tap('^Resetează$'); time.sleep(1); a.check(not pos(), 'Resetează le pune la loc')
    a.gps.kmh = 0


def old_tls(a):
    seen = sh(f'ls /proc/{a.pid()}/root/system/etc/security/cacerts | wc -l').strip(); a.say('rădăcini văzute de aplicație', seen)
    a.check(seen == str(len(os.listdir('/tmp/a7roots'))), 'aplicația vede doar rădăcinile din Android 7.0')
    a.tap('^Meniu$'); a.scroll_to('^Sistem$', 14); a.tap('^Sistem$'); time.sleep(2); a.scroll_to('^Descarcă$', 6); a.shot('harta-inainte'); a.tap('^Descarcă$'); time.sleep(3)
    if a.find('^Descarci pe datele mobile'): a.tap('^DESCARCĂ$|^Descarcă$'); time.sleep(3)
    got = a.wait('se descarcă: [1-9]', 60); time.sleep(2); a.shot('harta-se-descarca'); a.say([t for t in a.texts() if 'descarc' in t.lower() or 'fetch' in t])
    a.check(bool(got), 'harta se descarcă de pe GitHub (ISRG Root X1)')


def places(a):
    """locuri salvate: buton rapid și poză cu notă, miniatura pe harta topo 2D și 3D, fișa locului, repornire, ștergere"""
    # bucata din harta topo din jurul lacului Bâlea (tools/topo-map/cut.py)
    a.gps.kmh = 0; a.gps.lat, a.gps.lon, a.gps.alt, a.gps.hdg = 45.6025, 24.6150, 2040.0, 60
    a.stop(); own = sh(f'stat -c %U:%G {FILES}').strip(); d = f'{FILES}/offroad-map'; size = os.path.getsize('tools/e2e/balea.pmtiles')
    sh(f'mkdir -p {d}'); adb('push', 'tools/e2e/balea.pmtiles', f'{d}/romania-topo-proba.pmtiles')
    open('/tmp/state.json', 'w').write(json.dumps({'file': {'version': 'proba', 'bytes': size, 'set': 'topo'}})); adb('push', '/tmp/state.json', f'{d}/state.json')
    sh(f'chown -R {own} {d}; chmod 700 {d}; restorecon -R {d}'); a.put(lambda s: None); home(a); time.sleep(8)
    saved = lambda: json.loads(sh(f'cat {FILES}/places/places.json') or '[]')
    field = lambda: next((n for n in a.nodes() if 'EditText' in (n['cls'] or '')), None)
    # butonul rapid
    a.tap('^Salvează locul$'); a.check(bool(a.wait(r'^\d+/256$', 10)), 'Salvează locul cere nota, cu contor'); time.sleep(2); a.shot('nota-portret'); a.say(a.texts())
    a.check('mInputShown=true' in sh('dumpsys input_method'), 'tastatura e deschisă singură')
    for c in 'abcdefghijkl': sh('input text ' + c * 25); time.sleep(1.5)
    time.sleep(2); n = field()
    a.check(bool(n) and len(n['text']) == 256, f"nota se oprește la 256 ({len(n['text']) if n else '?'})")
    a.back(); a.tap('^Salvează$'); time.sleep(2)
    p = saved(); a.say(p); a.check(len(p) == 1 and len(p[0]['note']) == 256 and abs(p[0]['latitude'] - 45.6025) < 1e-3, 'locul e pe disc, cu nota și poziția')
    # poza devine singură loc
    a.gps.kmh = 40; time.sleep(18); a.gps.kmh = 0; time.sleep(3)
    a.tap('^Fă o poză$'); a.check(bool(a.wait('^Poza e pe hartă', 25)), 'după poză vine întrebarea despre notă'); time.sleep(3); a.shot('nota-la-poza')
    p = saved(); a.say(p[0]); a.check(len(p) == 2 and re.match(r'Spot \d\d-\d\d \d\d:\d\d$', p[0]['note']) and p[0].get('photo') and p[0].get('thumb'), 'locul, poza și miniatura sunt salvate înainte de notă')
    a.say(sh(f'ls -l {FILES}/places/photos {FILES}/places/thumbs'))
    adb('pull', f"{FILES}/places/thumbs/{p[0].get('thumb')}", f'{a.out}/miniatura.jpg')
    from PIL import Image
    a.check(Image.open(f'{a.out}/miniatura.jpg').size == (128, 128), 'miniatura are 128 × 128')
    sh('input text Izvor'); time.sleep(2); a.back(); a.tap('^Salvează$'); time.sleep(2); a.check(saved()[0]['note'] == 'Izvor', 'nota pozei e salvată')
    a.check(len([x for x in a.ls('saved') if x[0].endswith('.jpg')]) >= 1 or bool(sh(f'find {FILES} -name "*.jpg" -not -path "*places*"').strip()), 'poza e și în Clipuri')
    # a doua poză, sărită; culcat
    a.gps.kmh = 40; time.sleep(18); a.gps.kmh = 0; time.sleep(3); a.land(True)
    a.tap('^Fă o poză$'); a.wait('^Poza e pe hartă', 25); time.sleep(3); a.shot('nota-landscape'); a.back(); a.tap('^Lasă așa$', must=False, sec=3); time.sleep(1); a.land(False)
    a.check(len(saved()) == 3, 'poza rămâne loc și dacă sari peste notă')
    # harta
    a.tap('^Arată harta în busolă$', must=False); time.sleep(6); a.shot('busola-cu-locuri'); a.tap('^Harta pe tot ecranul$'); time.sleep(10)
    if a.find('^Harta plată$'): a.shot('harta-3d'); a.land(True); time.sleep(4); a.shot('harta-3d-landscape'); a.land(False); a.tap('^Harta plată$')
    time.sleep(20); a.shot('harta-2d'); a.land(True); time.sleep(4); a.shot('harta-2d-landscape'); a.land(False)
    a.film('harta-merge', 8)
    # toate temele, cu locurile pe hartă
    for id in THEMES:
        a.put(lambda s: s['offroad'].update(theme=id, view='map', map3d=False)); time.sleep(14); a.tap('^Închide$', must=False, sec=2); time.sleep(8); a.shot(f'harta-{id}')
    a.put(lambda s: s['offroad'].update(theme='slate', view='compass')); home(a); places_button(a)
    # după repornire, din listă
    a.check(bool(a.wait(r'^Locuri \(3\)$', 10)), 'după repornire locurile sunt toate'); a.tap(r'^Locuri \(3\)$'); time.sleep(2); a.shot('lista'); a.say(a.texts())
    # locul cu poză: întâi poza, pe tot ecranul, iar fișa la „Detalii”
    def photo(what):
        n = a.wait('^Poza locului$', 4); w, h = a.d.window_size()
        return a.check(bool(n) and n['b'][2] - n['b'][0] > w * .95 and n['b'][3] - n['b'][1] > h * .85, f'{what}: poza e pe tot ecranul ({n and n["b"]} din {w} × {h})')
    def on_map(what):
        """locul e în mijlocul hărții: apăsat pe miniatura lui se deschide poza"""
        w, h = a.d.window_size()
        for dy in (0.47, 0.44, 0.41, 0.50, 0.38, 0.53, 0.56, 0.35):
            sh(f'input swipe {w // 2} {int(h * dy)} {w // 2} {int(h * dy)} 90'); time.sleep(2.5)
            if a.find('^Poza locului$'): a.say(what, 'deschisă la', dy); break
        photo(what); a.shot(what.replace(' ', '-'))
    a.tap('^Izvor'); time.sleep(3); a.shot('poza-portret'); photo('din listă'); a.land(True); time.sleep(2); a.shot('poza-landscape'); photo('din listă, landscape'); a.land(False)
    # dublu tap apropie
    w, h = a.d.window_size(); sh(f'input tap {w // 2} {h // 2}; input tap {w // 2} {h // 2}'); time.sleep(1.5); a.shot('poza-apropiata')
    a.tap('^Detalii$'); time.sleep(1.5); a.shot('fisa-portret'); a.say(a.texts()); a.check(bool(a.find('^Coordonate$')) and bool(a.find('^Editează nota$')), 'fișa are date și butoane')
    a.land(True); time.sleep(2); a.shot('fisa-landscape'); a.land(False)
    a.tap('^Pe hartă$'); time.sleep(12); a.shot('din-fisa-pe-harta'); on_map('apăsat pe harta 2D')
    a.back(); time.sleep(2); a.check(not a.find('^Poza locului$'), 'Înapoi închide poza')
    a.put(lambda s: s['offroad'].update(view='compass', map3d=True)); home(a); places_button(a); a.tap(r'^Locuri \(3\)$'); time.sleep(2); a.tap('^Izvor'); time.sleep(3); a.tap('^Detalii$'); time.sleep(1.5); a.tap('^Pe hartă$'); time.sleep(14); a.shot('din-fisa-pe-harta-3d')
    a.check(bool(a.find('^Harta plată$')), 'harta e 3D'); on_map('apăsat pe harta 3D')
    a.tap('^Detalii$'); time.sleep(1.5)
    a.tap('^Trimite GPX$'); time.sleep(4); a.shot('trimite-gpx'); a.back(); time.sleep(2)
    a.say(sh(f'cat /data/data/{PKG}/cache/places_*.gpx'))
    a.check('<wpt' in sh(f'cat /data/data/{PKG}/cache/places_*.gpx'), 'GPX-ul are locul')
    q = next(x for x in saved() if x['note'] == 'Izvor')
    if a.check(bool(a.wait('^Șterge$', 5)), 'fișa e încă deschisă'):
        gallery = lambda: sh('content query --uri content://media/external/images/media --projection _display_name')
        a.check(bool(q.get('clip')) and q['clip'] in sh(f'ls {FILES}/saved') and q['clip'] in gallery(), f"înainte de ștergere poza e în Clipuri și în galerie ({q.get('clip')})")
        others = [x['clip'] for x in saved() if x.get('clip') and x['id'] != q['id']]
        a.tap('^Șterge$'); time.sleep(1); a.shot('sterge'); a.tap('(?i)^Șterge$'); time.sleep(4); a.shot('sterge-galerie')
        # pentru galerie întreabă și Androidul
        a.tap('(?i)^(allow|delete|ok|move to trash)$', must=False, sec=6); time.sleep(3)
        a.check(q['clip'] not in sh(f'ls {FILES}/saved'), 'poza a dispărut și din Clipuri'); a.check(q['clip'] not in gallery(), 'poza a dispărut și din galerie')
        a.check(bool(others) and all(c in sh(f'ls {FILES}/saved') and c in gallery() for c in others), f'pozele celorlalte locuri au rămas ({others})')
        left = sh(f'ls {FILES}/places/photos {FILES}/places/thumbs')
        a.check(len(saved()) == 2 and q['photo'] not in left, f'ștergerea ia și poza, și miniatura ({left.split()})')


def play_videos(a):
    """filmulețele cerute de Google Play pentru serviciile din fundal (docs/play-store.md), în engleză, cu aplicația reală"""
    def rec(name, fn):
        sh('pkill -INT screenrecord'); p = subprocess.Popen(['adb', 'shell', 'screenrecord --time-limit 180 --bit-rate 6000000 --size 720x1520 /data/local/tmp/p.mp4'])
        t0 = time.time(); time.sleep(3)
        try: fn(t0)
        except Exception as e: a.check(False, f'{name}: {e!r}'); a.say(a.texts()[:60])
        time.sleep(2); sh('pkill -INT screenrecord'); p.wait(30); time.sleep(1)
        adb('pull', '/data/local/tmp/p.mp4', f'{a.out}/play-{name}.mp4', timeout=120)
    def shade(s=5):
        sh('cmd statusbar expand-notifications'); time.sleep(s); a.shot('notificare'); sh('cmd statusbar collapse'); time.sleep(1.5)
    def away():
        sh('input keyevent 3'); time.sleep(2); sh('am start -a android.settings.SETTINGS'); time.sleep(4); shade()
    def hit(n): sh(f"input tap {(n['b'][0] + n['b'][2]) // 2} {(n['b'][1] + n['b'][3]) // 2}"); time.sleep(1)
    def go(): a.tap('^Track$'); time.sleep(2); a.tap('^Close$', must=False, sec=2)
    def finish(): a.gps.kmh = 0; a.tap('^Stop$'); time.sleep(1.5); a.tap('(?i)^stop$'); time.sleep(9); a.shot('rezumat'); a.back(); time.sleep(2)
    def fresh(**mode):
        a.put(lambda s: (s.update(language='en'), [m.update(segmentSec=60, **mode) for m in s['modes']], s['live'].update(enabled=False, tunnel=False)))
        a.wait('^Track$', 40); time.sleep(6); a.tap('^Close$', must=False, sec=2)
    def last_clip():
        a.tap('^Menu$'); a.tap('^Tracks and clips$'); time.sleep(3); a.say(a.texts()[:40]); a.shot('trasee-si-clipuri')
        pat = r'\d+([.,]\d+)? MB'
        n = a.scroll_to(pat, 4) or (a.tap('^Clips', must=False, sec=2) and a.scroll_to(pat, 4))
        n = min([x for x in a.nodes() if re.search(pat, x['text'])] or [n], key=lambda x: x['b'][1]) if n else n  # primul = cel mai nou
        if a.check(bool(n), 'clipul traseului e în listă'): hit(n); time.sleep(8); a.shot('clip')
    sh(f'pm grant {PKG} android.permission.POST_NOTIFICATIONS')
    a.gps.lat, a.gps.lon = 45.4130, 25.5350

    def camera(t0):
        go(); a.gps.kmh = 20; time.sleep(6); away(); a.start(); time.sleep(5); finish(); last_clip()
    def microphone(t0):
        a.tap('^(Microphone|No sound)$'); time.sleep(2); a.check(a.settings()['modes'][0]['recordAudio'], 'microfonul e pornit')
        go(); a.gps.kmh = 20; time.sleep(6); away(); a.start(); time.sleep(5); finish(); last_clip()
    def location(t0):
        go(); a.gps.kmh = 40; time.sleep(6)
        a.scroll_to('^Full-screen map$', 4); a.tap('^Full-screen map$'); time.sleep(8); away(); a.start(); time.sleep(6); a.shot('harta'); a.back(); time.sleep(2); finish()
    fresh(recordAudio=False); rec('camera', camera)
    fresh(recordAudio=False); rec('microphone', microphone)
    fresh(recordAudio=False); rec('location', location); a.gps.kmh = 0

    # Live: telefonul și pagina deschisă pe „alt aparat” (Chromium pe calculator), lipite una lângă alta
    from playwright.sync_api import sync_playwright
    fresh(); cut = {}
    def live_page():
        a.tap('^Menu$'); a.scroll_to('^Live$'); a.tap('^Live$'); time.sleep(2); a.scroll_to('^Live on the track$')
    def live_switch():
        n = a.wait('^Live on the track$', 8); y = (n['b'][1] + n['b'][3]) // 2; x = int(a.d.window_size()[0] * .87); sh(f'input swipe {x} {y} {x} {y} 90'); time.sleep(1)
    def live_video(t0):
        go(); time.sleep(2); live_page(); live_switch(); a.tap('(?i)^Same Wi-Fi$'); time.sleep(4)
        for _ in range(8):
            u = re.search(r'http://[\d.]+:(\d+)(/\S*)', '\n'.join(a.texts()))
            if u: break
            w, h = a.d.window_size(); sh(f'input swipe {w//2} {int(h*.75)} {w//2} {int(h*.45)} 600'); time.sleep(1)
        a.shot('live-setari'); assert u, 'linkul Live nu e pe ecran'
        a.back()
        if not a.wait('^Stop$', 3): a.back()
        a.wait('^Stop$', 15); a.gps.kmh = 20; time.sleep(2)
        adb('forward', 'tcp:18080', f'tcp:{u.group(1)}')
        with sync_playwright() as pw:
            b = pw.chromium.launch(); c = b.new_context(viewport={'width': 720, 'height': 1520}, record_video_dir='/tmp/pv', record_video_size={'width': 720, 'height': 1520})
            pg = c.new_page(); cut['web'] = time.time() - t0
            pg.goto(f'http://127.0.0.1:18080{u.group(2)}'); pg.wait_for_timeout(12000); pg.screenshot(path=f'{a.out}/live-web.png')
            a.shot('live-telefon'); shade(6)
            live_page(); live_switch(); time.sleep(4); a.shot('live-oprit'); pg.wait_for_timeout(3000)
            v = pg.video; c.close(); cut['file'] = v.path(); b.close()
    rec('live-phone', live_video); a.gps.kmh = 0
    if cut.get('file'):
        r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{a.out}/play-live-phone.mp4', '-i', str(cut['file']), '-filter_complex',
            f"[0:v]fps=25,scale=720:1520,setsar=1[p];[1:v]fps=25,scale=720:1520,setsar=1,tpad=start_duration={cut['web']:.2f}:color=0x202428[w];[p][w]hstack=shortest=0,format=yuv420p[o]", '-map', '[o]', f'{a.out}/play-live.mp4'], capture_output=True, text=True)
        a.check(r.returncode == 0, 'filmulețul Live lipit ' + r.stderr[-300:])


SUITES = {
    'play': [setup, play_videos],
    'first': [first_run],
    'ride': [first_run, ride],
    'mount': [first_run, mount],
    'way': [first_run, way],
    'camp': [first_run, camp],
    'nav': [first_run, navigate],
    'sights': [first_run, sights],
    'slope': [first_run, slope],
    'themes': [first_run, themes],
    'tilt': [first_run, tilt],
    'places': [first_run, places],
    'tls': [old_roots, old_tls],
}
if __name__ == '__main__':
    suite, apk, out = sys.argv[1:4]
    a = App(apk, out)
    for fn in SUITES[suite]:
        part(a, fn)
    a.end()
