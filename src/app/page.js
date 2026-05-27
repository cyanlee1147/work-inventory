'use client'
import { useState, useEffect, useCallback } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import * as XLSX from 'xlsx'

const CATEGORIES = ['會議', '文件撰寫', '開發/技術', '溝通協調', '審核/簽核', '規劃/策略', '教育訓練', '其他']
const CAT_COLOR  = { '會議':'blue','文件撰寫':'teal','開發/技術':'purple','溝通協調':'amber','審核/簽核':'coral','規劃/策略':'green','教育訓練':'blue','其他':'gray' }

function nowTime() { const n=new Date(); return `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}` }
function todayDate() { return new Date().toISOString().slice(0,10) }
function fmtDate(d) { const days=['日','一','二','三','四','五','六']; const dt=new Date(d+'T00:00:00'); return `${d}（週${days[dt.getDay()]}）` }

export default function Home() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [tab,       setTab]       = useState('record')
  const [entries,   setEntries]   = useState([])
  const [loading,   setLoading]   = useState(true)
  const [saving,    setSaving]    = useState(false)
  const [msg,       setMsg]       = useState({ text:'', ok:true })
  const [filterCat, setFilterCat] = useState('')
  const [form, setForm] = useState({ date:todayDate(), start:nowTime(), end:'', cat:'', desc:'', tasks:'' })

  useEffect(() => { if (status==='unauthenticated') router.push('/login') }, [status, router])

  const loadEntries = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/entries')
      if (!res.ok) throw new Error('載入失敗')
      setEntries(await res.json())
    } catch(e) { showMsg(e.message, false) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { if (status==='authenticated') loadEntries() }, [status, loadEntries])

  function showMsg(text, ok=true) { setMsg({text,ok}); setTimeout(()=>setMsg({text:'',ok:true}),3000) }
  function setF(k,v) { setForm(f=>({...f,[k]:v})) }

  async function handleAdd() {
    if (!form.date||!form.start||!form.desc.trim()) { showMsg('請填寫日期、開始時間與工作內容',false); return }
    setSaving(true)
    try {
      const res = await fetch('/api/entries',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(form) })
      if (!res.ok) { const d=await res.json(); throw new Error(d.error) }
      showMsg('✓ 已儲存到 Notion')
      setForm(f=>({...f, start:nowTime(), end:'', desc:'', tasks:''}))
      await loadEntries()
    } catch(e) { showMsg(e.message,false) }
    finally { setSaving(false) }
  }

  async function handleDelete(id) {
    if (!confirm('確定刪除這筆紀錄？')) return
    try {
      await fetch(`/api/entries/${id}`,{method:'DELETE'})
      setEntries(e=>e.filter(x=>x.id!==id))
    } catch(e) { showMsg('刪除失敗',false) }
  }

  const today        = todayDate()
  const todayEntries = entries.filter(e=>e.date===today).sort((a,b)=>a.start.localeCompare(b.start))
  const filtered     = filterCat ? entries.filter(e=>e.cat===filterCat) : entries
  const byDate       = filtered.reduce((acc,e)=>{ acc[e.date]=acc[e.date]||[]; acc[e.date].push(e); return acc },{})
  const days         = [...new Set(entries.map(e=>e.date))].length
  const total        = entries.length
  const catCount     = entries.reduce((a,e)=>{ a[e.cat||'其他']=(a[e.cat||'其他']||0)+1; return a },{})
  const topCat       = Object.entries(catCount).sort((a,b)=>b[1]-a[1])[0]
  const allTasks     = entries.flatMap(e=>e.tasks?e.tasks.split(',').map(t=>t.trim()).filter(Boolean):[])
  const taskCount    = allTasks.reduce((a,t)=>{ a[t]=(a[t]||0)+1; return a },{})

  const SLOTS = [['上午 07–09',[7,9]],['上午 09–11',[9,11]],['上午 11–13',[11,13]],['下午 13–15',[13,15]],['下午 15–17',[15,17]],['傍晚 17–19',[17,19]],['其他時段',[0,0]]]
  const slotCount = SLOTS.reduce((a,[l])=>{ a[l]=0; return a },{})
  entries.forEach(e=>{ const h=parseInt((e.start||'00').split(':')[0]); let m=false; SLOTS.forEach(([l,[s,en]])=>{ if(en>0&&h>=s&&h<en){slotCount[l]++;m=true} }); if(!m)slotCount['其他時段']++ })
  const maxSlot = Math.max(...Object.values(slotCount),1)

  function exportExcel() {
    if (!total) { alert('尚無紀錄可匯出'); return }
    const wb   = XLSX.utils.book_new()
    const sorted = [...entries].sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start))
    const detail = [['日期','開始時間','結束時間','工作類別','工作內容','負責任務']]
    sorted.forEach(e=>detail.push([e.date,e.start,e.end,e.cat,e.desc,e.tasks]))
    const ws1=XLSX.utils.aoa_to_sheet(detail); ws1['!cols']=[{wch:12},{wch:10},{wch:10},{wch:12},{wch:40},{wch:30}]
    XLSX.utils.book_append_sheet(wb,ws1,'工作紀錄明細')
    const catRows=[['工作類別','次數','佔比']]
    Object.entries(catCount).sort((a,b)=>b[1]-a[1]).forEach(([c,n])=>catRows.push([c,n,(n/total*100).toFixed(1)+'%']))
    const ws2=XLSX.utils.aoa_to_sheet(catRows); ws2['!cols']=[{wch:14},{wch:8},{wch:10}]
    XLSX.utils.book_append_sheet(wb,ws2,'類別統計')
    const taskRows=[['任務／專案','出現次數']]
    Object.entries(taskCount).sort((a,b)=>b[1]-a[1]).forEach(([t,c])=>taskRows.push([t,c]))
    const ws3=XLSX.utils.aoa_to_sheet(taskRows); ws3['!cols']=[{wch:28},{wch:10}]
    XLSX.utils.book_append_sheet(wb,ws3,'任務清單')
    XLSX.writeFile(wb,`工作盤點_${today}.xlsx`)
  }

  function EntryItem({e}) {
    const timeStr = e.end?`${e.start}–${e.end}`:e.start
    return (
      <div className="entry-item">
        <span className="time-badge">{timeStr}</span>
        <div className="entry-body">
          {e.cat&&<span className={`tag tag-${CAT_COLOR[e.cat]||'gray'}`}>{e.cat}</span>}
          {' '}{e.desc}
          {e.tasks&&<div className="task-tags">{e.tasks.split(',').map(t=>t.trim()).filter(Boolean).map(t=><span key={t} className="tag tag-gray">{t}</span>)}</div>}
        </div>
        <button className="btn btn-sm btn-danger" onClick={()=>handleDelete(e.id)}>✕</button>
      </div>
    )
  }

  if (status==='loading'||status==='unauthenticated') {
    return <div className="empty" style={{paddingTop:'40vh'}}><span className="spinner"></span> 載入中…</div>
  }

  return (
    <div className="app">
      <div className="user-bar">
        <div>
          <span className="app-title">📋 員工工作盤點</span>
          <span className="app-sub" style={{marginLeft:'10px'}}>資料同步至 Notion</span>
        </div>
        <div className="user-info">
          {session.user.image && <img src={session.user.image} alt="avatar" className="avatar"/>}
          <span className="user-name">{session.user.name}</span>
          <button className="btn btn-sm" onClick={()=>signOut({callbackUrl:'/login'})}>登出</button>
        </div>
      </div>

      <div className="tabs">
        {[['record','記錄工作'],['history','歷史紀錄'],['analysis','工作分析']].map(([k,label])=>(
          <button key={k} className={`tab${tab===k?' active':''}`} onClick={()=>setTab(k)}>{label}</button>
        ))}
      </div>

      {tab==='record'&&(
        <>
          <div className="card">
            <p className="section-label">新增工作紀錄</p>
            <div className="form-grid-21">
              <div><label>日期</label><input type="date" value={form.date} onChange={e=>setF('date',e.target.value)}/></div>
              <div><label>開始 – 結束時間</label>
                <div className="time-row">
                  <input type="time" value={form.start} onChange={e=>setF('start',e.target.value)}/>
                  <span className="time-sep">–</span>
                  <input type="time" value={form.end} onChange={e=>setF('end',e.target.value)}/>
                </div>
              </div>
            </div>
            <div className="form-group"><label>工作類別</label>
              <select value={form.cat} onChange={e=>setF('cat',e.target.value)}>
                <option value="">-- 選擇類別 --</option>
                {CATEGORIES.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group"><label>工作內容描述</label>
              <textarea value={form.desc} onChange={e=>setF('desc',e.target.value)} placeholder="例：與 PM 討論 Q3 產品路線圖…"/>
            </div>
            <div className="form-group"><label>負責任務／專案（選填，逗號分隔）</label>
              <input type="text" value={form.tasks} onChange={e=>setF('tasks',e.target.value)} placeholder="例：OKR報告, 系統改版"/>
            </div>
            <div className="btn-row">
              <span></span>
              <button className="btn btn-primary" onClick={handleAdd} disabled={saving}>
                {saving&&<span className="spinner"></span>}{saving?'儲存中…':'＋ 新增紀錄'}
              </button>
            </div>
            <div className={msg.ok?'msg-ok':'msg-err'}>{msg.text}</div>
          </div>
          <div className="card">
            <p className="section-label">今日紀錄</p>
            {loading?<p className="empty"><span className="spinner"></span>載入中…</p>
              :todayEntries.length===0?<p className="empty">尚無今日紀錄</p>
              :todayEntries.map(e=><EntryItem key={e.id} e={e}/>)}
          </div>
        </>
      )}

      {tab==='history'&&(
        <>
          <div className="filter-row">
            <p className="section-label" style={{margin:0}}>全部紀錄</p>
            <select value={filterCat} onChange={e=>setFilterCat(e.target.value)}>
              <option value="">全部類別</option>
              {CATEGORIES.map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
          {loading?<p className="empty"><span className="spinner"></span>載入中…</p>
            :Object.keys(byDate).length===0?<p className="empty">尚無紀錄</p>
            :Object.keys(byDate).sort((a,b)=>b.localeCompare(a)).map(date=>(
              <div key={date} className="card">
                <div className="day-hdr"><span>{fmtDate(date)}</span><span>{byDate[date].length} 筆</span></div>
                {byDate[date].sort((a,b)=>a.start.localeCompare(b.start)).map(e=><EntryItem key={e.id} e={e}/>)}
              </div>
            ))
          }
        </>
      )}

      {tab==='analysis'&&(
        <>
          <div className="notice">累積至少 3 天紀錄後，分析結果更準確。</div>
          <div className="stat-grid">
            <div className="stat-card"><div className="stat-lbl">累積天數</div><div className="stat-num">{days}</div></div>
            <div className="stat-card"><div className="stat-lbl">總筆數</div><div className="stat-num">{total}</div></div>
            <div className="stat-card"><div className="stat-lbl">最常做的事</div><div className="stat-num" style={{fontSize:'1rem'}}>{topCat?topCat[0]:'—'}</div></div>
            <div className="stat-card"><div className="stat-lbl">負責任務數</div><div className="stat-num">{Object.keys(taskCount).length}</div></div>
          </div>
          {total>0&&(
            <div className="card">
              <div className="a-block">
                <div className="a-title">⏰ 工作時段分佈</div>
                {SLOTS.map(([label])=>(
                  <div key={label} className="bar-row">
                    <span className="bar-lbl">{label}</span>
                    <div className="bar-track"><div className="bar-fill" style={{width:`${Math.round(slotCount[label]/maxSlot*100)}%`}}></div></div>
                    <span className="bar-cnt">{slotCount[label]}</span>
                  </div>
                ))}
              </div>
              <div className="a-block">
                <div className="a-title">🏷 工作類別分佈</div>
                {Object.entries(catCount).sort((a,b)=>b[1]-a[1]).map(([cat,cnt])=>(
                  <div key={cat} className="bar-row">
                    <span className="bar-lbl">{cat}</span>
                    <div className="bar-track"><div className="bar-fill bar-fill-blue" style={{width:`${Math.round(cnt/total*100)}%`}}></div></div>
                    <span className="bar-cnt">{Math.round(cnt/total*100)}%</span>
                  </div>
                ))}
              </div>
              {Object.keys(taskCount).length>0&&(
                <div className="a-block">
                  <div className="a-title">💼 我負責的任務／專案</div>
                  <div>{Object.entries(taskCount).sort((a,b)=>b[1]-a[1]).map(([t,c])=>(
                    <span key={t} className="task-chip">{t}<span className="chip-cnt">{c}</span></span>
                  ))}</div>
                </div>
              )}
            </div>
          )}
          <div style={{textAlign:'right',marginTop:'1rem'}}>
            <button className="btn btn-primary" onClick={exportExcel}>⬇ 下載 Excel 報表</button>
          </div>
        </>
      )}
    </div>
  )
}
