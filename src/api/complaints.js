/**
 * RESQ AI – Complaints & Feedback Management API
 */

const STORAGE_KEY = 'resq_complaints_data';

const DEFAULT_COMPLAINTS = [
  {
    id: 'CMP-1001',
    name: 'Rahul Sharma',
    email: 'rahul.s@example.com',
    phone: '+91 98765 43210',
    category: 'Ambulance Delay',
    subject: 'Ambulance took 25 minutes to arrive',
    description: 'Requested basic life support ambulance near Central Park. The vehicle arrived later than expected due to route misdirection.',
    priority: 'HIGH',
    status: 'NEW',
    date: '2026-08-24 21:15'
  },
  {
    id: 'CMP-1002',
    name: 'Dr. Anita Roy',
    email: 'anita.roy@cityhospital.org',
    phone: '+91 98123 76543',
    category: 'Hospital Data Update',
    subject: 'ICU Bed count displayed incorrectly',
    description: 'Our hospital ICU bed count showed 24 available instead of current 12 occupied. Request update on dashboard.',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    date: '2026-08-24 18:40'
  },
  {
    id: 'CMP-1003',
    name: 'Vikram Patel',
    email: 'vikram.p@example.com',
    phone: '+91 97654 32109',
    category: 'Technical Issue',
    subject: 'Location pin precision on mobile',
    description: 'GPS locator pin offset by approximately 200 meters in low connectivity zone.',
    priority: 'LOW',
    status: 'RESOLVED',
    date: '2026-08-23 14:05'
  }
];

export function getComplaints() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_COMPLAINTS));
      return DEFAULT_COMPLAINTS;
    }
    return JSON.parse(data);
  } catch (err) {
    console.error('Failed to load complaints:', err);
    return DEFAULT_COMPLAINTS;
  }
}

export function saveComplaints(complaints) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
  } catch (err) {
    console.error('Failed to save complaints:', err);
  }
}

export function submitComplaint(complaintData) {
  const complaints = getComplaints();
  const newComplaint = {
    id: `CMP-${Math.floor(1000 + Math.random() * 9000)}`,
    name: complaintData.name || 'Anonymous User',
    email: complaintData.email || 'N/A',
    phone: complaintData.phone || 'N/A',
    category: complaintData.category || 'General Issue',
    subject: complaintData.subject || 'User Complaint / Feedback',
    description: complaintData.description || '',
    priority: complaintData.priority || 'MEDIUM',
    status: 'NEW',
    date: new Date().toISOString().replace('T', ' ').substring(0, 16)
  };

  complaints.unshift(newComplaint);
  saveComplaints(complaints);
  return { ok: true, complaint: newComplaint };
}

export function updateComplaintStatus(id, newStatus) {
  const complaints = getComplaints();
  const target = complaints.find(c => c.id === id);
  if (target) {
    target.status = newStatus;
    saveComplaints(complaints);
    return { ok: true, complaint: target };
  }
  return { ok: false, message: 'Complaint not found' };
}

export function deleteComplaint(id) {
  let complaints = getComplaints();
  const initialLen = complaints.length;
  complaints = complaints.filter(c => c.id !== id);
  saveComplaints(complaints);
  return { ok: complaints.length < initialLen };
}
