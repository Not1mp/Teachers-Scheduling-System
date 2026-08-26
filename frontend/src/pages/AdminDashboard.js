import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';

const C = {
  bg: '#f0f4f8',
  sidebar: '#1a2340',
  primary: '#2563eb',
  danger: '#ef4444',
  dangerLight: '#fef2f2',
  success: '#10b981',
  successLight: '#ecfdf5',
  warning: '#f59e0b',
  warningLight: '#fffbeb',
  white: '#ffffff',
  text: '#1e293b',
  textMuted: '#64748b',
  border: '#e2e8f0',
  card: '#ffffff',
};

const inputStyle = {
  padding: '10px 14px',
  border: `1.5px solid ${C.border}`,
  borderRadius: '8px',
  fontSize: '14px',
  color: C.text,
  outline: 'none',
  background: C.white,
  width: '100%',
  boxSizing: 'border-box',
};

const btnPrimary = {
  padding: '10px 20px',
  background: C.primary,
  color: '#fff',
  border: 'none',
  borderRadius: '8px',
  fontSize: '14px',
  fontWeight: '600',
  cursor: 'pointer',
};

const btnDanger = {
  padding: '6px 12px',
  background: C.dangerLight,
  color: C.danger,
  border: `1px solid ${C.danger}`,
  borderRadius: '6px',
  fontSize: '12px',
  fontWeight: '600',
  cursor: 'pointer',
};

const btnDangerDisabled = {
  ...btnDanger,
  opacity: 0.45,
  cursor: 'not-allowed',
};

const btnEdit = {
  padding: '6px 12px',
  background: C.warningLight,
  color: '#b45309',
  border: `1px solid ${C.warning}`,
  borderRadius: '6px',
  fontSize: '12px',
  fontWeight: '600',
  cursor: 'pointer',
  marginRight: '6px',
};

const card = {
  background: C.card,
  borderRadius: '14px',
  padding: '28px',
  marginBottom: '24px',
  boxShadow: '0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)',
  border: `1px solid ${C.border}`,
};

const thStyle = {
  padding: '12px 16px',
  textAlign: 'left',
  background: '#f8fafc',
  color: C.textMuted,
  fontWeight: '600',
  fontSize: '12px',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  borderBottom: `2px solid ${C.border}`,
};

const tdStyle = {
  padding: '13px 16px',
  borderBottom: `1px solid ${C.border}`,
  color: C.text,
};

const labelStyle = {
  display: 'block',
  fontSize: '12px',
  fontWeight: '600',
  color: C.textMuted,
  marginBottom: '6px',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
};

// ── INLINE ALERT COMPONENT ────────────────────────────────────────
function Alert({ type, title, message, onClose }) {
  if (!message) return null;
  const isWarning = type === 'warning';
  const isSuccess = type === 'success';
  const bg     = isSuccess ? C.successLight : isWarning ? C.warningLight : C.dangerLight;
  const border = isSuccess ? C.success      : isWarning ? C.warning      : C.danger;
  const color  = isSuccess ? '#065f46'      : isWarning ? '#92400e'      : '#991b1b';
  const icon   = isSuccess ? '✅'           : isWarning ? '⚠️'           : '❌';

  return (
    <div style={{
      background: bg, border: `1.5px solid ${border}`,
      borderRadius: '12px', padding: '14px 18px',
      marginBottom: '20px', position: 'relative',
    }}>
      {onClose && (
        <button onClick={onClose} style={{
          position: 'absolute', top: '10px', right: '14px',
          background: 'none', border: 'none', fontSize: '20px',
          cursor: 'pointer', color, lineHeight: 1,
        }}>×</button>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: title ? '6px' : 0 }}>
        <span style={{ fontSize: '18px' }}>{icon}</span>
        {title && <span style={{ fontWeight: '700', fontSize: '14px', color }}>{title}</span>}
        {!title && <span style={{ fontWeight: '600', fontSize: '14px', color }}>{message}</span>}
      </div>
      {title && (
        <p style={{ margin: 0, fontSize: '13px', color, lineHeight: '1.6', paddingLeft: '26px' }}>
          {message}
        </p>
      )}
    </div>
  );
}

// ── EDIT MODAL ────────────────────────────────────────────────────
function EditModal({ teacher, departments, teachers, currentUser, onClose, onSave }) {
  const [form, setForm] = useState({
    name: teacher.name,
    email: teacher.email,
    password: '',
    role: teacher.role,
    department_id: teacher.department_id || '',
  });
  const [modalErr, setModalErr] = useState(null); // { title, message, type }

  function clearErr() { setModalErr(null); }

  function validate() {
    // 1. Department required for teacher/hod
    if ((form.role === 'teacher' || form.role === 'hod') && !form.department_id) {
      setModalErr({
        type: 'conflict',
        title: '🏛️ Department Required',
        message: 'Teachers and HODs must be assigned to a department. Please select a department.',
      });
      return false;
    }

    // 2. You can NEVER change your own role away from admin
    // Prevents bypass: add 2nd admin, change self to HOD, demote 2nd admin = 0 admins
    if (teacher.id === currentUser.id && teacher.role === 'admin' && form.role !== 'admin') {
      setModalErr({
        type: 'warning',
        title: 'Cannot Change Your Own Role',
        message: 'You cannot change your own role away from Admin. This prevents accidental system lockout. Ask another admin to change your role if needed.',
      });
      return false;
    }

    // 3. HOD conflict — check if another HOD already exists in that dept
    if (form.role === 'hod' && form.department_id) {
      const existingHod = teachers.find(
        t => t.role === 'hod' &&
          String(t.department_id) === String(form.department_id) &&
          t.id !== teacher.id
      );
      if (existingHod) {
        const deptName = departments.find(d => String(d.id) === String(form.department_id))?.department_name || '';
        setModalErr({
          type: 'conflict',
          title: '👤 HOD Already Assigned',
          message: `"${deptName}" department already has an HOD (${existingHod.name}). Each department can only have one HOD. Please remove the existing HOD first or choose a different department.`,
        });
        return false;
      }
    }

    return true;
  }

  function handleSubmit(e) {
    e.preventDefault();
    clearErr();
    if (!validate()) return;
    onSave(teacher.id, form);
  }

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 999,
    }}>
      <div style={{
        background: '#fff', borderRadius: '16px',
        padding: '32px', width: '100%', maxWidth: '540px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        position: 'relative', maxHeight: '90vh', overflowY: 'auto',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', color: C.text }}>✏️ Edit — {teacher.name}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: C.textMuted }}>×</button>
        </div>

        {/* Modal error */}
        {modalErr && (
          <Alert type={modalErr.type} title={modalErr.title} message={modalErr.message} onClose={clearErr} />
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>

            <div>
              <label style={labelStyle}>Full Name</label>
              <input style={inputStyle} placeholder="Full name" value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>

            <div>
              <label style={labelStyle}>Email</label>
              <input style={inputStyle} type="email" placeholder="Email" value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>

            <div>
              <label style={labelStyle}>
                New Password
                <span style={{ color: C.textMuted, fontWeight: '400', marginLeft: '4px', textTransform: 'none', fontSize: '11px' }}>(blank = keep current)</span>
              </label>
              <input style={inputStyle} type="password" placeholder="Leave blank to keep current"
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </div>

            <div>
              <label style={labelStyle}>Role</label>
              {/* If editing yourself and you are admin, lock the role field */}
              {teacher.id === currentUser.id && teacher.role === 'admin' ? (
                <div style={{
                  padding: '10px 14px', background: '#f8fafc',
                  border: '1.5px solid #e2e8f0', borderRadius: '8px',
                  fontSize: '14px', color: '#64748b', display: 'flex',
                  alignItems: 'center', gap: '8px',
                }}>
                  <span>🔒</span>
                  <span style={{ fontWeight: '600', color: '#92400e' }}>ADMIN</span>
                  <span style={{ fontSize: '12px' }}>(cannot change own role)</span>
                </div>
              ) : (
                <select style={inputStyle} value={form.role}
                  onChange={e => { setForm({ ...form, role: e.target.value, department_id: e.target.value === 'admin' ? '' : form.department_id }); clearErr(); }}>
                  <option value="teacher">Teacher</option>
                  <option value="hod">HOD</option>
                  <option value="admin">Admin</option>
                </select>
              )}
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>
                Department
                {form.role !== 'admin' && <span style={{ color: C.danger, marginLeft: '4px' }}>*</span>}
              </label>
              <select style={inputStyle} value={form.department_id}
                onChange={e => { setForm({ ...form, department_id: e.target.value }); clearErr(); }}>
                <option value="">{form.role === 'admin' ? '-- Not Required for Admin --' : '-- Select Department --'}</option>
                {form.role !== 'admin' && departments.map(d => (
                  <option key={d.id} value={d.id}>{d.department_name}</option>
                ))}
              </select>
            </div>

          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px' }}>
            <button type="button" onClick={onClose} style={{
              padding: '10px 22px', background: '#f1f5f9', border: 'none',
              borderRadius: '8px', fontSize: '14px', fontWeight: '600',
              color: C.textMuted, cursor: 'pointer',
            }}>Cancel</button>
            <button type="submit" style={btnPrimary}>Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── MAIN COMPONENT ────────────────────────────────────────────────
function AdminDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  const [teachers, setTeachers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [activeTab, setActiveTab] = useState('teachers');

  const [newTeacher, setNewTeacher] = useState({ name: '', email: '', password: '', role: 'teacher', department_id: '' });
  const [deptError, setDeptError] = useState(false);
  const [deptName, setDeptName] = useState('');
  const [roomName, setRoomName] = useState('');

  const [successMsg, setSuccessMsg] = useState('');
  const [errorInfo, setErrorInfo] = useState(null); // { title, message, type }
  const [editingTeacher, setEditingTeacher] = useState(null);

  useEffect(() => { fetchAll(); }, []);

  function fetchAll() { fetchTeachers(); fetchDepartments(); fetchRooms(); }

  function showMsg(msg) {
    setSuccessMsg(msg);
    setErrorInfo(null);
    setTimeout(() => setSuccessMsg(''), 3500);
  }

  function showErr(title, message, type = 'conflict') {
    setErrorInfo({ title, message, type });
    setSuccessMsg('');
  }

  function clearError() { setErrorInfo(null); }

  async function fetchTeachers() {
    const res = await API.get('/teachers');
    setTeachers(res.data);
  }
  async function fetchDepartments() {
    const res = await API.get('/departments');
    setDepartments(res.data);
  }
  async function fetchRooms() {
    const res = await API.get('/rooms');
    setRooms(res.data);
  }

  // ── ADD TEACHER ───────────────────────────────────────────────
  async function addTeacher(e) {
    e.preventDefault();

    // 1. Department required for teacher/hod
    if ((newTeacher.role === 'teacher' || newTeacher.role === 'hod') && !newTeacher.department_id) {
      setDeptError(true);
      return;
    }
    setDeptError(false);

    // 2. HOD conflict check on frontend
    if (newTeacher.role === 'hod') {
      const existingHod = teachers.find(
        t => t.role === 'hod' && String(t.department_id) === String(newTeacher.department_id)
      );
      if (existingHod) {
        const deptLabel = departments.find(d => String(d.id) === String(newTeacher.department_id))?.department_name || '';
        showErr(
          '👤 HOD Already Assigned',
          `"${deptLabel}" department already has an HOD (${existingHod.name}). Each department can only have one HOD. Remove the existing HOD first or pick a different department.`
        );
        return;
      }
    }

    try {
      await API.post('/add-teacher', newTeacher);
      showMsg('Teacher added successfully!');
      setNewTeacher({ name: '', email: '', password: '', role: 'teacher', department_id: '' });
      fetchTeachers();
    } catch (err) {
      const msg = err.response?.data?.error || 'Error adding teacher';
      if (msg.includes('Email already exists') || msg.includes('ER_DUP_ENTRY')) {
        showErr('📧 Email Already Exists', 'This email is already registered. Please use a different email address.');
      } else {
        showErr('❌ Error', msg);
      }
    }
  }

  // ── DELETE TEACHER ─────────────────────────────────────────────
  function handleDelete(t) {
    // Self-delete check
    if (t.id === user.id) {
      showErr(
        '🔒 Cannot Delete Your Own Account',
        'You cannot delete your own admin account while you are logged in. Ask another admin to remove your account if needed.'
      );
      return;
    }
    // Last admin check
    if (t.role === 'admin' && teachers.filter(x => x.role === 'admin').length <= 1) {
      showErr(
        '⚠️ Cannot Remove Last Admin',
        'There must always be at least one admin in the system. Please assign another user as Admin before deleting this account.',
        'warning'
      );
      return;
    }
    confirmDelete(t);
  }

  async function confirmDelete(t) {
    if (!window.confirm(`Delete "${t.name}"? This cannot be undone.`)) return;
    try {
      await API.delete(`/teacher/${t.id}`, { data: { requesting_admin_id: user.id } });
      showMsg(`"${t.name}" deleted successfully.`);
      fetchTeachers();
    } catch (err) {
      const msg = err.response?.data?.error || 'Error deleting teacher';
      showErr('❌ Delete Failed', msg);
    }
  }

  // ── EDIT TEACHER ───────────────────────────────────────────────
  async function saveEdit(id, form) {
    try {
      await API.put(`/teacher/${id}`, { ...form, requesting_user_id: user.id });
      showMsg('Teacher updated successfully!');
      setEditingTeacher(null);
      fetchTeachers();
    } catch (err) {
      const msg = err.response?.data?.error || 'Error updating teacher';
      if (msg.includes('HOD already exists')) {
        showErr('👤 HOD Already Assigned', 'This department already has an HOD. Remove the existing HOD first.');
      } else if (msg.includes('Email already exists') || msg.includes('ER_DUP_ENTRY')) {
        showErr('📧 Email Already Exists', 'This email is already registered. Please use a different email.');
      } else {
        showErr('❌ Update Failed', msg);
      }
      setEditingTeacher(null);
    }
  }

  // ── DEPARTMENT ACTIONS ─────────────────────────────────────────
  async function addDepartment(e) {
    e.preventDefault();
    try {
      await API.post('/add-department', { department_name: deptName });
      showMsg('Department added!');
      setDeptName('');
      fetchDepartments();
    } catch (err) {
      showErr('❌ Error', err.response?.data?.error || 'Error adding department');
    }
  }

  async function deleteDepartment(d) {
    // Warn if department has teachers
    const hasTeachers = teachers.some(t => String(t.department_id) === String(d.id));
    const confirmMsg = hasTeachers
      ? `"${d.department_name}" has teachers assigned to it. Deleting it will remove their department. Continue?`
      : `Delete "${d.department_name}"?`;
    if (!window.confirm(confirmMsg)) return;
    try {
      await API.delete(`/department/${d.id}`);
      showMsg('Department deleted.');
      fetchDepartments();
      fetchTeachers(); // refresh to show updated dept info
    } catch (err) {
      showErr('❌ Error', err.response?.data?.error || 'Error deleting department');
    }
  }

  // ── ROOM ACTIONS ───────────────────────────────────────────────
  async function addRoom(e) {
    e.preventDefault();
    try {
      await API.post('/add-room', { room_name: roomName });
      showMsg('Room added!');
      setRoomName('');
      fetchRooms();
    } catch (err) {
      showErr('❌ Error', err.response?.data?.error || 'Error adding room');
    }
  }

  async function deleteRoom(r) {
    if (!window.confirm(`Delete "${r.room_name}"?`)) return;
    try {
      await API.delete(`/room/${r.id}`);
      showMsg('Room deleted.');
      fetchRooms();
    } catch (err) {
      showErr('❌ Error', err.response?.data?.error || 'Error deleting room');
    }
  }

  function logout() { localStorage.removeItem('user'); navigate('/'); }

  const adminCount = teachers.filter(t => t.role === 'admin').length;

  const statCards = [
    { key: 'teachers',    icon: '👨‍🏫', label: 'Total Teachers', value: teachers.length,    color: '#2563eb', shadow: 'rgba(37,99,235,0.35)' },
    { key: 'departments', icon: '🏛️',  label: 'Departments',     value: departments.length, color: '#7c3aed', shadow: 'rgba(124,58,237,0.35)' },
    { key: 'rooms',       icon: '🚪',  label: 'Rooms',           value: rooms.length,       color: '#059669', shadow: 'rgba(5,150,105,0.35)' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif" }}>

      {/* EDIT MODAL */}
      {editingTeacher && (
        <EditModal
          teacher={editingTeacher}
          departments={departments}
          teachers={teachers}
          currentUser={user}
          onClose={() => setEditingTeacher(null)}
          onSave={saveEdit}
        />
      )}

      {/* NAVBAR */}
      <div style={{
        background: C.sidebar, color: '#fff', padding: '0 32px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: '64px', boxShadow: '0 2px 12px rgba(0,0,0,0.2)',
        position: 'sticky', top: 0, zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '24px' }}>🎓</span>
          <div>
            <div style={{ fontWeight: '700', fontSize: '16px' }}>Teacher Scheduling System</div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)' }}>Admin Panel</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '14px', fontWeight: '600' }}>{user?.name}</div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase' }}>Administrator</div>
          </div>
          <button onClick={logout} style={{
            padding: '8px 18px', background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px',
            color: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600',
          }}>Logout</button>
        </div>
      </div>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 24px' }}>

        {/* SUCCESS */}
        {successMsg && (
          <Alert type="success" message={successMsg} />
        )}

        {/* ERROR / CONFLICT — shown at top of page */}
        {errorInfo && (
          <Alert type={errorInfo.type} title={errorInfo.title} message={errorInfo.message} onClose={clearError} />
        )}

        {/* STAT CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '28px' }}>
          {statCards.map(stat => {
            const isActive = activeTab === stat.key;
            return (
              <div key={stat.key} onClick={() => { setActiveTab(stat.key); clearError(); }} style={{
                background: isActive ? stat.color : C.white,
                borderRadius: '14px', padding: '24px 28px',
                display: 'flex', alignItems: 'center', gap: '16px',
                cursor: 'pointer',
                border: isActive ? `2px solid ${stat.color}` : `2px solid ${C.border}`,
                boxShadow: isActive ? `0 8px 24px ${stat.shadow}` : '0 1px 4px rgba(0,0,0,0.06)',
                transform: isActive ? 'translateY(-3px)' : 'translateY(0)',
                transition: 'all 0.2s ease',
              }}>
                <div style={{ fontSize: '40px' }}>{stat.icon}</div>
                <div>
                  <div style={{ fontSize: '30px', fontWeight: '800', color: isActive ? '#fff' : stat.color }}>{stat.value}</div>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: isActive ? 'rgba(255,255,255,0.85)' : C.textMuted }}>{stat.label}</div>
                  {isActive && <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', marginTop: '4px' }}>● Currently Viewing</div>}
                </div>
              </div>
            );
          })}
        </div>

        {/* ── TEACHERS ── */}
        {activeTab === 'teachers' && (
          <div>
            {/* ADD TEACHER */}
            <div style={card}>
              <h3 style={{ margin: '0 0 20px 0', color: C.text, fontSize: '17px' }}>➕ Add New Teacher</h3>
              <form onSubmit={addTeacher}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                  <div>
                    <label style={labelStyle}>Full Name</label>
                    <input style={inputStyle} placeholder="Enter name" value={newTeacher.name}
                      onChange={e => setNewTeacher({ ...newTeacher, name: e.target.value })} required />
                  </div>
                  <div>
                    <label style={labelStyle}>Email</label>
                    <input style={inputStyle} type="email" placeholder="email@college.com" value={newTeacher.email}
                      onChange={e => setNewTeacher({ ...newTeacher, email: e.target.value })} required />
                  </div>
                  <div>
                    <label style={labelStyle}>Password</label>
                    <input style={inputStyle} type="password" placeholder="••••••••" value={newTeacher.password}
                      onChange={e => setNewTeacher({ ...newTeacher, password: e.target.value })} required />
                  </div>
                  <div>
                    <label style={labelStyle}>Role</label>
                    <select style={inputStyle} value={newTeacher.role}
                      onChange={e => setNewTeacher({
                        ...newTeacher,
                        role: e.target.value,
                        department_id: e.target.value === 'admin' ? '' : newTeacher.department_id
                      })}>
                      <option value="teacher">Teacher</option>
                      <option value="hod">HOD</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>
                      Department
                      {newTeacher.role !== 'admin' && <span style={{ color: C.danger, marginLeft: '4px' }}>*</span>}
                    </label>
                    <select style={inputStyle} value={newTeacher.department_id}
                      onChange={e => { setNewTeacher({ ...newTeacher, department_id: e.target.value }); setDeptError(false); clearError(); }}>
                      <option value="">{newTeacher.role === 'admin' ? '-- Not Required for Admin --' : '-- Select Department --'}</option>
                      {newTeacher.role !== 'admin' && departments.map(d => (
                        <option key={d.id} value={d.id}>{d.department_name}</option>
                      ))}
                    </select>
                    {deptError && (
                      <p style={{ color: C.danger, fontSize: '12px', margin: '6px 0 0 0', fontWeight: '500' }}>
                        ⚠️ Department is required for Teacher and HOD
                      </p>
                    )}
                  </div>
                </div>
                <button type="submit" style={btnPrimary}>Add Teacher</button>
              </form>
            </div>

            {/* ALL TEACHERS TABLE */}
            <div style={card}>
              <h3 style={{ margin: '0 0 20px 0', color: C.text, fontSize: '17px' }}>👨‍🏫 All Teachers</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr>{['ID', 'Name', 'Email', 'Role', 'Department', 'Actions'].map(h => (
                    <th key={h} style={thStyle}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {teachers.map(t => {
                    const isSelf      = t.id === user.id;
                    const isLastAdmin = t.role === 'admin' && adminCount <= 1;
                    const canDelete   = !isSelf && !isLastAdmin;

                    return (
                      <tr key={t.id}
                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td style={tdStyle}>
                          <span style={{ background: '#f1f5f9', padding: '2px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: '600' }}>#{t.id}</span>
                        </td>
                        <td style={{ ...tdStyle, fontWeight: '600' }}>
                          {t.name}
                          {isSelf && <span style={{ fontSize: '11px', color: C.primary, marginLeft: '6px', fontWeight: '500' }}>(You)</span>}
                        </td>
                        <td style={{ ...tdStyle, color: C.textMuted }}>{t.email}</td>
                        <td style={tdStyle}>
                          <span style={{
                            padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600',
                            background: t.role === 'admin' ? '#fef3c7' : t.role === 'hod' ? '#ede9fe' : '#dcfce7',
                            color: t.role === 'admin' ? '#92400e' : t.role === 'hod' ? '#5b21b6' : '#166534',
                          }}>{t.role.toUpperCase()}</span>
                        </td>
                        <td style={tdStyle}>{t.department_name || '—'}</td>
                        <td style={tdStyle}>
                          {/* Edit — always available */}
                          <button style={btnEdit} onClick={() => { clearError(); setEditingTeacher(t); }}>
                            ✏️ Edit
                          </button>

                          {/* Delete — show but disabled with tooltip reason for blocked cases */}
                          {canDelete ? (
                            <button style={btnDanger} onClick={() => handleDelete(t)}>
                              🗑️ Delete
                            </button>
                          ) : (
                            <button
                              style={btnDangerDisabled}
                              onClick={() => handleDelete(t)}
                              title={isSelf ? 'Cannot delete your own account' : 'Cannot delete last admin'}
                            >
                              🗑️ Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {teachers.length === 0 && (
                    <tr><td colSpan="6" style={{ ...tdStyle, textAlign: 'center', color: C.textMuted, padding: '32px' }}>No teachers added yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── DEPARTMENTS ── */}
        {activeTab === 'departments' && (
          <div>
            <div style={card}>
              <h3 style={{ margin: '0 0 20px 0', color: C.text, fontSize: '17px' }}>➕ Add Department</h3>
              <form onSubmit={addDepartment} style={{ display: 'flex', gap: '12px' }}>
                <input style={{ ...inputStyle, maxWidth: '320px' }} placeholder="Department name"
                  value={deptName} onChange={e => setDeptName(e.target.value)} required />
                <button type="submit" style={btnPrimary}>Add Department</button>
              </form>
            </div>
            <div style={card}>
              <h3 style={{ margin: '0 0 20px 0', color: C.text, fontSize: '17px' }}>🏛️ All Departments</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr>{['ID', 'Department Name', 'Teachers', 'Action'].map(h => <th key={h} style={thStyle}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {departments.map(d => {
                    const count = teachers.filter(t => String(t.department_id) === String(d.id)).length;
                    return (
                      <tr key={d.id}
                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td style={tdStyle}><span style={{ background: '#f1f5f9', padding: '2px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: '600' }}>#{d.id}</span></td>
                        <td style={{ ...tdStyle, fontWeight: '600' }}>🏛️ {d.department_name}</td>
                        <td style={tdStyle}>
                          <span style={{ background: count > 0 ? '#eff6ff' : '#f8fafc', color: count > 0 ? '#2563eb' : C.textMuted, padding: '2px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>
                            {count} teacher{count !== 1 ? 's' : ''}
                          </span>
                        </td>
                        <td style={tdStyle}><button style={btnDanger} onClick={() => deleteDepartment(d)}>🗑️ Delete</button></td>
                      </tr>
                    );
                  })}
                  {departments.length === 0 && (
                    <tr><td colSpan="4" style={{ ...tdStyle, textAlign: 'center', color: C.textMuted, padding: '32px' }}>No departments added yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── ROOMS ── */}
        {activeTab === 'rooms' && (
          <div>
            <div style={card}>
              <h3 style={{ margin: '0 0 20px 0', color: C.text, fontSize: '17px' }}>➕ Add Room</h3>
              <form onSubmit={addRoom} style={{ display: 'flex', gap: '12px' }}>
                <input style={{ ...inputStyle, maxWidth: '320px' }} placeholder="Room name (e.g. Room 101)"
                  value={roomName} onChange={e => setRoomName(e.target.value)} required />
                <button type="submit" style={btnPrimary}>Add Room</button>
              </form>
            </div>
            <div style={card}>
              <h3 style={{ margin: '0 0 20px 0', color: C.text, fontSize: '17px' }}>🚪 All Rooms</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '14px' }}>
                {rooms.map(r => (
                  <div key={r.id} style={{
                    border: `1.5px solid ${C.border}`, borderRadius: '12px',
                    padding: '18px 20px', display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', background: '#fafbfc',
                  }}>
                    <div>
                      <div style={{ fontSize: '20px', marginBottom: '4px' }}>🚪</div>
                      <div style={{ fontWeight: '700', color: C.text, fontSize: '15px' }}>{r.room_name}</div>
                      <div style={{ fontSize: '11px', color: C.textMuted }}>ID: {r.id}</div>
                    </div>
                    <button style={{ ...btnDanger, padding: '5px 10px' }} onClick={() => deleteRoom(r)}>✕</button>
                  </div>
                ))}
                {rooms.length === 0 && (
                  <div style={{ gridColumn: '1/-1', textAlign: 'center', color: C.textMuted, padding: '32px' }}>No rooms added yet</div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default AdminDashboard;
