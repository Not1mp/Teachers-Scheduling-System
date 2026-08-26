import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';

const DAYS  = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
const SLOTS = [
  {value:1,label:'8:00–9:00'  },{value:2,label:'9:00–10:00' },
  {value:3,label:'10:00–11:00'},{value:4,label:'11:00–12:00'},
  {value:5,label:'12:00–1:00' },{value:6,label:'1:00–2:00'  },
  {value:7,label:'2:00–3:00'  },{value:8,label:'3:00–4:00'  },
];
const MAX_DAY=6, MAX_WEEK=28;

const C = {
  bg:'#f0f4f8', navy:'#1a2340',
  purple:'#7c3aed', purpleL:'#f5f3ff', purpleB:'#ddd6fe',
  blue:'#2563eb',   blueL:'#eff6ff',
  green:'#059669',  greenL:'#ecfdf5',  greenB:'#6ee7b7',
  red:'#ef4444',    redL:'#fef2f2',    redB:'#fca5a5',
  amber:'#d97706',  amberL:'#fffbeb',  amberB:'#fcd34d',
  white:'#fff',     text:'#1e293b',    sub:'#475569',
  muted:'#64748b',  border:'#e2e8f0',
};

const inp = {
  padding:'10px 13px', border:`1.5px solid ${C.border}`,
  borderRadius:'8px', fontSize:'14px', color:C.text,
  background:C.white, width:'100%', outline:'none', boxSizing:'border-box',
};

const lbl = {
  display:'block', fontSize:'11px', fontWeight:'700', color:C.muted,
  textTransform:'uppercase', letterSpacing:'0.6px', marginBottom:'5px',
};

const card = {
  background:C.white, borderRadius:'14px',
  border:`1px solid ${C.border}`,
  boxShadow:'0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.04)',
};

const thS = {
  padding:'9px 14px', textAlign:'left', background:'#f8fafc',
  color:C.muted, fontWeight:'700', fontSize:'11px',
  textTransform:'uppercase', letterSpacing:'0.5px',
  borderBottom:`2px solid ${C.border}`,
};

const tdS = {
  padding:'11px 14px', borderBottom:`1px solid ${C.border}`,
  fontSize:'13px', color:C.text,
};

const btnDel = {
  padding:'5px 12px', background:C.redL, color:C.red,
  border:`1px solid ${C.redB}`, borderRadius:'6px',
  fontSize:'12px', fontWeight:'600', cursor:'pointer',
};

// ── Schedule error component ──────────────────────────────────────
function SchedErr({ msg, onClose }) {
  if (!msg) return null;
  const isWarn = msg.includes('Lunch')||msg.includes('Daily')||msg.includes('Weekly')||msg.includes('select')||msg.includes('Select');
  const icon   = msg.includes('Daily')?'📅':msg.includes('Weekly')?'📊':msg.includes('Lunch')?'🍽️':msg.includes('occupied')?'🚫':msg.includes('department')?'🏛️':'❌';
  const title  = msg.includes('Daily')?'Daily Limit (max 6/day)':msg.includes('Weekly')?'Weekly Limit (max 28/week)':msg.includes('Lunch')?'Lunch Break Conflict':msg.includes('occupied')?'Slot Already Occupied':msg.includes('department')?'Department Mismatch':'Error';
  const col    = isWarn?'#92400e':'#991b1b';
  return (
    <div style={{marginTop:'14px',background:isWarn?C.amberL:C.redL,border:`1.5px solid ${isWarn?C.amberB:C.redB}`,borderRadius:'11px',padding:'13px 16px',display:'flex',gap:'12px',alignItems:'flex-start',position:'relative'}}>
      <button onClick={onClose} style={{position:'absolute',top:'9px',right:'11px',background:'none',border:'none',fontSize:'17px',cursor:'pointer',color:col,opacity:.7}}>×</button>
      <div style={{width:'36px',height:'36px',borderRadius:'9px',background:isWarn?'#fde68a':'#fca5a5',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'19px',flexShrink:0}}>{icon}</div>
      <div style={{paddingRight:'20px'}}>
        <div style={{fontWeight:'700',fontSize:'13px',color:col,marginBottom:'3px'}}>{title}</div>
        <div style={{fontSize:'13px',color:isWarn?'#78350f':'#7f1d1d',lineHeight:'1.5'}}>{msg}</div>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────
export default function HodDashboard() {
  const navigate = useNavigate();
  const user     = JSON.parse(localStorage.getItem('user'));
  const deptId   = user?.department_id;

  const [deptName, setDeptName] = useState('');
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [rooms,    setRooms]    = useState([]);
  const [sched,    setSched]    = useState([]);

  const [subName, setSubName] = useState('');
  const [form,    setForm]    = useState({teacher_id:'',subject_id:'',room_id:'',day:'MONDAY',slot:1});
  const [sErr,    setSErr]    = useState('');

  const [srchDay,  setSrchDay]  = useState('MONDAY');
  const [srchSlot, setSrchSlot] = useState(1);
  const [freeRooms,setFreeRooms]= useState([]);
  const [searched, setSearched] = useState(false);

  const [ttRoom,  setTtRoom]  = useState('');
  const [ttData,  setTtData]  = useState([]);
  const [ttOpen,  setTtOpen]  = useState(false);

  const [flash, setFlash] = useState('');
  const [gErr,  setGErr]  = useState('');
  const [tab,   setTab]   = useState('schedule');

  useEffect(()=>{loadAll();},[]);
  function loadAll(){loadDept();loadTeachers();loadSubjects();loadRooms();loadSched();}
  function ok(m){setFlash(m);setGErr('');setTimeout(()=>setFlash(''),3000);}
  function err(m){setGErr(m);setFlash('');}
  function clrSErr(){setSErr('');}
  function clrGErr(){setGErr('');}

  async function loadDept()    {try{const r=await API.get('/departments');const d=r.data.find(x=>x.id==deptId);if(d)setDeptName(d.department_name);}catch{}}
  async function loadTeachers(){try{const r=await API.get(`/hod-teachers?department_id=${deptId}`);setTeachers(r.data);}catch{}}
  async function loadSubjects(){try{const r=await API.get(`/subjects?department_id=${deptId}`);setSubjects(r.data);}catch{}}
  async function loadRooms()   {try{const r=await API.get('/rooms');setRooms(r.data);}catch{}}
  async function loadSched()   {try{const r=await API.get(`/dept-schedule?department_id=${deptId}`);setSched(r.data);}catch{}}

  async function addSub(e){
    e.preventDefault();
    try{await API.post('/add-subject',{subject_name:subName,department_id:deptId});ok('Subject added!');setSubName('');loadSubjects();}
    catch(e){err(e.response?.data?.error||'Error');}
  }
  async function delSub(id){
    if(!window.confirm('Delete subject?'))return;
    try{await API.delete(`/subject/${id}`);ok('Deleted');loadSubjects();}
    catch(e){err(e.response?.data?.error||'Error');}
  }
  async function assign(e){
    e.preventDefault();clrSErr();
    if(!form.teacher_id){setSErr('Please select a teacher.');return;}
    if(!form.subject_id){setSErr('Please select a subject.');return;}
    if(!form.room_id)   {setSErr('Please select a room.');   return;}
    try{
      await API.post('/schedule',{...form,hod_department_id:deptId});
      ok('Schedule assigned!');
      setForm({teacher_id:'',subject_id:'',room_id:'',day:'MONDAY',slot:1});
      clrSErr();loadSched();
    }catch(e){setSErr(e.response?.data?.error||'Error');}
  }
  async function delEntry(id){
    if(!window.confirm('Remove?'))return;
    try{await API.delete(`/schedule/${id}`,{data:{hod_department_id:deptId}});ok('Removed');loadSched();}
    catch(e){err(e.response?.data?.error||'Error');}
  }
  async function searchRooms(e){
    e.preventDefault();
    try{const r=await API.get(`/empty-rooms?day=${srchDay}&slot=${srchSlot}`);setFreeRooms(r.data);setSearched(true);}
    catch{err('Error searching rooms');}
  }
  async function openTT(roomId){
    setTtRoom(roomId);
    try{const r=await API.get(`/room-schedule/${roomId}`);setTtData(r.data);setTtOpen(true);}
    catch{err('Error loading timetable');}
  }
  function logout(){localStorage.removeItem('user');navigate('/');}

  // derived
  const weeklyMap={};sched.forEach(s=>{weeklyMap[s.teacher_name]=(weeklyMap[s.teacher_name]||0)+1;});
  const dailyMap={};sched.filter(s=>s.day===form.day).forEach(s=>{dailyMap[s.teacher_name]=(dailyMap[s.teacher_name]||0)+1;});
  const todayName=['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'][new Date().getDay()];
  const ttRoomName=rooms.find(r=>String(r.id)===String(ttRoom))?.room_name||'';
  const ttGrid={};DAYS.forEach(d=>{ttGrid[d]={};SLOTS.forEach(s=>{ttGrid[d][s.value]=null;});});
  ttData.forEach(e=>{ttGrid[e.day][e.slot]=e;});

  const TABS=[
    {key:'schedule', label:'Schedule',   icon:'📅', count:sched.length},
    {key:'subjects', label:'Subjects',   icon:'📚', count:subjects.length},
    {key:'rooms',    label:'Find Rooms', icon:'🔍'},
    {key:'timetable',label:'Timetable',  icon:'🗓️'},
  ];

  return (
    <div style={{minHeight:'100vh',background:C.bg,fontFamily:"'Segoe UI',sans-serif"}}>

      {/* ══ TIMETABLE MODAL ══ */}
      {ttOpen&&(
        <div style={{position:'fixed',inset:0,zIndex:999,background:'rgba(0,0,0,0.55)',display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}}>
          <div style={{...card,width:'100%',maxWidth:'1100px',maxHeight:'92vh',overflow:'auto',boxShadow:'0 32px 80px rgba(0,0,0,0.35)',borderRadius:'16px'}}>
            {/* Modal header */}
            <div style={{padding:'16px 22px',borderBottom:`1px solid ${C.border}`,display:'flex',justifyContent:'space-between',alignItems:'center',position:'sticky',top:0,background:C.white,zIndex:10}}>
              <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                <div style={{width:'34px',height:'34px',background:C.purpleL,borderRadius:'9px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'17px'}}>🚪</div>
                <div>
                  <div style={{fontSize:'15px',fontWeight:'700',color:C.text}}>{ttRoomName}</div>
                  <div style={{fontSize:'11px',color:C.muted}}>{deptName} · Weekly Timetable</div>
                </div>
              </div>
              <div style={{display:'flex',gap:'8px'}}>
                <button onClick={()=>window.print()} style={{padding:'7px 14px',background:C.blueL,color:C.blue,border:'1px solid #bfdbfe',borderRadius:'7px',fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>🖨️ Print</button>
                <button onClick={()=>{
                  const rows=[['Day',...SLOTS.map(s=>s.label)]];
                  DAYS.forEach(d=>{const row=[d];SLOTS.forEach(s=>{const e=ttGrid[d][s.value];row.push(e?`${e.teacher_name} - ${e.subject_name}`:'');});rows.push(row);});
                  const a=document.createElement('a');
                  a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(c=>`"${c}"`).join(',')).join('\n')],{type:'text/csv'}));
                  a.download=`${ttRoomName}.csv`;a.click();
                }} style={{padding:'7px 14px',background:C.greenL,color:C.green,border:`1px solid ${C.greenB}`,borderRadius:'7px',fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>⬇️ CSV</button>
                <button onClick={()=>{setTtOpen(false);setTtRoom('');setTtData([]);}} style={{padding:'7px 12px',background:'#f1f5f9',color:C.muted,border:'none',borderRadius:'7px',fontSize:'20px',cursor:'pointer',lineHeight:1}}>×</button>
              </div>
            </div>
            {/* Grid */}
            <div style={{padding:'18px 22px',overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse',minWidth:'820px'}}>
                <thead>
                  <tr>
                    <th style={{padding:'9px 14px',textAlign:'left',background:C.navy,color:'#fff',fontSize:'11px',fontWeight:'700',textTransform:'uppercase',width:'100px'}}>Day</th>
                    {SLOTS.map(s=><th key={s.value} style={{padding:'9px 6px',background:C.navy,color:'rgba(255,255,255,0.7)',fontSize:'11px',textAlign:'center',borderLeft:'1px solid rgba(255,255,255,0.08)'}}>{s.label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((day,i)=>(
                    <tr key={day} style={{background:i%2===0?'#fff':'#fafbfc'}}>
                      <td style={{padding:'10px 14px',fontWeight:'700',fontSize:'12px',color:C.purple,background:C.purpleL,border:`1px solid ${C.border}`,whiteSpace:'nowrap'}}>{day.charAt(0)+day.slice(1).toLowerCase()}</td>
                      {SLOTS.map(s=>{
                        const e=ttGrid[day][s.value];
                        return(
                          <td key={s.value} style={{padding:'6px',border:`1px solid ${C.border}`,background:e?'#f0fdf4':'inherit',textAlign:'center',verticalAlign:'top',minWidth:'100px'}}>
                            {e?(
                              <div style={{background:'#fff',border:'1.5px solid #86efac',borderRadius:'7px',padding:'7px 5px'}}>
                                <div style={{fontWeight:'700',fontSize:'12px',color:'#166534'}}>{e.teacher_name}</div>
                                <div style={{fontSize:'11px',color:C.muted,marginTop:'2px'}}>{e.subject_name}</div>
                              </div>
                            ):<span style={{color:'#e2e8f0',fontSize:'14px'}}>—</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══ NAVBAR ══ */}
      <div style={{background:C.navy,height:'60px',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 28px',position:'sticky',top:0,zIndex:200,boxShadow:'0 2px 12px rgba(0,0,0,0.2)'}}>
        <div style={{display:'flex',alignItems:'center',gap:'12px'}}>
          <span style={{fontSize:'22px'}}>🎓</span>
          <div>
            <div style={{color:'#fff',fontWeight:'700',fontSize:'15px'}}>Teacher Scheduling System</div>
            <div style={{color:'rgba(255,255,255,0.4)',fontSize:'11px'}}>HOD Panel</div>
          </div>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:'14px'}}>
          <div style={{textAlign:'right'}}>
            <div style={{color:'#fff',fontSize:'14px',fontWeight:'600'}}>{user?.name}</div>
            <div style={{fontSize:'11px',color:'#a78bfa'}}>{deptName}</div>
          </div>
          <button onClick={logout} style={{padding:'7px 16px',background:'rgba(255,255,255,0.08)',border:'1px solid rgba(255,255,255,0.18)',borderRadius:'7px',color:'#fff',cursor:'pointer',fontSize:'13px',fontWeight:'600'}}>Logout</button>
        </div>
      </div>

      <div style={{maxWidth:'1100px',margin:'0 auto',padding:'24px 20px'}}>

        {/* ══ ALERTS ══ */}
        {flash&&<div style={{background:C.greenL,border:`1px solid ${C.greenB}`,color:'#065f46',borderRadius:'10px',padding:'11px 16px',marginBottom:'18px',fontWeight:'600',fontSize:'13px'}}>✅ {flash}</div>}
        {gErr&&<div style={{background:C.redL,border:`1px solid ${C.redB}`,color:'#991b1b',borderRadius:'10px',padding:'11px 16px',marginBottom:'18px',fontWeight:'500',fontSize:'13px',display:'flex',justifyContent:'space-between'}}><span>❌ {gErr}</span><button onClick={clrGErr} style={{background:'none',border:'none',cursor:'pointer',fontSize:'16px',color:'#991b1b'}}>×</button></div>}

        {/* ══ 3 STAT CARDS (always visible) ══ */}
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'16px',marginBottom:'20px'}}>
          {[
            {icon:'👨‍🏫',label:'Teachers',   value:teachers.length,                                    color:C.purple,bg:C.purpleL},
            {icon:'📚', label:'Subjects',    value:subjects.length,                                    color:C.blue,  bg:C.blueL  },
            {icon:'📅', label:todayName==='SUNDAY'?'Weekend 😊':'Classes Today', value:sched.filter(s=>s.day===todayName).length, color:C.green, bg:C.greenL},
          ].map(s=>(
            <div key={s.label} style={{...card,padding:'18px 20px',display:'flex',alignItems:'center',gap:'14px'}}>
              <div style={{width:'44px',height:'44px',background:s.bg,borderRadius:'11px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'22px',flexShrink:0}}>{s.icon}</div>
              <div>
                <div style={{fontSize:'26px',fontWeight:'800',color:s.color,lineHeight:1}}>{s.value}</div>
                <div style={{fontSize:'12px',color:C.muted,marginTop:'3px'}}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ══ WORKLOAD CARDS (schedule tab only) ══ */}
        {tab==='schedule'&&teachers.length>0&&(
          <div style={{...card,padding:'14px 18px',marginBottom:'18px'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'14px'}}>
              <div style={{fontSize:'13px',fontWeight:'700',color:C.text}}>⏱️ Teacher Workload</div>
              <span style={{fontSize:'12px',color:C.muted}}>Max {MAX_WEEK}/week · {MAX_DAY}/day</span>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(170px,1fr))',gap:'8px'}}>
              {teachers.map(t=>{
                const wk   = weeklyMap[t.name]||0;
                const dy   = dailyMap[t.name] ||0;
                const pct  = Math.min((wk/MAX_WEEK)*100,100);
                const left = MAX_WEEK-wk;
                const barCol  = pct>=90?C.red:pct>=70?C.amber:C.green;
                const badge   = pct>=90
                  ?{label:'⚠️ Near full',bg:C.redL,  col:C.red}
                  :pct>=70
                  ?{label:'🔶 High',     bg:C.amberL,col:C.amber}
                  :{label:'✅ OK',       bg:C.greenL,col:C.green};
                return(
                  <div key={t.id} style={{background:'#fafbfc',border:`1.5px solid ${C.border}`,borderRadius:'10px',padding:'10px 12px'}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'8px'}}>
                      <span style={{fontSize:'12px',fontWeight:'700',color:C.text}}>{t.name}</span>
                      <span style={{fontSize:'10px',fontWeight:'700',padding:'2px 7px',borderRadius:'20px',background:badge.bg,color:badge.col}}>{badge.label}</span>
                    </div>
                    <div style={{height:'4px',background:C.border,borderRadius:'5px',overflow:'hidden',marginBottom:'6px'}}>
                      <div style={{height:'100%',width:`${pct}%`,background:barCol,borderRadius:'5px',transition:'width 0.4s'}}/>
                    </div>
                    <div style={{display:'flex',justifyContent:'space-between',fontSize:'11px'}}>
                      <span style={{color:C.muted}}><strong style={{color:C.text}}>{wk}</strong>/{MAX_WEEK}</span>
                      <span style={{color:left<=4?C.red:C.muted,fontWeight:left<=4?'700':'400'}}>{left} left</span>
                    </div>
                    {dy>0&&(
                      <div style={{marginTop:'4px',fontSize:'10px',color:C.muted}}>
                        Today: <strong style={{color:dy>=MAX_DAY?C.red:C.text}}>{dy}/{MAX_DAY}</strong>
                        {dy>=MAX_DAY&&<span style={{color:C.red,fontWeight:'700'}}> · Full!</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══ TAB BAR ══ */}
        <div style={{display:'flex',gap:'6px',marginBottom:'20px',background:C.white,padding:'5px',borderRadius:'11px',border:`1px solid ${C.border}`,width:'fit-content'}}>
          {TABS.map(t=>(
            <button key={t.key} onClick={()=>{setTab(t.key);clrSErr();clrGErr();}} style={{
              padding:'9px 18px',borderRadius:'8px',border:'none',cursor:'pointer',
              fontWeight:'600',fontSize:'14px',transition:'all 0.15s',
              background:tab===t.key?C.purple:'transparent',
              color:tab===t.key?'#fff':C.muted,
              boxShadow:tab===t.key?'0 3px 10px rgba(124,58,237,0.25)':'none',
            }}>
              {t.icon} {t.label}
              {t.count!=null&&(
                <span style={{marginLeft:'7px',fontSize:'12px',fontWeight:'700',background:tab===t.key?'rgba(255,255,255,0.22)':'#f1f5f9',color:tab===t.key?'#fff':C.muted,borderRadius:'20px',padding:'1px 9px'}}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ════════ SCHEDULE ════════ */}
        {tab==='schedule'&&(
          <div style={{display:'grid',gridTemplateColumns:'310px 1fr',gap:'18px',alignItems:'start'}}>

            {/* Assign form */}
            <div style={{...card,overflow:'hidden',position:'sticky',top:'24px'}}>
              <div style={{padding:'14px 18px',borderBottom:`1px solid ${C.border}`,background:'#fafbff',fontSize:'14px',fontWeight:'700',color:C.text}}>➕ Assign Class</div>
              <div style={{background:C.purpleL,borderBottom:`1px solid ${C.purpleB}`,padding:'10px 18px',fontSize:'12px',color:'#4338ca',lineHeight:'1.8'}}>
                📅 Max <b>6</b>/day &nbsp;·&nbsp; 📊 Max <b>28</b>/week &nbsp;·&nbsp; 🍽️ Lunch protected &nbsp;·&nbsp; 🚫 No double-booking
              </div>
              <div style={{padding:'16px 18px'}}>
                <form onSubmit={assign} style={{display:'flex',flexDirection:'column',gap:'12px'}}>
                  <div>
                    <label style={lbl}>Teacher</label>
                    <select style={inp} value={form.teacher_id} onChange={e=>{setForm({...form,teacher_id:e.target.value});clrSErr();}}>
                      <option value=''>Select teacher…</option>
                      {teachers.map(t=>{
                        const wk=weeklyMap[t.name]||0;
                        const flag=wk>=MAX_WEEK?' 🚫':wk>=24?' ⚠️':'';
                        return <option key={t.id} value={t.id}>{t.name} ({wk}/{MAX_WEEK}{flag})</option>;
                      })}
                    </select>
                  </div>
                  <div>
                    <label style={lbl}>Subject</label>
                    <select style={inp} value={form.subject_id} onChange={e=>{setForm({...form,subject_id:e.target.value});clrSErr();}}>
                      <option value=''>Select subject…</option>
                      {subjects.map(s=><option key={s.id} value={s.id}>{s.subject_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={lbl}>Room</label>
                    <select style={inp} value={form.room_id} onChange={e=>{setForm({...form,room_id:e.target.value});clrSErr();}}>
                      <option value=''>Select room…</option>
                      {rooms.map(r=><option key={r.id} value={r.id}>{r.room_name}</option>)}
                    </select>
                  </div>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px'}}>
                    <div>
                      <label style={lbl}>Day</label>
                      <select style={inp} value={form.day} onChange={e=>{setForm({...form,day:e.target.value});clrSErr();}}>
                        {DAYS.map(d=><option key={d} value={d}>{d.charAt(0)+d.slice(1).toLowerCase()}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={lbl}>Slot</label>
                      <select style={inp} value={form.slot} onChange={e=>{setForm({...form,slot:parseInt(e.target.value)});clrSErr();}}>
                        {SLOTS.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <button type='submit' style={{padding:'11px',background:`linear-gradient(135deg,${C.purple},${C.blue})`,color:'#fff',border:'none',borderRadius:'8px',fontSize:'14px',fontWeight:'700',cursor:'pointer',boxShadow:'0 3px 12px rgba(124,58,237,0.28)',marginTop:'2px'}}>
                    Assign Schedule →
                  </button>
                  <SchedErr msg={sErr} onClose={clrSErr}/>
                </form>
              </div>
            </div>

            {/* Schedule table */}
            <div style={{...card,overflow:'hidden'}}>
              <div style={{padding:'14px 18px',borderBottom:`1px solid ${C.border}`,background:'#fafbff',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div style={{fontSize:'14px',fontWeight:'700',color:C.text}}>📅 Current Schedule</div>
                <span style={{fontSize:'11px',color:C.muted,background:C.bg,padding:'3px 9px',borderRadius:'20px',fontWeight:'600'}}>{sched.length} entries</span>
              </div>
              <div style={{overflowX:'auto'}}>
                <table style={{width:'100%',borderCollapse:'collapse'}}>
                  <thead><tr>{['Day','Time','Teacher','Subject','Room',''].map(h=><th key={h} style={thS}>{h}</th>)}</tr></thead>
                  <tbody>
                    {sched.map(s=>{
                      const wk=weeklyMap[s.teacher_name]||0;
                      return(
                        <tr key={s.id} onMouseEnter={e=>e.currentTarget.style.background='#f8fafc'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                          <td style={tdS}><span style={{background:C.purpleL,color:C.purple,padding:'3px 10px',borderRadius:'20px',fontSize:'11px',fontWeight:'700'}}>{s.day.charAt(0)+s.day.slice(1).toLowerCase()}</span></td>
                          <td style={{...tdS,color:C.muted,fontSize:'12px'}}>{s.slot_time}</td>
                          <td style={{...tdS,fontWeight:'600'}}>
                            {s.teacher_name}
                            {wk>=24&&<span style={{marginLeft:'5px',fontSize:'10px',background:C.amberL,color:C.amber,padding:'1px 5px',borderRadius:'8px',fontWeight:'700'}}>⚠️</span>}
                          </td>
                          <td style={tdS}>{s.subject_name}</td>
                          <td style={tdS}>{s.room_name}</td>
                          <td style={tdS}><button style={btnDel} onClick={()=>delEntry(s.id)}>Remove</button></td>
                        </tr>
                      );
                    })}
                    {sched.length===0&&<tr><td colSpan='6' style={{...tdS,textAlign:'center',padding:'40px',color:C.muted}}><div style={{fontSize:'30px',marginBottom:'8px'}}>📅</div>No classes yet</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ════════ SUBJECTS ════════ */}
        {tab==='subjects'&&(
          <div style={{display:'grid',gridTemplateColumns:'300px 1fr',gap:'18px',alignItems:'start'}}>
            <div style={{...card,overflow:'hidden',position:'sticky',top:'24px'}}>
              <div style={{padding:'14px 18px',borderBottom:`1px solid ${C.border}`,background:'#fafbff',fontSize:'14px',fontWeight:'700',color:C.text}}>➕ Add Subject</div>
              <div style={{padding:'16px 18px'}}>
                <form onSubmit={addSub} style={{display:'flex',flexDirection:'column',gap:'12px'}}>
                  <div><label style={lbl}>Subject Name</label><input style={inp} placeholder='e.g. Data Structures' value={subName} onChange={e=>setSubName(e.target.value)} required/></div>
                  <button type='submit' style={{padding:'11px',background:C.blue,color:'#fff',border:'none',borderRadius:'8px',fontSize:'14px',fontWeight:'700',cursor:'pointer',boxShadow:'0 3px 10px rgba(37,99,235,0.25)'}}>Add Subject</button>
                </form>
              </div>
            </div>
            <div style={{...card,overflow:'hidden'}}>
              <div style={{padding:'14px 18px',borderBottom:`1px solid ${C.border}`,background:'#fafbff',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div style={{fontSize:'14px',fontWeight:'700',color:C.text}}>📚 All Subjects</div>
                <span style={{fontSize:'11px',color:C.muted,background:C.bg,padding:'3px 9px',borderRadius:'20px',fontWeight:'600'}}>{subjects.length} total</span>
              </div>
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead><tr>{['#','Subject Name',''].map(h=><th key={h} style={thS}>{h}</th>)}</tr></thead>
                <tbody>
                  {subjects.map(s=>(
                    <tr key={s.id} onMouseEnter={e=>e.currentTarget.style.background='#f8fafc'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <td style={tdS}><span style={{background:'#f1f5f9',padding:'2px 8px',borderRadius:'5px',fontSize:'11px',fontWeight:'700',color:C.muted}}>#{s.id}</span></td>
                      <td style={{...tdS,fontWeight:'600'}}>📚 {s.subject_name}</td>
                      <td style={tdS}><button style={btnDel} onClick={()=>delSub(s.id)}>Delete</button></td>
                    </tr>
                  ))}
                  {subjects.length===0&&<tr><td colSpan='3' style={{...tdS,textAlign:'center',padding:'40px',color:C.muted}}>No subjects yet</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ════════ FIND ROOMS ════════ */}
        {tab==='rooms'&&(
          <div style={{...card,padding:'22px'}}>
            <div style={{fontSize:'14px',fontWeight:'700',color:C.text,marginBottom:'4px'}}>🔍 Find Empty Rooms</div>
            <p style={{margin:'0 0 20px',fontSize:'13px',color:C.muted}}>See which rooms are free at a specific time.</p>
            <form onSubmit={searchRooms} style={{display:'flex',gap:'12px',alignItems:'flex-end',marginBottom:'24px',flexWrap:'wrap'}}>
              <div><label style={lbl}>Day</label><select style={{...inp,width:'160px'}} value={srchDay} onChange={e=>setSrchDay(e.target.value)}>{DAYS.map(d=><option key={d} value={d}>{d.charAt(0)+d.slice(1).toLowerCase()}</option>)}</select></div>
              <div><label style={lbl}>Slot</label><select style={{...inp,width:'150px'}} value={srchSlot} onChange={e=>setSrchSlot(parseInt(e.target.value))}>{SLOTS.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
              <button type='submit' style={{padding:'10px 22px',background:C.purple,color:'#fff',border:'none',borderRadius:'8px',fontSize:'14px',fontWeight:'700',cursor:'pointer',boxShadow:'0 3px 10px rgba(124,58,237,0.25)'}}>Search</button>
            </form>
            {searched&&(
              freeRooms.length===0?(
                <div style={{textAlign:'center',padding:'36px',background:'#fafafa',borderRadius:'10px',border:`1px dashed ${C.border}`}}>
                  <div style={{fontSize:'32px',marginBottom:'6px'}}>🚫</div>
                  <div style={{fontWeight:'700',color:C.text}}>No rooms available</div>
                  <div style={{fontSize:'13px',color:C.muted,marginTop:'3px'}}>All rooms are occupied at this time</div>
                </div>
              ):(
                <div>
                  <p style={{fontSize:'13px',color:C.muted,marginBottom:'12px'}}>✅ <strong>{freeRooms.length}</strong> room(s) available</p>
                  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))',gap:'12px'}}>
                    {freeRooms.map(r=>(
                      <div key={r.id} style={{background:C.greenL,border:`1.5px solid ${C.greenB}`,borderRadius:'11px',padding:'16px',textAlign:'center'}}>
                        <div style={{fontSize:'26px',marginBottom:'6px'}}>✅</div>
                        <div style={{fontWeight:'700',color:'#065f46',fontSize:'14px'}}>{r.room_name}</div>
                        <div style={{fontSize:'11px',color:C.green,marginTop:'2px'}}>Available</div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {/* ════════ TIMETABLE ════════ */}
        {tab==='timetable'&&(
          <div>
            <p style={{margin:'0 0 16px',fontSize:'13px',color:C.muted}}>Click any room card to open its full weekly timetable.</p>
            {rooms.length===0?(
              <div style={{...card,padding:'40px',textAlign:'center',color:C.muted}}>
                <div style={{fontSize:'32px',marginBottom:'8px'}}>🚪</div>No rooms added yet
              </div>
            ):(
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',gap:'12px'}}>
                {rooms.map(r=>(
                  <div key={r.id} onClick={()=>openTT(r.id)}
                    style={{background:C.white,border:`1.5px solid ${C.border}`,borderRadius:'12px',padding:'18px 16px',cursor:'pointer',transition:'all 0.15s',display:'flex',flexDirection:'column',gap:'6px'}}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor=C.purple;e.currentTarget.style.boxShadow='0 4px 14px rgba(124,58,237,0.15)';e.currentTarget.style.transform='translateY(-2px)';}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.boxShadow='none';e.currentTarget.style.transform='translateY(0)';}}
                  >
                    <div style={{fontSize:'26px'}}>🚪</div>
                    <div style={{fontWeight:'700',color:C.text,fontSize:'14px'}}>{r.room_name}</div>
                    <div style={{fontSize:'11px',color:C.muted}}>ID: {r.id}</div>
                    <div style={{fontSize:'12px',color:C.purple,fontWeight:'600',marginTop:'4px'}}>View Schedule →</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
