// server.js — Teacher Scheduling System Backend
// Run: node server.js

const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ─────────────────────────────────────────────
// DATABASE CONNECTION
// ─────────────────────────────────────────────
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',         // change if needed
  password: 'aalok1234',         // change to your MySQL password
  database: 'teacher_scheduling'
});

db.connect((err) => {
  if (err) {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  }
  console.log('Connected to MySQL database.');
});

// Helper: run a query and return a Promise
function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) reject(err);
      else resolve(results);
    });
  });
}

// Slot → time label mapping
const SLOT_TIMES = {
  1: '8:00-9:00',
  2: '9:00-10:00',
  3: '10:00-11:00',
  4: '11:00-12:00',
  5: '12:00-1:00',
  6: '1:00-2:00',
  7: '2:00-3:00',
  8: '3:00-4:00'
};

// ─────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────

// POST /login
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password required' });

  try {
    const rows = await query(
      'SELECT id, name, email, role, department_id FROM teachers WHERE email = ? AND password = ?',
      [email, password]
    );
    if (rows.length === 0)
      return res.status(401).json({ error: 'Invalid email or password' });

    res.json({ message: 'Login successful', user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────
// ADMIN — TEACHERS
// ─────────────────────────────────────────────

// GET /teachers
app.get('/teachers', async (req, res) => {
  try {
    const rows = await query(
      `SELECT t.id, t.name, t.email, t.role, t.department_id, d.department_name
       FROM teachers t
       LEFT JOIN departments d ON t.department_id = d.id`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /add-teacher
app.post('/add-teacher', async (req, res) => {
  const { name, email, password, role, department_id } = req.body;
  if (!name || !email || !password || !role)
    return res.status(400).json({ error: 'All fields required' });

  // Teacher and HOD must have a department
  if ((role === 'teacher' || role === 'hod') && !department_id)
    return res.status(400).json({ error: 'Department is required for Teacher and HOD' });

  try {
    // HOD constraint: only one HOD per department
    if (role === 'hod') {
      const existing = await query(
        'SELECT id FROM teachers WHERE role = ? AND department_id = ?',
        ['hod', department_id]
      );
      if (existing.length > 0)
        return res.status(400).json({ error: 'HOD already exists for this department' });
    }

    await query(
      'INSERT INTO teachers (name, email, password, role, department_id) VALUES (?, ?, ?, ?, ?)',
      [name, email, password, role, department_id || null]
    );
    res.json({ message: 'Teacher added successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(400).json({ error: 'Email already exists' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /teacher/:id — edit teacher details
app.put('/teacher/:id', async (req, res) => {
  const { name, email, password, role, department_id, requesting_user_id } = req.body;

  if (!name || !email || !role)
    return res.status(400).json({ error: 'Name, email and role are required' });

  // Safety: logged-in admin cannot change their own role away from admin
  if (requesting_user_id && parseInt(req.params.id) === parseInt(requesting_user_id)) {
    const self = await query('SELECT role FROM teachers WHERE id = ?', [req.params.id]);
    if (self.length > 0 && self[0].role === 'admin' && role !== 'admin') {
      return res.status(400).json({ error: 'You cannot change your own role away from admin. Ask another admin to do this.' });
    }
  }

  // Teacher and HOD must have a department
  if ((role === 'teacher' || role === 'hod') && !department_id)
    return res.status(400).json({ error: 'Department is required for Teacher and HOD' });

  try {
    // HOD constraint: if changing to HOD, check no other HOD in that dept
    if (role === 'hod' && department_id) {
      const existing = await query(
        'SELECT id FROM teachers WHERE role = ? AND department_id = ? AND id != ?',
        ['hod', department_id, req.params.id]
      );
      if (existing.length > 0)
        return res.status(400).json({ error: 'HOD already exists for this department' });
    }

    // If password provided update it, otherwise keep existing
    if (password && password.trim() !== '') {
      await query(
        'UPDATE teachers SET name=?, email=?, password=?, role=?, department_id=? WHERE id=?',
        [name, email, password, role, department_id || null, req.params.id]
      );
    } else {
      await query(
        'UPDATE teachers SET name=?, email=?, role=?, department_id=? WHERE id=?',
        [name, email, role, department_id || null, req.params.id]
      );
    }
    res.json({ message: 'Teacher updated successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(400).json({ error: 'Email already exists' });
    res.status(500).json({ error: err.message });
  }
});

// DELETE /teacher/:id
app.delete('/teacher/:id', async (req, res) => {
  try {
    const { requesting_admin_id } = req.body;

    // Rule 1: Admin cannot delete themselves
    if (parseInt(req.params.id) === parseInt(requesting_admin_id))
      return res.status(400).json({ error: 'You cannot delete your own account' });

    // Rule 2: Cannot delete the last remaining admin
    const target = await query('SELECT role FROM teachers WHERE id = ?', [req.params.id]);
    if (target.length === 0)
      return res.status(404).json({ error: 'Teacher not found' });

    if (target[0].role === 'admin') {
      const adminCount = await query("SELECT COUNT(*) as count FROM teachers WHERE role = 'admin'");
      if (adminCount[0].count <= 1)
        return res.status(400).json({ error: 'Cannot delete the last admin. Assign another admin first.' });
    }

    await query('DELETE FROM teachers WHERE id = ?', [req.params.id]);
    res.json({ message: 'Teacher deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────
// ADMIN — DEPARTMENTS
// ─────────────────────────────────────────────

// GET /departments
app.get('/departments', async (req, res) => {
  try {
    const rows = await query('SELECT * FROM departments');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /add-department
app.post('/add-department', async (req, res) => {
  const { department_name } = req.body;
  if (!department_name)
    return res.status(400).json({ error: 'Department name required' });

  try {
    await query('INSERT INTO departments (department_name) VALUES (?)', [department_name]);
    res.json({ message: 'Department added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /department/:id
app.delete('/department/:id', async (req, res) => {
  try {
    await query('DELETE FROM departments WHERE id = ?', [req.params.id]);
    res.json({ message: 'Department deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────
// ADMIN — ROOMS
// ─────────────────────────────────────────────

// GET /rooms
app.get('/rooms', async (req, res) => {
  try {
    const rows = await query('SELECT * FROM rooms');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /add-room
app.post('/add-room', async (req, res) => {
  const { room_name } = req.body;
  if (!room_name)
    return res.status(400).json({ error: 'Room name required' });

  try {
    await query('INSERT INTO rooms (room_name) VALUES (?)', [room_name]);
    res.json({ message: 'Room added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /room/:id
app.delete('/room/:id', async (req, res) => {
  try {
    await query('DELETE FROM rooms WHERE id = ?', [req.params.id]);
    res.json({ message: 'Room deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────
// HOD — SUBJECTS
// ─────────────────────────────────────────────

// GET /subjects?department_id=X
app.get('/subjects', async (req, res) => {
  const { department_id } = req.query;
  try {
    const rows = await query(
      'SELECT * FROM subjects WHERE department_id = ?',
      [department_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /add-subject
app.post('/add-subject', async (req, res) => {
  const { subject_name, department_id } = req.body;
  if (!subject_name || !department_id)
    return res.status(400).json({ error: 'Subject name and department required' });

  try {
    await query(
      'INSERT INTO subjects (subject_name, department_id) VALUES (?, ?)',
      [subject_name, department_id]
    );
    res.json({ message: 'Subject added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /subject/:id
app.delete('/subject/:id', async (req, res) => {
  try {
    await query('DELETE FROM subjects WHERE id = ?', [req.params.id]);
    res.json({ message: 'Subject deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────
// HOD — SCHEDULE
// ─────────────────────────────────────────────

// GET /hod-teachers?department_id=X
app.get('/hod-teachers', async (req, res) => {
  const { department_id } = req.query;
  try {
    const rows = await query(
      "SELECT id, name FROM teachers WHERE department_id = ? AND role = 'teacher'",
      [department_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /schedule — assign a schedule entry
app.post('/schedule', async (req, res) => {
  const { teacher_id, subject_id, room_id, day, slot, hod_department_id } = req.body;

  if (!teacher_id || !subject_id || !room_id || !day || !slot || !hod_department_id)
    return res.status(400).json({ error: 'All fields required' });

  try {
    // 1. Department rule: teacher must belong to HOD's department
    const teacherRows = await query(
      'SELECT department_id FROM teachers WHERE id = ?',
      [teacher_id]
    );
    if (teacherRows.length === 0)
      return res.status(404).json({ error: 'Teacher not found' });

    if (teacherRows[0].department_id != hod_department_id)
      return res.status(403).json({ error: 'Teacher does not belong to your department' });

    // 2. Subject must belong to HOD's department
    const subjectRows = await query(
      'SELECT department_id FROM subjects WHERE id = ?',
      [subject_id]
    );
    if (subjectRows.length === 0)
      return res.status(404).json({ error: 'Subject not found' });

    if (subjectRows[0].department_id != hod_department_id)
      return res.status(403).json({ error: 'Subject does not belong to your department' });

    // 3. Empty slot rule: no existing schedule for this day+slot for room or teacher
    const slotCheck = await query(
      'SELECT id FROM schedule WHERE day = ? AND slot = ? AND (room_id = ? OR teacher_id = ?)',
      [day, slot, room_id, teacher_id]
    );
    if (slotCheck.length > 0)
      return res.status(400).json({ error: 'Slot already occupied (room or teacher conflict)' });

    // 4. Lunch break rule: teacher cannot have classes in BOTH slot 5 (12-1) AND slot 6 (1-2)
    const slotNum = parseInt(slot);
    if (slotNum === 5 || slotNum === 6) {
      const otherSlot = slotNum === 5 ? 6 : 5;
      const lunchCheck = await query(
        'SELECT id FROM schedule WHERE teacher_id = ? AND day = ? AND slot = ?',
        [teacher_id, day, otherSlot]
      );
      if (lunchCheck.length > 0)
        return res.status(400).json({
          error: 'Lunch break conflict: teacher cannot have consecutive classes from 12:00 to 2:00'
        });
    }

    // 5. Daily workload rule: max 6 classes per day per teacher
    const MAX_PER_DAY = 6;
    const dailyCount = await query(
      'SELECT COUNT(*) as count FROM schedule WHERE teacher_id = ? AND day = ?',
      [teacher_id, day]
    );
    if (dailyCount[0].count >= MAX_PER_DAY) {
      return res.status(400).json({
        error: `Daily limit reached: a teacher can have a maximum of ${MAX_PER_DAY} classes per day. This teacher already has ${dailyCount[0].count} classes on ${day}.`
      });
    }

    // 6. Weekly workload rule: max 28 classes per week per teacher
    const MAX_PER_WEEK = 28;
    const weeklyCount = await query(
      'SELECT COUNT(*) as count FROM schedule WHERE teacher_id = ?',
      [teacher_id]
    );
    if (weeklyCount[0].count >= MAX_PER_WEEK) {
      return res.status(400).json({
        error: `Weekly limit reached: a teacher can have a maximum of ${MAX_PER_WEEK} classes per week. This teacher already has ${weeklyCount[0].count} classes this week.`
      });
    }

    // All checks passed — insert schedule
    await query(
      'INSERT INTO schedule (teacher_id, subject_id, room_id, day, slot) VALUES (?, ?, ?, ?, ?)',
      [teacher_id, subject_id, room_id, day, slot]
    );
    res.json({ message: 'Schedule assigned successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /schedule/:id
app.delete('/schedule/:id', async (req, res) => {
  const { hod_department_id } = req.body;
  try {
    // Cross-department protection
    if (hod_department_id) {
      const rows = await query(
        `SELECT s.id FROM schedule s
         JOIN teachers t ON s.teacher_id = t.id
         WHERE s.id = ? AND t.department_id = ?`,
        [req.params.id, hod_department_id]
      );
      if (rows.length === 0)
        return res.status(403).json({ error: 'Cannot delete schedule of another department' });
    }
    await query('DELETE FROM schedule WHERE id = ?', [req.params.id]);
    res.json({ message: 'Schedule deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /room-schedule/:room_id — timetable for a room
app.get('/room-schedule/:room_id', async (req, res) => {
  try {
    const rows = await query(
      `SELECT s.id, s.day, s.slot, t.name AS teacher_name, sub.subject_name, r.room_name
       FROM schedule s
       JOIN teachers t ON s.teacher_id = t.id
       JOIN subjects sub ON s.subject_id = sub.id
       JOIN rooms r ON s.room_id = r.id
       WHERE s.room_id = ?
       ORDER BY FIELD(s.day,'MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'), s.slot`,
      [req.params.room_id]
    );
    const result = rows.map(r => ({ ...r, slot_time: SLOT_TIMES[r.slot] }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /empty-rooms?day=MONDAY&slot=1
app.get('/empty-rooms', async (req, res) => {
  const { day, slot } = req.query;
  if (!day || !slot)
    return res.status(400).json({ error: 'day and slot required' });

  try {
    const bookedRooms = await query(
      'SELECT room_id FROM schedule WHERE day = ? AND slot = ?',
      [day, slot]
    );
    const bookedIds = bookedRooms.map(r => r.room_id);

    let availableRooms;
    if (bookedIds.length === 0) {
      availableRooms = await query('SELECT * FROM rooms');
    } else {
      availableRooms = await query(
        `SELECT * FROM rooms WHERE id NOT IN (${bookedIds.map(() => '?').join(',')})`,
        bookedIds
      );
    }
    res.json(availableRooms);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /dept-schedule?department_id=X
app.get('/dept-schedule', async (req, res) => {
  const { department_id } = req.query;
  try {
    const rows = await query(
      `SELECT s.id, s.day, s.slot, t.name AS teacher_name, sub.subject_name, r.room_name
       FROM schedule s
       JOIN teachers t ON s.teacher_id = t.id
       JOIN subjects sub ON s.subject_id = sub.id
       JOIN rooms r ON s.room_id = r.id
       WHERE t.department_id = ?
       ORDER BY FIELD(s.day,'MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'), s.slot`,
      [department_id]
    );
    const result = rows.map(r => ({ ...r, slot_time: SLOT_TIMES[r.slot] }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────
// TEACHER — PERSONAL TIMETABLE
// ─────────────────────────────────────────────

// GET /teacher-schedule/:id
app.get('/teacher-schedule/:id', async (req, res) => {
  try {
    const rows = await query(
      `SELECT s.id, s.day, s.slot, sub.subject_name, r.room_name
       FROM schedule s
       JOIN subjects sub ON s.subject_id = sub.id
       JOIN rooms r ON s.room_id = r.id
       WHERE s.teacher_id = ?
       ORDER BY FIELD(s.day,'MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'), s.slot`,
      [req.params.id]
    );
    const result = rows.map(r => ({ ...r, slot_time: SLOT_TIMES[r.slot] }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
