import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const SLOTS = [
  { value: 1, label: '8:00-9:00' },
  { value: 2, label: '9:00-10:00' },
  { value: 3, label: '10:00-11:00' },
  { value: 4, label: '11:00-12:00' },
  { value: 5, label: '12:00-1:00' },
  { value: 6, label: '1:00-2:00' },
  { value: 7, label: '2:00-3:00' },
  { value: 8, label: '3:00-4:00' },
];

const DAY_COLORS = {
  MONDAY:    { bg: '#eff6ff', border: '#2563eb', text: '#1d4ed8' },
  TUESDAY:   { bg: '#f5f3ff', border: '#7c3aed', text: '#5b21b6' },
  WEDNESDAY: { bg: '#ecfdf5', border: '#059669', text: '#047857' },
  THURSDAY:  { bg: '#fff7ed', border: '#d97706', text: '#b45309' },
  FRIDAY:    { bg: '#fdf2f8', border: '#db2777', text: '#be185d' },
  SATURDAY:  { bg: '#f0fdf4', border: '#16a34a', text: '#15803d' },
};

function TeacherDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const [schedule, setSchedule] = useState([]);
  const [view, setView] = useState('grid'); // 'grid' or 'list'

  useEffect(() => { fetchSchedule(); }, []);

  async function fetchSchedule() {
    try {
      const res = await API.get(`/teacher-schedule/${user.id}`);
      setSchedule(res.data);
    } catch (err) { console.error('Error fetching schedule'); }
  }

  function logout() { localStorage.removeItem('user'); navigate('/'); }

  // Build timetable grid
  const grid = {};
  DAYS.forEach(day => {
    grid[day] = {};
    SLOTS.forEach(s => { grid[day][s.value] = null; });
  });
  schedule.forEach(entry => { grid[entry.day][entry.slot] = entry; });

  const totalClasses = schedule.length;
  const uniqueDays = [...new Set(schedule.map(s => s.day))].length;
  const uniqueSubjects = [...new Set(schedule.map(s => s.subject_name))].length;

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4f8', fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif" }}>

      {/* NAVBAR */}
      <div style={{
        background: '#1a2340', color: '#fff', padding: '0 32px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: '64px', boxShadow: '0 2px 12px rgba(0,0,0,0.2)',
        position: 'sticky', top: 0, zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '24px' }}>🎓</span>
          <div>
            <div style={{ fontWeight: '700', fontSize: '16px' }}>Teacher Scheduling System</div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)' }}>My Timetable</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '14px', fontWeight: '600' }}>{user?.name}</div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase' }}>Teacher</div>
          </div>
          <button onClick={logout} style={{
            padding: '8px 18px', background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px',
            color: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600',
          }}>Logout</button>
        </div>
      </div>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 24px' }}>

        {/* WELCOME BANNER */}
        <div style={{
          background: 'linear-gradient(135deg, #1a2340, #2d3a60)',
          borderRadius: '16px', padding: '28px 32px', marginBottom: '24px',
          color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div>
            <h2 style={{ margin: '0 0 6px 0', fontSize: '22px' }}>👋 Welcome, {user?.name}!</h2>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.6)', fontSize: '14px' }}>
              Here is your personal class schedule — read only view.
            </p>
          </div>
          <div style={{ fontSize: '56px' }}>📅</div>
        </div>

        {/* STATS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px', marginBottom: '26px' }}>
          {[
            { icon: '📖', label: 'Total Classes', value: totalClasses, color: '#2563eb' },
            { icon: '📆', label: 'Days with Class', value: uniqueDays, color: '#7c3aed' },
            { icon: '📚', label: 'Subjects', value: uniqueSubjects, color: '#059669' },
          ].map(s => (
            <div key={s.label} style={{
              background: '#fff', borderRadius: '14px', padding: '22px',
              boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0',
              display: 'flex', alignItems: 'center', gap: '16px',
            }}>
              <div style={{ fontSize: '30px' }}>{s.icon}</div>
              <div>
                <div style={{ fontSize: '26px', fontWeight: '800', color: s.color }}>{s.value}</div>
                <div style={{ fontSize: '13px', color: '#64748b' }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* VIEW TOGGLE */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
          {[{ key: 'grid', label: '🗓️ Grid View' }, { key: 'list', label: '📋 List View' }].map(v => (
            <button key={v.key} onClick={() => setView(v.key)} style={{
              padding: '9px 20px', borderRadius: '10px', border: 'none', cursor: 'pointer',
              fontWeight: '600', fontSize: '14px',
              background: view === v.key ? '#2563eb' : '#fff',
              color: view === v.key ? '#fff' : '#64748b',
              boxShadow: view === v.key ? '0 4px 12px rgba(37,99,235,0.35)' : '0 1px 3px rgba(0,0,0,0.08)',
            }}>{v.label}</button>
          ))}
        </div>

        {schedule.length === 0 ? (
          <div style={{
            background: '#fff', borderRadius: '14px', padding: '60px 32px',
            textAlign: 'center', border: '1px solid #e2e8f0',
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
            <h3 style={{ color: '#1e293b', margin: '0 0 8px 0' }}>No classes assigned yet</h3>
            <p style={{ color: '#64748b', margin: 0 }}>Your HOD has not assigned any classes yet.</p>
          </div>
        ) : (
          <>
            {/* GRID VIEW */}
            {view === 'grid' && (
              <div style={{
                background: '#fff', borderRadius: '14px', padding: '24px',
                boxShadow: '0 1px 4px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0',
                overflowX: 'auto',
              }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                  <thead>
                    <tr>
                      <th style={{
                        padding: '12px 16px', background: '#1a2340', color: '#fff',
                        textAlign: 'left', fontSize: '12px', fontWeight: '700',
                        letterSpacing: '0.5px', textTransform: 'uppercase',
                      }}>Day \ Time</th>
                      {SLOTS.map(s => (
                        <th key={s.value} style={{
                          padding: '12px 8px', background: '#1a2340', color: 'rgba(255,255,255,0.8)',
                          textAlign: 'center', fontSize: '11px', fontWeight: '600',
                          letterSpacing: '0.3px',
                        }}>{s.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DAYS.map(day => {
                      const col = DAY_COLORS[day];
                      return (
                        <tr key={day}>
                          <td style={{
                            padding: '12px 16px', fontWeight: '700', fontSize: '13px',
                            background: col.bg, color: col.text, border: `1px solid #e2e8f0`,
                            whiteSpace: 'nowrap',
                          }}>{day}</td>
                          {SLOTS.map(s => {
                            const entry = grid[day][s.value];
                            return (
                              <td key={s.value} style={{
                                padding: '8px', border: '1px solid #e2e8f0',
                                background: entry ? col.bg : '#fafbfc',
                                textAlign: 'center', verticalAlign: 'top',
                                minWidth: '90px',
                              }}>
                                {entry ? (
                                  <div style={{
                                    background: '#fff', border: `1.5px solid ${col.border}`,
                                    borderRadius: '8px', padding: '8px 6px',
                                  }}>
                                    <div style={{ fontWeight: '700', fontSize: '12px', color: col.text }}>{entry.subject_name}</div>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>🚪 {entry.room_name}</div>
                                  </div>
                                ) : <span style={{ color: '#e2e8f0', fontSize: '16px' }}>—</span>}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* LIST VIEW */}
            {view === 'list' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
                {schedule.map(s => {
                  const col = DAY_COLORS[s.day] || DAY_COLORS.MONDAY;
                  return (
                    <div key={s.id} style={{
                      background: '#fff', borderRadius: '12px', padding: '20px',
                      border: `1px solid #e2e8f0`, borderLeft: `4px solid ${col.border}`,
                      boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                        <span style={{
                          background: col.bg, color: col.text, padding: '3px 10px',
                          borderRadius: '20px', fontSize: '12px', fontWeight: '700',
                        }}>{s.day}</span>
                        <span style={{ color: '#64748b', fontSize: '12px', fontWeight: '600' }}>{s.slot_time}</span>
                      </div>
                      <div style={{ fontWeight: '700', fontSize: '16px', color: '#1e293b', marginBottom: '6px' }}>
                        📚 {s.subject_name}
                      </div>
                      <div style={{ color: '#64748b', fontSize: '13px' }}>🚪 {s.room_name}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}

export default TeacherDashboard;
