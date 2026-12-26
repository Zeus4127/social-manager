# Builds alerts.json from social_state.json so Ryan's phone buzzes when clips or urgent jobs need him.
# A clip only counts once it would actually show in the app's Approve list (same rule as passed() in app.js),
# so the phone never buzzes for clips that are still being checked.
import json, hashlib, datetime

NOW = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def sound_ok(a):
    s = a.get('sound')
    if not isinstance(s, dict):
        return False
    if s.get('mode') == 'music_only':
        try:
            float(s.get('start_s'))
        except (TypeError, ValueError):
            return False
        return bool(s.get('song'))
    return s.get('mode') == 'real_sound_only'


def passed(a):
    return a.get('gate_pass') is True and (a.get('kind') == 'still' or sound_ok(a))


s = json.load(open('social_state.json', encoding='utf-8'))
binned = set(s.get('binned_clip_ids') or [])
live = [a for a in s.get('approve_queue', [])
        if a.get('status') not in ('posted', 'approved', 'binned', 'set_aside') and a.get('clip_id') not in binned]
ready = [a for a in live if passed(a)]
checking = len(live) - len(ready)
jobs = [t for t in s.get('do_this_now', []) if t.get('status') != 'done' and t.get('priority') == 'high']


def plural(n, word):
    return f"{n} {word}{'' if n == 1 else 's'}"


parts = []
if ready:
    parts.append(f"{plural(len(ready), 'clip')} waiting for your OK")
if jobs:
    parts.append(plural(len(jobs), 'top job'))

# The id only changes when something new needs Ryan, so the phone buzzes once per real change.
key = json.dumps(sorted(a.get('id', '') for a in ready) + sorted(t.get('id', '') for t in jobs))
if parts:
    short = ' and '.join(parts)
    lines = [f"• {a.get('title', '')}" for a in ready[:5]] + [f"• Job: {t.get('title', '')}" for t in jobs[:3]]
    if checking:
        lines.append(f"({plural(checking, 'more clip')} still being checked)")
    out = {"id": hashlib.sha1(key.encode()).hexdigest()[:12], "title": "Social Manager", "short": short,
           "text": short + ".\n" + "\n".join(lines) + "\nOpen the app to swipe.", "at": NOW, "made_at": NOW}
else:
    text = (f"Nothing needs you right now. {plural(checking, 'clip')} still being checked."
            if checking else "Nothing needs you right now.")
    out = {"id": "clear", "title": "Social Manager", "short": "All clear", "text": text, "at": NOW, "made_at": NOW}

old = {}
try:
    old = json.load(open('alerts.json', encoding='utf-8'))
except Exception:
    pass
past = old.pop('history', [])
if old.get('id') and old['id'] not in (out['id'], 'clear'):
    past.insert(0, {**{k: old[k] for k in ('id', 'title', 'short', 'text', 'at') if k in old}, 'quiet': True})
out['history'] = past[:20]
if old.get('id') != out['id'] or old.get('text') != out['text']:
    json.dump(out, open('alerts.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('alerts.json updated:', out['short'], '|', out['text'].splitlines()[0])
else:
    print('no change')
