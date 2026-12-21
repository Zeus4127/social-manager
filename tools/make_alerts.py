# Builds alerts.json from social_state.json so Ryan's phone buzzes when clips or urgent jobs need him.
import json, hashlib, datetime
NOW = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
s = json.load(open('social_state.json', encoding='utf-8'))
binned = set(s.get('binned_clip_ids') or [])
q = [a for a in s.get('approve_queue', []) if a.get('status') not in ('posted', 'approved', 'binned') and a.get('clip_id') not in binned]
jobs = [t for t in s.get('do_this_now', []) if t.get('status') != 'done' and t.get('priority') == 'high']
parts = []
if q: parts.append(f"{len(q)} clip{'s' if len(q) != 1 else ''} waiting for your OK")
if jobs: parts.append(f"{len(jobs)} top job{'s' if len(jobs) != 1 else ''}")
key = json.dumps(sorted([a.get('id', '') for a in q]) + sorted([t.get('id', '') for t in jobs]))
if parts:
    short = ' and '.join(parts)
    lines = [f"• {a.get('title', '')}" for a in q[:5]] + [f"• Job: {t.get('title', '')}" for t in jobs[:3]]
    out = {"id": hashlib.sha1(key.encode()).hexdigest()[:12], "title": "Social Manager", "short": short,
           "text": short + ".\n" + "\n".join(lines) + "\nOpen the app to swipe.",
           "at": NOW, "made_at": NOW}
else:
    out = {"id": "clear", "title": "Social Manager", "short": "All clear", "text": "Nothing needs you right now.", "at": NOW, "made_at": NOW}
old = {}
try: old = json.load(open('alerts.json', encoding='utf-8'))
except Exception: pass
if old.get('id') != out['id']:
    json.dump(out, open('alerts.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('alerts.json updated:', out['short'])
else:
    print('no change')
