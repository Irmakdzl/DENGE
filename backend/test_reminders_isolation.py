from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

# user A
r = client.post("/api/auth/register", json={"email":"remisoA@example.com","password":"Test1234!","full_name":"A"})
if r.status_code != 200:
    r = client.post("/api/auth/login", json={"email":"remisoA@example.com","password":"Test1234!"})
tokenA = r.json()["access_token"]
hA = {"Authorization": f"Bearer {tokenA}"}

# user B
r = client.post("/api/auth/register", json={"email":"remisoB@example.com","password":"Test1234!","full_name":"B"})
if r.status_code != 200:
    r = client.post("/api/auth/login", json={"email":"remisoB@example.com","password":"Test1234!"})
tokenB = r.json()["access_token"]
hB = {"Authorization": f"Bearer {tokenB}"}

# A creates reminder
import datetime
now = datetime.datetime.now(datetime.timezone.utc)
r = client.post("/api/reminders", json={"title":"A only reminder","remind_at": (now+datetime.timedelta(hours=1)).isoformat(),"category":"Diğer","recurrence":"once"}, headers=hA)
print("A create", r.status_code)
remA_id = r.json()["id"] if r.status_code==200 else None

# B lists reminders - should not see A's
r = client.get("/api/reminders", headers=hB)
print("B list count", len(r.json()) if r.status_code==200 else r.text)
b_titles = [x["title"] for x in r.json()] if r.status_code==200 else []
print("B sees A title?", "A only reminder" in b_titles)

# B tries to complete A's reminder - should fail (404)
if remA_id:
    r = client.put(f"/api/reminders/{remA_id}", json={"is_completed": True}, headers=hB)
    print("B complete A reminder status", r.status_code)

# A completes and creates completion; B completions list should be empty of A's
if remA_id:
    r = client.put(f"/api/reminders/{remA_id}", json={"is_completed": True}, headers=hA)
    print("A complete status", r.status_code)
r = client.get("/api/reminders/completions", headers=hB)
bcomps = r.json() if r.status_code==200 else []
print("B completions count", len(bcomps), "has A title?", any(c.get("title")=="A only reminder" for c in bcomps))
