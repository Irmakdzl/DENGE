import { Routes, Route, Link, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import axios from 'axios'

type User = { id: number; email: string; full_name?: string | null }
type Task = { id: number; title: string; description?: string | null; due_date?: string | null; priority: string; is_completed: boolean }
type Reminder = {
  id: number
  title: string
  description?: string | null
  remind_at: string
  category: string
  recurrence: string
  is_active: boolean
  is_completed: boolean
  completed_at?: string | null
  postponed_until?: string | null
}
type ReminderCompletion = {
  id: number
  reminder_id: number | null
  title: string
  category: string
  completed_at: string
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('denge_token')
    if (!token) { setLoading(false); return }
    axios.get('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setUser(res.data))
      .catch(() => localStorage.removeItem('denge_token'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="min-h-screen flex items-center justify-center text-forest">Yükleniyor...</div>

  return (
    <div className="min-h-screen bg-ivory text-forest">
      <header className="px-6 py-4 border-b border-soft-sage/40 flex items-center justify-between">
        <Link to="/" className="font-serif text-2xl tracking-tight">DENGE</Link>
        <nav className="flex gap-4 items-center">
          {user ? (
            <>
              <span className="text-sm">Merhaba, {user.full_name || user.email}</span>
              <button
                className="px-3 py-1.5 rounded-md bg-forest text-ivory text-sm"
                onClick={() => { localStorage.removeItem('denge_token'); setUser(null); }}
              >
                Çıkış
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm underline-offset-4 hover:underline">Giriş</Link>
              <Link to="/register" className="px-3 py-1.5 rounded-md bg-forest text-ivory text-sm">Kayıt Ol</Link>
            </>
          )}
        </nav>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-8">
        <Routes>
          <Route path="/" element={user ? <Dashboard user={user} /> : <Landing />} />
          <Route path="/login" element={<Login onLogin={setUser} />} />
          <Route path="/register" element={<Register onLogin={setUser} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function Landing() {
  return (
    <section className="py-12">
      <p className="text-deep-sage uppercase tracking-widest text-xs mb-3">Yapay zekâ destekli kişisel yaşam asistanı</p>
      <h1 className="font-serif text-4xl md:text-5xl leading-tight max-w-2xl">Küçük adımlarla, daha dengeli bir gün.</h1>
      <p className="mt-4 text-deep-sage max-w-xl">DENGE; görevlerini, hatırlatmalarını ve alışkanlıklarını düzenlemeni destekler. Kusursuz olmak zorunda değilsin.</p>
      <div className="mt-8 flex gap-3">
        <Link to="/register" className="px-5 py-3 rounded-md bg-forest text-ivory">Ücretsiz başla</Link>
        <Link to="/login" className="px-5 py-3 rounded-md border border-forest text-forest">Giriş yap</Link>
      </div>
    </section>
  )
}

function Dashboard({ user }: { user: User }) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [title, setTitle] = useState('')
  const [loadingTasks, setLoadingTasks] = useState(false)
  const [error, setError] = useState('')
  const [profileName, setProfileName] = useState(user.full_name || '')
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [profileMsg, setProfileMsg] = useState('')

  // reminders
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [rTitle, setRTitle] = useState('')
  const [rDateTime, setRDateTime] = useState('')
  const [rCategory, setRCategory] = useState('Diğer')
  const [rRecurrence, setRRecurrence] = useState('once')
  const [completions, setCompletions] = useState<ReminderCompletion[]>([])

  const token = () => localStorage.getItem('denge_token') || ''

  const loadTasks = async () => {
    setLoadingTasks(true)
    setError('')
    try {
      const res = await axios.get('/api/tasks', { headers: { Authorization: `Bearer ${token()}` } })
      setTasks(res.data)
    } catch (e: any) {
      setError('Görevler yüklenemedi.')
    } finally {
      setLoadingTasks(false)
    }
  }

  const loadReminders = async () => {
    try {
      const res = await axios.get('/api/reminders', { headers: { Authorization: `Bearer ${token()}` } })
      setReminders(res.data)
    } catch (e: any) {
      // keep silent
    }
  }
  const loadCompletions = async () => {
    try {
      const res = await axios.get('/api/reminders/completions', { headers: { Authorization: `Bearer ${token()}` } })
      setCompletions(res.data)
    } catch (e: any) {
      // keep silent
    }
  }

  useEffect(() => { loadTasks(); loadReminders(); loadCompletions() }, [])

  useEffect(() => {
    if (!('Notification' in window)) return
    if (Notification.permission !== 'granted') return
    const nowt = new Date()
    reminders.forEach(r => {
      if (!r.is_completed && new Date(r.remind_at) <= nowt) {
        try { new Notification('DENGE Hatırlatma', { body: r.title }) } catch {}
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminders])

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setError('')
    try {
      await axios.post('/api/tasks', { title: title.trim(), priority: 'medium' }, { headers: { Authorization: `Bearer ${token()}` } })
      setTitle('')
      await loadTasks()
    } catch (e: any) {
      setError('Görev eklenemedi.')
    }
  }

  const toggleTask = async (task: Task) => {
    setError('')
    try {
      await axios.put(`/api/tasks/${task.id}`, { is_completed: !task.is_completed }, { headers: { Authorization: `Bearer ${token()}` } })
      await loadTasks()
    } catch (e: any) {
      setError('Görev güncellenemedi.')
    }
  }

  const deleteTask = async (taskId: number) => {
    setError('')
    try {
      await axios.delete(`/api/tasks/${taskId}`, { headers: { Authorization: `Bearer ${token()}` } })
      await loadTasks()
    } catch (e: any) {
      setError('Görev silinemedi.')
    }
  }

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rTitle.trim() || !rDateTime) { setError('Hatırlatma başlığı ve tarih/saat gerekli.'); return }
    setError('')
    try {
      await axios.post('/api/reminders', {
        title: rTitle.trim(),
        remind_at: new Date(rDateTime).toISOString(),
        category: rCategory,
        recurrence: rRecurrence,
        is_active: true,
      }, { headers: { Authorization: `Bearer ${token()}` } })
      setRTitle(''); setRDateTime(''); setRCategory('Diğer'); setRRecurrence('once')
      await loadReminders()
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Hatırlatma eklenemedi.')
    }
  }

  const toggleReminderDone = async (rem: Reminder) => {
    setError('')
    try {
      await axios.put(`/api/reminders/${rem.id}`, { is_completed: !rem.is_completed }, { headers: { Authorization: `Bearer ${token()}` } })
      await loadReminders()
      await loadCompletions()
    } catch (e: any) {
      setError('Hatırlatma güncellenemedi.')
    }
  }

  const deleteReminder = async (id: number) => {
    setError('')
    try {
      await axios.delete(`/api/reminders/${id}`, { headers: { Authorization: `Bearer ${token()}` } })
      await loadReminders()
    } catch (e: any) {
      setError('Hatırlatma silinemedi.')
    }
  }

  const postponeReminder = async (id: number, newDateTime: string) => {
    if (!newDateTime) return
    setError('')
    try {
      const iso = new Date(newDateTime).toISOString()
      await axios.put(`/api/reminders/${id}`, { remind_at: iso, postponed_until: iso }, { headers: { Authorization: `Bearer ${token()}` } })
      await loadReminders()
    } catch (e: any) {
      setError('Hatırlatma ertelenemedi.')
    }
  }

  const requestNotifPermission = async () => {
    if (!('Notification' in window)) { alert('Tarayıcı bildirimleri desteklemiyor.'); return }
    const p = await Notification.requestPermission()
    if (p !== 'granted') alert('Bildirim izni verilmedi. İzin vermeseniz de uygulama çalışır.')
  }

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileMsg('')
    try {
      await axios.put('/api/auth/me', { full_name: profileName }, { headers: { Authorization: `Bearer ${token()}` } })
      setProfileMsg('Profil güncellendi.')
    } catch (e: any) {
      setProfileMsg(e?.response?.data?.detail || 'Profil güncellenemedi.')
    }
  }
  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileMsg('')
    try {
      await axios.post('/api/auth/change-password', { current_password: currentPw, new_password: newPw }, { headers: { Authorization: `Bearer ${token()}` } })
      setCurrentPw(''); setNewPw('')
      setProfileMsg('Şifre değiştirildi.')
    } catch (e: any) {
      setProfileMsg(e?.response?.data?.detail || 'Şifre değiştirilemedi.')
    }
  }

  const now = new Date()
  const upcomingReminders = reminders.filter(r => !r.is_completed && new Date(r.remind_at) >= now)
  const pastReminders = reminders.filter(r => r.is_completed || new Date(r.remind_at) < now)

  return (
    <section>
      <h2 className="font-serif text-3xl mb-2">Merhaba{user.full_name ? `, ${user.full_name}` : ''}</h2>
      <p className="text-deep-sage mb-2">Bugün için küçük bir adım atmaya ne dersin?</p>
      <p className="text-sm text-deep-sage mb-6">Yaklaşan hatırlatma: {upcomingReminders.length}</p>

      {error && <p className="text-sm text-red-700 mb-3">{error}</p>}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="p-5 rounded-lg border border-soft-sage/50 bg-white/60">
          <h3 className="font-serif text-xl mb-3">Görevler</h3>
          <form onSubmit={addTask} className="flex flex-col sm:flex-row gap-2 mb-4">
            <input
              className="flex-1 border border-soft-sage rounded-md px-3 py-2 bg-white"
              placeholder="Yeni görev..."
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
            <button className="px-4 py-2 rounded-md bg-forest text-ivory" type="submit">Ekle</button>
          </form>
          {loadingTasks ? (
            <p className="text-sm text-deep-sage">Yükleniyor...</p>
          ) : tasks.length === 0 ? (
            <p className="text-sm text-deep-sage">Henüz görev yok. İlk küçük adımını ekle.</p>
          ) : (
            <ul className="space-y-2">
              {tasks.map(t => (
                <li key={t.id} className="flex items-center justify-between gap-3 border border-soft-sage/40 rounded-md px-3 py-2">
                  <label className="flex items-center gap-2 flex-1 cursor-pointer">
                    <input type="checkbox" checked={t.is_completed} onChange={() => toggleTask(t)} />
                    <span className={t.is_completed ? 'line-through text-deep-sage' : ''}>{t.title}</span>
                  </label>
                  <button className="text-sm text-red-700 underline-offset-2 hover:underline" onClick={() => deleteTask(t.id)}>Sil</button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="p-5 rounded-lg border border-soft-sage/50 bg-white/60">
          <h3 className="font-serif text-xl mb-3">Hatırlatmalar</h3>
          <p className="text-xs text-deep-sage mb-2">Bildirimler tarayıcı/cihaz bildirimini garanti etmez; bu bir hatırlatma listesi görünümüdür. Tarayıcı kapalıyken bildirim gelmez.</p>
          <button type="button" className="text-xs underline text-forest mb-3" onClick={requestNotifPermission}>Bildirim izni iste</button>
          <form onSubmit={addReminder} className="space-y-2 mb-4">
            <input className="w-full border border-soft-sage rounded-md px-3 py-2 bg-white" placeholder="Başlık (örn. İlaç)" value={rTitle} onChange={e=>setRTitle(e.target.value)} />
            <input className="w-full border border-soft-sage rounded-md px-3 py-2 bg-white" type="datetime-local" value={rDateTime} onChange={e=>setRDateTime(e.target.value)} />
            <div className="flex gap-2">
              <select className="flex-1 border border-soft-sage rounded-md px-2 py-2 bg-white text-sm" value={rCategory} onChange={e=>setRCategory(e.target.value)}>
                <option>İlaç</option><option>Ders</option><option>Kişisel</option><option>Günlük işler</option><option>Diğer</option>
              </select>
              <select className="flex-1 border border-soft-sage rounded-md px-2 py-2 bg-white text-sm" value={rRecurrence} onChange={e=>setRRecurrence(e.target.value)}>
                <option value="once">Tek seferlik</option><option value="daily">Her gün</option><option value="weekly">Haftalık</option>
              </select>
            </div>
            <button className="px-4 py-2 rounded-md bg-forest text-ivory text-sm" type="submit">Hatırlatma ekle</button>
          </form>
          <div className="mb-2">
            <p className="text-sm font-medium mb-1">Yaklaşan</p>
            {upcomingReminders.length === 0 ? <p className="text-sm text-deep-sage">Yaklaşan hatırlatma yok.</p> : (
              <ul className="space-y-2">
                {upcomingReminders.slice(0,5).map(r => (
                  <li key={r.id} className="border border-soft-sage/40 rounded-md px-3 py-2 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="font-medium">{r.title}</span>
                      <button className="text-red-700 hover:underline" onClick={()=>deleteReminder(r.id)}>Sil</button>
                    </div>
                    <div className="text-deep-sage">{r.category} • {new Date(r.remind_at).toLocaleString('tr-TR')}</div>
                    <div className="flex flex-wrap items-center gap-3 mt-1">
                      <label className="flex items-center gap-2"><input type="checkbox" checked={r.is_completed} onChange={()=>toggleReminderDone(r)} /> Tamamlandı</label>
                      <button className="text-forest underline-offset-2 hover:underline" onClick={()=>{
                        const v = prompt('Yeni tarih/saat (YYYY-MM-DDTHH:mm):', '')
                        if (v) postponeReminder(r.id, v)
                      }}>Ertele</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="mb-3">
            <p className="text-sm font-medium mb-1">Geçmiş/Tamamlanan (listede)</p>
            {pastReminders.length === 0 ? <p className="text-sm text-deep-sage">Kayıt yok.</p> : (
              <ul className="space-y-2">
                {pastReminders.slice(0,5).map(r => (
                  <li key={r.id} className="border border-soft-sage/40 rounded-md px-3 py-2 text-sm opacity-80">
                    <div className="flex justify-between gap-2">
                      <span className={r.is_completed ? 'line-through' : ''}>{r.title}</span>
                      <button className="text-red-700 hover:underline" onClick={()=>deleteReminder(r.id)}>Sil</button>
                    </div>
                    <div className="text-deep-sage">{r.category} • {new Date(r.remind_at).toLocaleString('tr-TR')}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="text-sm font-medium mb-1">Tamamlanma Geçmişi</p>
            {completions.length === 0 ? <p className="text-sm text-deep-sage">Henüz tamamlanma kaydı yok.</p> : (
              <ul className="space-y-2">
                {completions.slice(0,10).map(c => (
                  <li key={c.id} className="border border-soft-sage/40 rounded-md px-3 py-2 text-sm">
                    <div className="font-medium">{c.title}</div>
                    <div className="text-deep-sage">{c.category} • {new Date(c.completed_at).toLocaleString('tr-TR')}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="p-5 rounded-lg border border-soft-sage/50 bg-white/60">
          <h3 className="font-serif text-xl mb-3">Profil</h3>
          <form onSubmit={saveProfile} className="space-y-2 mb-4">
            <label className="block text-sm">Ad Soyad</label>
            <input className="w-full border border-soft-sage rounded-md px-3 py-2 bg-white" value={profileName} onChange={e=>setProfileName(e.target.value)} />
            <button className="px-4 py-2 rounded-md bg-forest text-ivory text-sm" type="submit">Profili kaydet</button>
          </form>
          <form onSubmit={changePassword} className="space-y-2">
            <p className="text-sm font-medium">Şifre değiştir</p>
            <input className="w-full border border-soft-sage rounded-md px-3 py-2 bg-white" type="password" placeholder="Mevcut şifre" value={currentPw} onChange={e=>setCurrentPw(e.target.value)} />
            <input className="w-full border border-soft-sage rounded-md px-3 py-2 bg-white" type="password" placeholder="Yeni şifre (min 6)" value={newPw} onChange={e=>setNewPw(e.target.value)} />
            <button className="px-4 py-2 rounded-md border border-forest text-forest text-sm" type="submit">Şifreyi değiştir</button>
          </form>
          {profileMsg && <p className="text-sm mt-2 text-deep-sage">{profileMsg}</p>}
        </div>
        <div className="p-5 rounded-lg border border-soft-sage/50 bg-white/60">
          <h3 className="font-serif text-xl mb-3">Aktivite önerileri (örnek)</h3>
          <p className="text-sm text-deep-sage mb-2">Kısa bir mola için fikirler:</p>
          <ul className="text-sm list-disc list-inside space-y-1 text-forest">
            <li>5 dakika nefes egzersizi (ev)</li>
            <li>Kısa yürüyüş (dışarı)</li>
            <li>Bir sayfa kitap oku (ev)</li>
            <li>Müzik dinleyip esneme (ev)</li>
          </ul>
          <p className="text-xs text-deep-sage mt-3">Not: Bu liste örnektir; kişiselleştirme sonraki sürümlerde geliştirilebilir.</p>
        </div>
      </div>
    </section>
  )
}

function Login({ onLogin }: { onLogin: (u: User) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const res = await axios.post('/api/auth/login', { email, password })
      localStorage.setItem('denge_token', res.data.access_token)
      const me = await axios.get('/api/auth/me', { headers: { Authorization: `Bearer ${res.data.access_token}` } })
      onLogin(me.data)
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Giriş başarısız.')
    }
  }

  return (
    <div className="max-w-md">
      <h2 className="font-serif text-3xl mb-6">Giriş yap</h2>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-sm mb-1">E-posta</label>
          <input className="w-full border border-soft-sage rounded-md px-3 py-2 bg-white" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm mb-1">Parola</label>
          <input className="w-full border border-soft-sage rounded-md px-3 py-2 bg-white" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
        </div>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button className="px-4 py-2 rounded-md bg-forest text-ivory">Giriş</button>
      </form>
    </div>
  )
}

function Register({ onLogin }: { onLogin: (u: User) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const res = await axios.post('/api/auth/register', { email, password, full_name: fullName || undefined })
      localStorage.setItem('denge_token', res.data.access_token)
      const me = await axios.get('/api/auth/me', { headers: { Authorization: `Bearer ${res.data.access_token}` } })
      onLogin(me.data)
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Kayıt başarısız.')
    }
  }

  return (
    <div className="max-w-md">
      <h2 className="font-serif text-3xl mb-6">Kayıt ol</h2>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-sm mb-1">Ad Soyad (opsiyonel)</label>
          <input className="w-full border border-soft-sage rounded-md px-3 py-2 bg-white" value={fullName} onChange={e=>setFullName(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm mb-1">E-posta</label>
          <input className="w-full border border-soft-sage rounded-md px-3 py-2 bg-white" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm mb-1">Parola</label>
          <input className="w-full border border-soft-sage rounded-md px-3 py-2 bg-white" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
        </div>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button className="px-4 py-2 rounded-md bg-forest text-ivory">Hesap oluştur</button>
      </form>
    </div>
  )
}

export default App
