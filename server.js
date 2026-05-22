const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serve frontend files

// Database Connection
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'hostel_management'
});

db.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL database:', err);
    return;
  }
  console.log('Connected to MySQL database.');
});

// --- API ROUTES ---

// 1. Login Route
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const query = 'SELECT * FROM users WHERE username = ? AND password = ?';
  
  db.query(query, [username, password], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    
    if (results.length > 0) {
      const user = results[0];
      res.json({ success: true, message: 'Login successful', role: user.role, user_id: user.user_id });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  });
});

// 2. Register Route (Student)
app.post('/api/register', (req, res) => {
  const { username, password, first_name, last_name, email, phone } = req.body;
  
  // First insert into users table
  const userQuery = 'INSERT INTO users (username, password, role) VALUES (?, ?, "student")';
  db.query(userQuery, [username, password], (err, userResult) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ success: false, message: 'Username already exists' });
      }
      return res.status(500).json({ error: err.message });
    }
    
    const userId = userResult.insertId;
    
    // Then insert into students table
    const studentQuery = 'INSERT INTO students (user_id, first_name, last_name, email, phone) VALUES (?, ?, ?, ?, ?)';
    db.query(studentQuery, [userId, first_name, last_name, email, phone], (err, studentResult) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ success: false, message: 'Email already exists' });
        }
        return res.status(500).json({ error: err.message });
      }
      
      res.json({ success: true, message: 'Registration successful. You can now login.' });
    });
  });
});

// --- ADMIN ROUTES ---

// Get all rooms (Dynamic status calculation)
app.get('/api/admin/rooms', (req, res) => {
  const query = `
    SELECT r.room_id, r.room_number, r.capacity, r.type, 
           COUNT(a.allocation_id) as occupied,
           IF(COUNT(a.allocation_id) >= r.capacity, 'Full', 'Available') as status
    FROM rooms r
    LEFT JOIN allocations a ON r.room_id = a.room_id
    GROUP BY r.room_id
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Add a new room
app.post('/api/admin/rooms', (req, res) => {
  const { room_number, capacity, type } = req.body;
  const query = 'INSERT INTO rooms (room_number, capacity, type) VALUES (?, ?, ?)';
  db.query(query, [room_number, capacity, type], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: 'Room added successfully' });
  });
});

// Get all students
app.get('/api/admin/students', (req, res) => {
  const query = `
    SELECT s.*, u.username, r.room_number 
    FROM students s 
    JOIN users u ON s.user_id = u.user_id
    LEFT JOIN allocations a ON s.student_id = a.student_id
    LEFT JOIN rooms r ON a.room_id = r.room_id
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Allocate Room
app.post('/api/admin/allocate', (req, res) => {
  const { student_id, room_id } = req.body;
  const date = new Date().toISOString().slice(0, 10);
  
  // First insert allocation
  const query = 'INSERT INTO allocations (student_id, room_id, allocation_date) VALUES (?, ?, ?)';
  db.query(query, [student_id, room_id, date], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    
    // Check current occupancy vs capacity
    db.query(`
      SELECT r.capacity, COUNT(a.allocation_id) as occupied 
      FROM rooms r 
      LEFT JOIN allocations a ON r.room_id = a.room_id 
      WHERE r.room_id = ? 
      GROUP BY r.room_id
    `, [room_id], (err, occResults) => {
      if (occResults && occResults.length > 0) {
        const { capacity, occupied } = occResults[0];
        if (occupied >= capacity) {
          db.query('UPDATE rooms SET status = "Full" WHERE room_id = ?', [room_id]);
        } else {
          db.query('UPDATE rooms SET status = "Available" WHERE room_id = ?', [room_id]);
        }
      }
      res.json({ success: true, message: 'Room allocated successfully' });
    });
  });
});

// Get all complaints for admin
app.get('/api/admin/complaints', (req, res) => {
  const query = `
    SELECT c.*, s.first_name, s.last_name, r.room_number
    FROM complaints c
    JOIN students s ON c.student_id = s.student_id
    LEFT JOIN allocations a ON s.student_id = a.student_id
    LEFT JOIN rooms r ON a.room_id = r.room_id
    ORDER BY c.created_at DESC
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Get all leave requests for admin
app.get('/api/admin/leaves', (req, res) => {
  const query = `
    SELECT l.*, s.first_name, s.last_name
    FROM leave_requests l
    JOIN students s ON l.student_id = s.student_id
    ORDER BY l.created_at DESC
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Resolve Complaint
app.post('/api/admin/complaint/resolve', (req, res) => {
  const { complaint_id } = req.body;
  const query = 'UPDATE complaints SET status = "Resolved" WHERE complaint_id = ?';
  db.query(query, [complaint_id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: 'Complaint resolved' });
  });
});

// Update Leave Status
app.post('/api/admin/leave/status', (req, res) => {
  const { leave_id, status } = req.body;
  const query = 'UPDATE leave_requests SET status = ? WHERE leave_id = ?';
  db.query(query, [status, leave_id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: `Leave ${status.toLowerCase()} successfully` });
  });
});

// --- STUDENT ROUTES ---

// Get student details (for dashboard)
app.get('/api/student/:user_id', (req, res) => {
  const { user_id } = req.params;
  const query = `
    SELECT s.*, r.room_number, r.type
    FROM students s
    LEFT JOIN allocations a ON s.student_id = a.student_id
    LEFT JOIN rooms r ON a.room_id = r.room_id
    WHERE s.user_id = ?
  `;
  db.query(query, [user_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results[0] || {});
  });
});

// Submit Complaint
app.post('/api/student/complaint', (req, res) => {
  const { user_id, issue_type, description } = req.body;
  // Get student_id from user_id
  db.query('SELECT student_id FROM students WHERE user_id = ?', [user_id], (err, results) => {
    if (err || results.length === 0) return res.status(400).json({ error: 'Student not found' });
    const student_id = results[0].student_id;
    
    const query = 'INSERT INTO complaints (student_id, issue_type, description) VALUES (?, ?, ?)';
    db.query(query, [student_id, issue_type, description], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, message: 'Complaint raised successfully' });
    });
  });
});

// Submit Leave Request
app.post('/api/student/leave', (req, res) => {
  const { user_id, from_date, to_date, reason } = req.body;
  db.query('SELECT student_id FROM students WHERE user_id = ?', [user_id], (err, results) => {
    if (err || results.length === 0) return res.status(400).json({ error: 'Student not found' });
    const student_id = results[0].student_id;
    
    const query = 'INSERT INTO leave_requests (student_id, from_date, to_date, reason) VALUES (?, ?, ?, ?)';
    db.query(query, [student_id, from_date, to_date, reason], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, message: 'Leave request submitted successfully' });
    });
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
