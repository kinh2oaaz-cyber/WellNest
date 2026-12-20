"""Analytics parity tests for the deployed WellNest Edge API.

Mirrors the expectations of backend/tests/test_analytics.py (the legacy
FastAPI implementation) but exercises the deployed Edge Function with real
Supabase Auth users and isolated test data.

Run from the repository root with the backend virtualenv:
    backend\\.venv\\Scripts\\python.exe supabase\\tests\\edge_analytics_parity.py
"""
import os
import sys
import uuid
from datetime import datetime, time, timedelta
from pathlib import Path

import httpx
from sqlalchemy import text

# The backend settings read `.env` relative to the working directory, so run
# from backend/ to target the same Supabase database as the Edge Function.
BACKEND_DIR = Path(__file__).resolve().parents[2] / 'backend'
os.chdir(BACKEND_DIR)
sys.path.insert(0, str(BACKEND_DIR))
from app.core.database import SessionLocal  # noqa: E402

BASE = os.environ.get('SUPABASE_URL', 'https://rqizvnitbdovchdwzytf.supabase.co')
API = f'{BASE}/functions/v1/api'
KEY = os.environ.get('SUPABASE_PUBLISHABLE_KEY', '')
# Admin key is read from the environment only - never hard-code secrets.
SECRET = os.environ.get('SUPABASE_SECRET_KEY', '')
PASSWORD = 'Pass12345!'

if not KEY or not SECRET:
    print('Set SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY in the environment to run this suite.')
    sys.exit(2)
results = []


def check(name, ok, detail=''):
    results.append(ok)
    print(f"  {'PASS' if ok else 'FAIL'}: {name}" + (f' - {detail}' if detail and not ok else ''))


def today():
    return datetime.utcnow().date()


def d(offset):
    return (today() + timedelta(days=offset)).isoformat()


def sql(statement, **params):
    db = SessionLocal()
    try:
        db.execute(text(statement), params)
        db.commit()
    finally:
        db.close()


def create_user(label):
    email = f'm13an_{label}_{uuid.uuid4().hex[:8]}@wellnest-test.com'
    with httpx.Client(timeout=60) as c:
        r = c.post(f'{BASE}/auth/v1/admin/users',
                   headers={'apikey': SECRET, 'Authorization': f'Bearer {SECRET}'},
                   json={'email': email, 'password': PASSWORD, 'email_confirm': True})
        uid = r.json()['id']
        r = c.post(f'{BASE}/auth/v1/token?grant_type=password', headers={'apikey': KEY},
                   json={'email': email, 'password': PASSWORD})
        return email, uid, r.json()['access_token']


def api(token, method, path, body=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    with httpx.Client(timeout=120) as c:
        return c.request(method, f'{API}{path}', headers=headers, json=body)


def backdate_habit(habit_id, days_ago):
    sql('update habit set created_at = :ts where id = :id',
        ts=datetime.combine(today() - timedelta(days=days_ago), time.min), id=habit_id)


def cleanup(uid):
    for table in ('ai_message', 'ai_conversation', 'habit_log', 'habit', 'mood_entry'):
        sql(f'delete from {table} where owner_id = :u', u=uid)
    sql('delete from auth.users where id = :u', u=uid)


email_a, uid_a, token_a = create_user('a')
email_b, uid_b, token_b = create_user('b')
email_e, uid_e, token_e = create_user('empty')

try:
    # ---------------- Fixtures (same as the legacy test) ----------------
    for level, offset in [(5, 0), (3, -2), (4, -5), (1, -40)]:
        r = api(token_a, 'POST', '/api/v1/moods/', {'mood_level': level, 'entry_date': d(offset)})
        assert r.status_code in (200, 201), r.text

    daily = api(token_a, 'POST', '/api/v1/habits/', {'name': 'Daily Habit', 'category': 'Personal', 'frequency': 'daily'}).json()
    weekly = api(token_a, 'POST', '/api/v1/habits/', {'name': 'Weekly Habit', 'category': 'Personal', 'frequency': 'weekly'}).json()
    backdate_habit(daily['id'], 9)
    backdate_habit(weekly['id'], 9)

    for habit_id, offset, completed in [
        (daily['id'], 0, True), (daily['id'], -2, True), (daily['id'], -3, False), (daily['id'], -20, True),
        (weekly['id'], 0, True), (weekly['id'], -1, True), (weekly['id'], -8, True),
    ]:
        r = api(token_a, 'POST', f'/api/v1/habits/{habit_id}/logs', {'logged_date': d(offset), 'completed': completed})
        assert r.status_code in (200, 201), r.text

    # ---------------- 30-day window ----------------
    r = api(token_a, 'GET', '/api/v1/analytics/summary?range=30d')
    data = r.json()
    check('30d summary returns 200', r.status_code == 200, f'{r.status_code}')
    moods = data['moods']
    check('30d mood total = 3', moods['total_entries'] == 3, f"got {moods['total_entries']}")
    check('30d days with mood = 3', moods['days_with_entries'] == 3, f"got {moods['days_with_entries']}")
    check('30d average mood = 4.0', moods['average_mood'] == 4.0, f"got {moods['average_mood']}")
    dist = {item['level']: item['count'] for item in moods['distribution']}
    check('30d distribution', dist == {5: 1, 4: 1, 3: 1, 2: 0, 1: 0}, f'got {dist}')
    habits = {h['name']: h for h in data['habits']['habits']}
    check('30d daily expected = 10', habits['Daily Habit']['expected'] == 10, f"got {habits['Daily Habit']['expected']}")
    check('30d daily completed = 2', habits['Daily Habit']['completed'] == 2, f"got {habits['Daily Habit']['completed']}")
    check('30d weekly expected = 2', habits['Weekly Habit']['expected'] == 2, f"got {habits['Weekly Habit']['expected']}")
    check('30d weekly completed = 2', habits['Weekly Habit']['completed'] == 2, f"got {habits['Weekly Habit']['completed']}")
    check('30d overall 4/12', data['habits']['completed'] == 4 and data['habits']['expected'] == 12,
          f"{data['habits']['completed']}/{data['habits']['expected']}")
    check('30d completion rate = 33.3%', data['habits']['completion_rate_percent'] == 33.3,
          f"got {data['habits']['completion_rate_percent']}")
    check('overview rate matches habits rate',
          data['overview']['habit_completion_rate_percent'] == data['habits']['completion_rate_percent'])

    # ---------------- 7-day window ----------------
    data7 = api(token_a, 'GET', '/api/v1/analytics/summary?range=7d').json()
    check('7d mood total = 3', data7['moods']['total_entries'] == 3, f"got {data7['moods']['total_entries']}")
    check('7d average mood = 4.0', data7['moods']['average_mood'] == 4.0, f"got {data7['moods']['average_mood']}")
    check('7d trend has 7 daily points', len(data7['moods']['trend']) == 7, f"got {len(data7['moods']['trend'])}")
    check('7d trend granularity daily', data7['range']['trend_granularity'] == 'daily')
    h7 = {h['name']: h for h in data7['habits']['habits']}
    check('7d daily expected = 7', h7['Daily Habit']['expected'] == 7, f"got {h7['Daily Habit']['expected']}")
    check('7d daily completed = 2', h7['Daily Habit']['completed'] == 2, f"got {h7['Daily Habit']['completed']}")
    check('7d weekly expected = 1', h7['Weekly Habit']['expected'] == 1, f"got {h7['Weekly Habit']['expected']}")
    check('7d weekly completed = 1', h7['Weekly Habit']['completed'] == 1, f"got {h7['Weekly Habit']['completed']}")

    # ---------------- All time ----------------
    data_all = api(token_a, 'GET', '/api/v1/analytics/summary?range=all').json()
    check('all-time mood total = 4', data_all['moods']['total_entries'] == 4, f"got {data_all['moods']['total_entries']}")
    check('all-time average = 3.25', data_all['moods']['average_mood'] == 3.25, f"got {data_all['moods']['average_mood']}")
    check('all-time start = earliest record', data_all['range']['start_date'] == d(-40), f"got {data_all['range']['start_date']}")

    # ---------------- Weekly aggregation (90d) ----------------
    data90 = api(token_a, 'GET', '/api/v1/analytics/summary?range=90d').json()
    check('90d trend granularity weekly', data90['range']['trend_granularity'] == 'weekly')
    trend90 = data90['moods']['trend']
    check('90d weekly buckets start Monday',
          all(datetime.fromisoformat(p['bucket_start']).weekday() == 0 for p in trend90))
    weighted = sum(p['entries'] for p in trend90)
    check('90d weekly trend covers all entries', weighted == 4, f'got {weighted}')

    # ---------------- Boundary and timezone rules ----------------
    api(token_b, 'POST', '/api/v1/moods/', {'mood_level': 5, 'entry_date': d(-29)})
    api(token_b, 'POST', '/api/v1/moods/', {'mood_level': 2, 'entry_date': d(-30)})
    boundary = api(token_b, 'GET', '/api/v1/analytics/summary?range=30d').json()
    check('30d includes day -29 and excludes -30', boundary['moods']['total_entries'] == 1,
          f"got {boundary['moods']['total_entries']}")
    check('30d range start = day -29', boundary['range']['start_date'] == d(-29), f"got {boundary['range']['start_date']}")

    api(token_b, 'POST', '/api/v1/moods/', {'mood_level': 4, 'entry_date': d(0) + 'T08:15:00'})
    api(token_b, 'POST', '/api/v1/moods/', {'mood_level': 5, 'entry_date': d(0) + 'T21:45:00'})
    same_day = api(token_b, 'GET', '/api/v1/analytics/summary?range=7d').json()
    check('same-day timestamps upsert into one entry', same_day['moods']['total_entries'] == 1,
          f"got {same_day['moods']['total_entries']}")
    check('same-day latest value wins', same_day['moods']['average_mood'] == 5.0,
          f"got {same_day['moods']['average_mood']}")

    # ---------------- Empty dataset ----------------
    empty = api(token_e, 'GET', '/api/v1/analytics/summary?range=30d').json()
    check('empty: overview zeros',
          empty['overview'] == {'mood_entries': 0, 'days_with_mood': 0, 'active_habits': 0, 'habit_completion_rate_percent': None},
          f'got {empty["overview"]}')
    check('empty: average mood null', empty['moods']['average_mood'] is None)
    check('empty: distribution zeros', [x['count'] for x in empty['moods']['distribution']] == [0, 0, 0, 0, 0])
    check('empty: no habit rows', empty['habits']['habits'] == [])
    check('empty: completion rate null', empty['habits']['completion_rate_percent'] is None)
    act_empty = api(token_e, 'GET', '/api/v1/analytics/activity?range=30d').json()
    check('empty: activity empty', act_empty['total'] == 0 and act_empty['items'] == [] and act_empty['total_pages'] == 0)

    # ---------------- Invalid range ----------------
    check('invalid range rejected (422)', api(token_a, 'GET', '/api/v1/analytics/summary?range=banana').status_code == 422)

    # ---------------- Activity history + pagination ----------------
    act = api(token_a, 'GET', '/api/v1/analytics/activity?range=30d&page=1&page_size=4').json()
    check('activity total = 9 (3 moods + 6 completions)', act['total'] == 9, f"got {act['total']}")
    check('activity page size respected', len(act['items']) == 4, f"got {len(act['items'])}")
    check('activity total pages = 3', act['total_pages'] == 3, f"got {act['total_pages']}")
    act3 = api(token_a, 'GET', '/api/v1/analytics/activity?range=30d&page=3&page_size=4').json()
    check('activity last page has 1 item', len(act3['items']) == 1, f"got {len(act3['items'])}")
    dates = [i['date'] for i in act['items']]
    check('activity newest first', dates == sorted(dates, reverse=True), f'got {dates}')

    # ---------------- Isolation ----------------
    other = api(token_b, 'GET', '/api/v1/analytics/summary?range=30d').json()
    check('isolation: other user sees no habits', other['habits']['habits'] == [], f'got {other["habits"]["habits"]}')
    check('isolation: other user has own mood count', other['moods']['total_entries'] == 2, f"got {other['moods']['total_entries']}")

    # ---------------- Dashboard consistency ----------------
    dash = api(token_a, 'GET', '/api/v1/dashboard').json()
    check('dashboard active habits matches analytics',
          dash['stats']['active_habits'] == data['habits']['active_habits'],
          f"{dash['stats']['active_habits']} vs {data['habits']['active_habits']}")
finally:
    for uid in (uid_a, uid_b, uid_e):
        cleanup(uid)
    print('  (test users cleaned up)')

passed = sum(1 for x in results if x)
print(f'RESULT: {passed}/{len(results)} passed')
sys.exit(0 if passed == len(results) else 1)
