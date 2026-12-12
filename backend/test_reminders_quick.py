from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

# health
r = client.get("/api/health")
print("HEALTH", r.status_code, r.json())

# register user1
r = client.post("/api/auth/register", json={"email":"remtest1@example.com","password":"Test1234!","full_name":"Rem Test1"})
print("REG1", r.status_code)
if r.status_code != 200:
    # try login
    r = client.post("/api/auth/login", json={"email":"remtest1@example.com","password":"Test1234!"})
print("LOGIN1", r.status_code)
token1 = r.json().get("access_token")
h1 = {"Authorization": f"Bearer {token1}"}

# create once reminder
import datetime
now = datetime.datetime.now(datetime.timezone.utc)
r = client.post("/api/reminders", json={
    "title":"Tek seferlik test",
    "remind_at": (now + datetime.timedelta(hours=1)).isoformat(),
    "category":"Kişisel",
    "recurrence":"once"
}, headers=h1)
print("CREATE ONCE", r.status_code, r.json() if r.status_code==200 else r.text)
once_id = r.json()["id"] if r.status_code==200 else None

# complete once
if once_id:
    r = client.put(f"/api/reminders/{once_id}", json={"is_completed": True}, headers=h1)
    print("COMPLETE ONCE", r.status_code, r.json().get("is_completed") if r.status_code==200 else r.text)
    # check completions
    r = client.get("/api/reminders/completions", headers=h1)
    print("COMPLETIONS AFTER ONCE", r.status_code, len(r.json()) if r.status_code==200 else r.text)
    for c in (r.json() if r.status_code==200 else [])[:3]:
        print("  -", c.get("title"), c.get("completed_at"))

# create daily
r = client.post("/api/reminders", json={
    "title":"Gunluk test",
    "remind_at": (now + datetime.timedelta(hours=2)).isoformat(),
    "category":"Ders",
    "recurrence":"daily"
}, headers=h1)
print("CREATE DAILY", r.status_code)
daily_id = r.json()["id"] if r.status_code==200 else None
old_daily_time = r.json()["remind_at"] if r.status_code==200 else None
if daily_id:
    r = client.put(f"/api/reminders/{daily_id}", json={"is_completed": True}, headers=h1)
    print("COMPLETE DAILY", r.status_code, r.json().get("is_completed"), r.json().get("remind_at"))
    print("  old was", old_daily_time)
    r = client.get("/api/reminders/completions", headers=h1)
    print("COMPLETIONS COUNT", len(r.json()) if r.status_code==200 else r.text)

# create weekly
r = client.post("/api/reminders", json={
    "title":"Haftalik test",
    "remind_at": (now + datetime.timedelta(hours=3)).isoformat(),
    "category":"İlaç",
    "recurrence":"weekly"
}, headers=h1)
print("CREATE WEEKLY", r.status_code)
weekly_id = r.json()["id"] if r.status_code==200 else None
old_weekly_time = r.json()["remind_at"] if r.status_code==200 else None
if weekly_id:
    r = client.put(f"/api/reminders/{weekly_id}", json={"is_completed": True}, headers=h1)
    print("COMPLETE WEEKLY", r.status_code, r.json().get("is_completed"), r.json().get("remind_at"))
    print("  old was", old_weekly_time)

# test duplicate completion: try to complete once_id again? once_id is completed (once stays completed). Try putting is_completed true again - should not duplicate? Our logic only records on false->true transition.
if once_id:
    r = client.put(f"/api/reminders/{once_id}", json={"is_completed": True}, headers=h1)
    print("COMPLETE ONCE AGAIN", r.status_code)
    r = client.get("/api/reminders/completions", headers=h1)
    # count how many for "Tek seferlik test"? rough check
    comps = r.json() if r.status_code==200 else []
    count_once = sum(1 for c in comps if c.get("title")=="Tek seferlik test")
    print("COUNT Tek seferlik test completions:", count_once)
