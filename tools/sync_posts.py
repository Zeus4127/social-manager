"""Bring social_state.json up to date from the shared posts record. Changes no booking anywhere.

usage: sync_posts.py MASTER.json TIMES.json --views OUR_POSTS.csv [--suggest PLAN.json] [--manifest manifest.json]
                     [--decisions decisions.json] [--make-media]
MASTER is read only. --make-media also makes the small preview clips and covers that are missing (needs ffmpeg).
Any clip in MASTER this script does not know stops it, so nothing goes missing quietly.
"""
import argparse, csv, json, re, subprocess, sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FULL = {'fb': 'facebook', 'ig': 'instagram', 'tiktok': 'tiktok', 'x': 'x', 'youtube': 'youtube'}
BRAND = {'storms': 'gs', 'thunder': 'rr'}

# record id -> (id in the app, title shown). Clips that wait for Ryan carry their own title in the record.
KNOWN = {
    'VIRAL_DOG': ('w_dog', 'Puppy lightning'),
    'VIRAL_CLOSE_VIOLET': ('w_violet', 'Close violet bolt'),
    'VIRAL_FLASH_TO_BANG': ('w_flash', 'Flash to bang'),
    'T1_GOLDEN_CLOUDS': ('w_t1', 'Cloud timelapse, boiling towers'),
    'T2_BUILDING_TOWERS': ('w_t2', 'Building storm towers timelapse'),
    'T3_STORM_FRONT': ('w_t3', '14 Dec storm build timelapse'),
    'G8_GIANT_LOOP_OUTLAW': ('w_gt08', 'Your real Giant Loop bolt, muted'),
    'B01_DEC14_EARLYBUILD_REDGUM': ('w_b01', '14 Dec early build timelapse'),
    'B02_DEC18_CELL1_THREEDAYRAIN': ('w_b02', '18 Dec storm cell 1 timelapse'),
    'B04_DEC18_CELL2_WOLFTIMBER': ('w_b04', '18 Dec storm cell 2 timelapse'),
    'B06_DEC18_CELL3_STRAINERPOST': ('w_b06', '18 Dec storm cell 3 timelapse'),
    'B08_DEC18_CELL4_WORDSKEPT': ('w_b08', '18 Dec storm cell 4 timelapse'),
    'GS_QLD_LIGHTNING_COMP_16X9': ('w_comp', 'Close lightning compilation'),
    'GT_REDF100_NOMANSLEASH': ('w_red', "No Man's Leash: red F-100"),
}
# In the record, but not something to show: pulled, double-ups, held, or already in the posted log.
SKIP = re.compile(r'^(VIRAL_GIANT_LOOP|B07_|B05_|B09_|GS_4K_STORMBUILD|GS_PINKRAIN|GT_OUTLAWKING_|GT_0\d_|L0\d_)')

# Things Ryan should know before he decides, and clips held back until a fault is fixed.
TELL = {
    'G15_T2_BuildingTowers': "Same clip as Monday's YouTube post, without the grey ending. Approve it to swap it in.",
    'G12_03': 'One big flash, then a dark screen while the thunder rolls.',
}
# New times Ryan picked for posts that still have to be moved by hand.
MOVE = {('w_flash', 'tiktok', '2026-12-27'): 'Wednesday 30 Dec, 10:30 am'}
PNAME = {'tiktok': 'TikTok', 'youtube': 'YouTube', 'facebook': 'Facebook', 'instagram': 'Instagram', 'x': 'X'}
HOLD = {'G11_03': 'The title and caption say golden sunburst over a ridge, but the clip shows blue sky and palms.'}

# Titles for clips in SKIP whose older posts still belong in the log.
LOGGED = {'VIRAL_GIANT_LOOP': 'Giant loop bolt, slow-mo thunder', 'GS_4K_STORMBUILD_14DEC_OUTLAWKING_7S': '4K storm build + The Outlaw King',
          'GS_PINKRAINCURTAIN_MUSICONLY_15S': 'Pink Rain Curtain'}
plain = lambda t: re.sub(r'[^a-z0-9]', '', t.lower())


def sydney(t):
    """An aware time moved to Sydney. Daylight saving: first Sunday of October to first Sunday of April, 2 am standard time."""
    u = t.astimezone(timezone.utc)
    first_sunday = lambda month: (lambda d: d + timedelta(days=(6 - d.weekday()) % 7))(datetime(u.year, month, 1, 2, tzinfo=timezone(timedelta(hours=10))))
    summer = not first_sunday(4) <= u < first_sunday(10)
    return u.astimezone(timezone(timedelta(hours=11 if summer else 10)))


def when(text):
    """Sydney time of a booking in the record, or None. Times written as Brisbane are moved to Sydney."""
    m = re.match(r'(?:scheduled|uploaded)_(\d{4}-\d\d-\d\d)[_T](\d\d):?(\d\d)(?::\d\d)?(_SYD|_BNE|\+1[01]:00)?', text)
    if not m:
        return None
    t = datetime.fromisoformat(f'{m[1]}T{m[2]}:{m[3]}')
    if m[4] in ('_BNE', '+10:00'):
        t = sydney(t.replace(tzinfo=timezone(timedelta(hours=10)))).replace(tzinfo=None)
    return t


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, args)], check=True)


def media(cid, src, cover, wide, make):
    """Paths of the small preview and cover; makes them when asked and missing."""
    v, c = ROOT / f'media/{cid}.mp4', ROOT / f'media/{cid}.jpg'
    if make and not v.exists():
        long = wide and float(probe(src)) > 60
        size, crf, cap = ('854:480', 30, '700k') if long else ('1280:720', 27, '1600k') if wide else ('720:1280', 27, '1800k')
        ffmpeg('-i', src, '-vf', f'scale={size}:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-threads', 2, '-preset', 'medium',
               '-crf', crf, '-maxrate', cap, '-bufsize', '3600k', '-c:a', 'aac', '-b:a', '96k', '-map_metadata', -1, '-movflags', '+faststart', v)
    if make and not c.exists():
        size = '960:-2' if wide else '720:-2'
        if cover and Path(cover).exists():
            ffmpeg('-i', cover, '-vf', f'scale={size}', '-q:v', 4, c)
        else:  # a bright frame, but not a white-out, so a lightning clip never gets a black or blank cover
            out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(v), '-vf', 'signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-',
                                  '-f', 'null', '-'], capture_output=True, text=True, check=True).stdout
            pts = [float(x) for x in re.findall(r'pts_time:([\d.]+)', out)]
            lum = [float(x) for x in re.findall(r'YAVG=([\d.]+)', out)]
            ffmpeg('-ss', pts[lum.index(max([x for x in lum if x <= 120] or [min(lum)]))], '-i', src, '-frames:v', 1, '-vf', f'scale={size}', '-q:v', 4, c)
    if not (v.exists() and c.exists()):
        sys.exit(f'STOP: no preview for {cid}. Run again with --make-media.')
    return f'media/{cid}.mp4', f'media/{cid}.jpg'


def probe(src):
    return subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(src)],
                          capture_output=True, text=True, check=True).stdout


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('master'); ap.add_argument('times')
    for o in ('--views', '--suggest', '--manifest', '--decisions'):
        ap.add_argument(o)
    ap.add_argument('--make-media', action='store_true')
    a = ap.parse_args()
    read = lambda p: json.loads(Path(p).read_text(encoding='utf8')) if p else None
    master, times, state = read(a.master), read(a.times), read(ROOT / 'social_state.json')
    notes = {i['id']: i for i in (read(a.manifest) or {}).get('items', [])}
    ruled = {x['id']: x for x in (read(a.decisions) or {}).get('decisions', [])}
    now = sydney(datetime.now(timezone.utc)).replace(tzinfo=None)
    rows = list(csv.DictReader(open(a.views, encoding='utf8'))) if a.views else []

    clips = {c['id']: c for c in state['clips']}
    queue = {q['id']: q for q in state['approve_queue']}
    booked, log = [], state['posted']
    for m in master['clips']:
        waiting = 'Waiting in Social Manager' in m.get('approved_note', '')
        if not waiting and m['id'] in queue:  # it waited for Ryan before; the record has moved on since
            q = queue[m['id']]
            KNOWN[m['id']] = (q['clip_id'], q['title'])
            q['status'] = 'approved' if m['ryan_approved'] else q['status'] if q['status'] in ('binned', 'approved') else 'set_aside'
            clips.setdefault(q['clip_id'], {'id': q['clip_id'], 'code': None, 'brand': q['brand'], 'title': q['title'], 'video_url': q['video_url'],
                                            'cover': q['cover'], 'seconds': q['seconds']})
        if not waiting and m['id'] not in KNOWN:
            if SKIP.match(m['id']):
                continue
            sys.exit(f'STOP: {m["id"]} is new in the record. Add it to KNOWN or SKIP.')
        wide = '16X9' in m['id'] or m['id'].endswith('_YT')
        brand, sec = BRAND[m['brand']], m['seconds']
        if waiting:
            cid, title = 'q_' + m['id'].lower(), m['title'].replace(' — ', ', ').replace('Kling ', '')
            v, c = media(cid, m['file'], m.get('cover'), wide, a.make_media)
            n = notes.get(m['id'], {})
            kind = 'youtube' if wide else None
            ok = ['youtube'] if wide or 'YouTube Shorts (re-upload' in n.get('platforms', '') else [
                p for p, r in times['platforms'].items() if r['storms' if brand == 'gs' else 'thunder']['min'] <= sec]
            snd = n.get('sound', '').lower()
            song = re.sub(r'^\d+_|\.\w+$', '', m.get('song') or '').replace('_', ' ')
            song = next((x['title'] for x in state['songs'] if plain(x['title']) == plain(song)), song)
            hold = HOLD.get(m['id'], '') or ('The record does not say what sound this AI clip has.' if m['has_ai'] and not song else '')
            label = f'the song {song}' if song else 'not recorded' if m['has_ai'] else 'no sound yet, this one is a silent timelapse' if 'silent' in snd else \
                'real thunder, no music' if 'thunder' in snd else 'real sound from the day, no music'
            r = ruled.get(m['id'])
            queue[m['id']] = {
                'id': m['id'], 'clip_id': cid, 'brand': brand, 'title': title, 'cover': c, 'video_url': v, 'seconds': round(sec),
                'width': 1920 if wide else 1080, 'height': 1080 if wide else 1920, 'platforms': ok, 'slot': TELL.get(m['id'], ''), 'hold_note': hold,
                'caption': m['caption'].replace(' — ', ', '), 'ai': m['has_ai'], 'gate_pass': not hold,
                'sound': {'mode': 'real_sound_only', 'label': label},
                'checks': {} if m['id'] == 'G15_T2_BuildingTowers' else {'double_up': 'Not posted before'},
                'status': 'waiting' if not r else 'approved' if r['approved'] else 'binned'}
            state['binned_clip_ids'] = [x for x in state['binned_clip_ids'] if x != cid] + ([cid] if r and not r['approved'] else [])
            continue
        cid, title = KNOWN[m['id']]
        if cid not in clips or not (ROOT / clips[cid]['cover']).exists():
            v, c = media(cid, m['file'], None, wide, a.make_media)
            clips[cid] = {'id': cid, 'code': None, 'brand': brand, 'title': title, 'video_url': v, 'cover': c, 'seconds': round(sec)}
        clips[cid]['title'] = title
        for p, text in m['platforms'].items():
            t, plat = when(text), FULL[p]
            if not t:
                continue
            row = {'brand': brand, 'date': f'{t:%Y-%m-%d}', 'time': f'{t:%H:%M}', 'platform': plat, 'title': title, 'clip_id': cid}
            ref = text.rsplit('_', 1)[-1] if '_SYD_' not in text and '_BNE_' not in text else re.split(r'_SYD_|_BNE_', text)[1]
            if p == 'youtube' and '+1' in text:
                ref = text.split(':00_', 1)[1]
            seen = [r for r in rows if BRAND[r['brand']] == brand and r['platform'] == plat and
                    (len(ref) > 9 and ref in r['link'] or r['posted_time_syd'] == f'{t:%Y-%m-%d %H:%M}')]
            if t <= now and seen:
                if not any(x['title'] == title and plat in x['platforms'] for x in log):
                    log.append({**{k: row[k] for k in ('date', 'time', 'brand', 'title')}, 'platforms': [plat], 'cover': clips[cid]['cover']})
            elif t > now - timedelta(days=7):
                booked.append(row)
                if t <= now:
                    print(f'NOT CONFIRMED: {title} on {plat}, {t:%d %b %H:%M}. No sign of it in the views file.')
            else:
                print(f'DROPPED after 7 days with no proof it went out: {title} on {plat}, {t:%d %b %H:%M}')

    # real posts the log never had: account, app and day with a counted clip but nothing logged
    logged = {(x['brand'], p, x['date']) for x in log for p in x['platforms']}
    for r in sorted(rows, key=lambda r: r['posted_time_syd']):
        b, (date, clock) = BRAND[r['brand']], r['posted_time_syd'].split()
        if (b, r['platform'], date) in logged or not r['seconds'] and r['platform'] != 'x' or r['seconds'].isdigit() and int(r['seconds']) <= 2:
            continue
        code = next(x for x in reversed(re.split(r'[/?&=]', r['link'])) if x)
        name = next((LOGGED.get(m['id']) or KNOWN.get(m['id'], (0, None))[1] for m in master['clips'] if any(code in t for t in m['platforms'].values())), None)
        name = name or 'Post, name not recorded'
        same = next((x for x in log if (x['brand'], x['date'], x.get('time'), x['title']) == (b, date, clock, name)), None)
        if same:
            same['platforms'].append(r['platform'])
        else:
            log.append({'date': date, 'time': clock, 'brand': b, 'title': name, 'platforms': [r['platform']]})

    # view counts: only where one logged post and one counted post share the account, app and day
    group = lambda f, xs: (lambda d: [d[f(x)].append(x) for x in xs] and d or d)(defaultdict(list))
    live = [r for r in rows if not (r['seconds'].isdigit() and int(r['seconds']) <= 2)]  # the two short cuts Ryan had taken down
    by = group(lambda r: (BRAND[r['brand']], r['platform'], r['posted_time_syd'][:10]), live)
    want = group(lambda x: x, [(x['brand'], p, x['date']) for x in log for p in x['platforms']])
    for x in log:
        got = {}
        for p in x['platforms']:
            k = (x['brand'], p, x['date'])
            r = by.get(k, [])
            if len(r) > 1 and len([q for q in r if q['seconds']]) == 1:  # a photo went out the same day as the clip
                r = [q for q in r if q['seconds']]
            exact = [q for q in r if x.get('time') and q['posted_time_syd'][11:] == x['time']]
            r = exact if len(exact) == 1 else r if len(r) == 1 and len(want[k]) == 1 else []
            if r:
                got[p] = int(r[0]['views'])
        if got:
            x['views'], x['views_on'] = sum(got.values()), sorted(got)
    if rows:
        read_at = max(r['read_time_syd'] for r in rows)
        week = f'{datetime.fromisoformat(read_at) - timedelta(days=7):%Y-%m-%d %H:%M}'
        tot = defaultdict(int)
        for r in live:
            if r['posted_time_syd'] >= week:
                tot[BRAND[r['brand']], r['platform']] += int(r['views'])
        d = datetime.fromisoformat(read_at)
        state['stats'] = {'as_of': f'{d.day} {d:%b}, {d:%I} {d:%p}'.replace(' 0', ' ').lower().replace('dec', 'Dec').replace('jan', 'Jan'),
                          'label': 'Views so far on posts that went out in the 7 days before that.',
                          'by_account': [{'brand': b, 'platform': p, 'views_7d': n} for (b, p), n in sorted(tot.items())], 'note': ''}

    # suggestions: only on the days and at the times Ryan agreed
    days = {'gs': {'tiktok': 'Thu Fri Sat Sun', 'youtube': 'Tue Sat Sun', 'facebook': 'Tue Thu Sat Sun', 'instagram': 'Tue Thu Sat Sun', 'x': 'Wed Fri Sat Sun'},
            'rr': dict.fromkeys(FULL.values(), 'Tue Fri Sat')}
    record = {m['id']: m for m in master['clips']}
    ideas, left_out = [], 0
    slots = (read(a.suggest) or {}).get('recommended_next_slots', {})
    for p, s in ((p, s) for p, l in slots.items() for s in l):
        cid, plat, clock = s['id'], FULL[p], s['time'][:5]
        if cid not in KNOWN or not record[cid]['ryan_approved']:
            continue
        t, b = datetime.fromisoformat(f'{s["suggested_date"]}T{clock}'), BRAND[record[cid]['brand']]
        if t <= now or f'{t:%a}' not in days[b][plat] or times['platforms'][plat]['times'][record[cid]['brand']] != clock:
            left_out += 1
            continue
        ideas.append({'brand': b, 'date': s['suggested_date'], 'time': clock, 'platform': plat, 'title': KNOWN[cid][1], 'clip_id': KNOWN[cid][0], 'status': 'proposed'})

    booked.sort(key=lambda r: (r['date'], r['time'])); ideas.sort(key=lambda r: (r['date'], r['time']))
    state['schedule'] = [{**{k: v for k, v in r.items() if k != 'platform'}, 'platforms': [r['platform']], 'status': 'booked',
                          'cover': clips[r['clip_id']]['cover']} for r in booked]
    state['plan'] = [{'id': f'bk-{i:03}', **r, 'status': 'booked'} for i, r in enumerate(booked, 1)] + \
                    [{'id': f'id-{i:03}', **r} for i, r in enumerate(ideas, 1)]
    state['plan_note'] = ('Grey rows are suggestions only, nothing is booked until you say so. '
                          'The old 30-day plan is put away: it used posting times you have since changed.')
    span = lambda r: f'{r["min"]} to {r["max"]} s'
    state['times'] = {'never': times['never_between'], 'note': 'Never 6 to 9 pm. A great 8 second strike stays 8 seconds.',
                      'rows': [{'platform': p, **{b: {'time': t['times'][w], 'len': span(t[w]), 'days': days[b][p].replace(' ', ', ')}
                                                  for w, b in BRAND.items()}} for p, t in times['platforms'].items()]}
    state['cadence_by_brand'] = {b: {p: len(d.split()) for p, d in x.items()} for b, x in days.items()}
    for q, why in {'aq-02': 'Failed the picture check: too dark', 'aq-06': 'A newer cut of this went out on 22 Dec'}.items():
        queue[q].update(status='set_aside', set_aside_note=why)
    for q in queue.values():
        if q['status'] == 'waiting' and q.get('gate_pass') is not True and not q.get('hold_note'):
            q['hold_note'] = 'No pass on record yet, so it is not ready to post.'
    # jobs that only go away when the record shows them done
    jobs = [j for j in state['do_this_now'] if not j['id'].startswith('auto-')]
    for r in booked:
        if times['never_between'][0] <= r['time'] < times['never_between'][1] and f'{r["date"]}T{r["time"]}' > f'{now:%Y-%m-%dT%H:%M}':
            d = datetime.fromisoformat(r['date'])
            pick = MOVE.get((r['clip_id'], r['platform'], r['date']))
            jobs.append({'id': f'auto-move-{r["clip_id"]}-{r["platform"]}', 'brand': r['brand'], 'priority': 'high', 'minutes': 2,
                         'title': f'Move {r["title"]} on {PNAME[r["platform"]]}',
                         'why': f'It is still booked for {d:%A} {d.day} {d:%b}, {int(r["time"][:2]) - 12}:{r["time"][3:]} pm, inside your no-post time. '
                                + (f'You picked {pick}. ' if pick else '') + f'It can only be moved in {PNAME[r["platform"]]}, signed in.'})
    state['do_this_now'] = jobs
    note = {'w_l01': 'Same strike as Flash to bang, do not post', 'w_b07': 'Same footage as the cloud timelapse, do not post'}
    up = {r['clip_id'] for r in booked}
    for c in clips.values():
        c['note'] = note.get(c['id'], 'Booked' if c['id'] in up else c.get('note', ''))
    new = [q for q in queue.values() if q['id'] not in {x['id'] for x in state['approve_queue']}]
    state['approve_queue'] = new + [queue[x['id']] for x in state['approve_queue']]
    state['clips'] = sorted(clips.values(), key=lambda c: (c['id'] in note, c['id'] not in up))
    log.sort(key=lambda x: (x['date'], x.get('time', '')))
    state.pop('send_list', None); state.pop('held_note', None)
    state['updated_at'] = master['updated_at']
    state['updated_by'] = 'Shared posts record'
    (ROOT / 'social_state.json').write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding='utf8')
    print(f'{len(booked)} booked rows, {len(ideas)} suggestions ({left_out} left out: wrong day or time), '
          f'{sum(q["status"] == "waiting" and q.get("gate_pass") is True for q in state["approve_queue"])} to approve, {len(log)} in the posted log, '
          f'{sum("views" in x for x in log)} with views')


if __name__ == '__main__':
    main()
