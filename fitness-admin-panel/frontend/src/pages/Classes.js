import React, { useState, useEffect } from 'react';
import api from '../services/api';
import '../styles/Pages.css';

const Classes = () => {
  const [classes, setClasses] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [formData, setFormData] = useState({
    name: '', description: '', classType: '', instructorId: '',
    durationMinutes: 60, maxParticipants: 20, location: '',
    isVirtual: false, virtualLink: ''
  });
  const [scheduleData, setScheduleData] = useState({
    classId: '', scheduledDate: '', startTime: '', endTime: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [classesRes, schedulesRes, trainersRes] = await Promise.all([
        api.get('/classes'),
        api.get('/classes/schedules'),
        api.get('/classes/trainers')
      ]);
      setClasses(classesRes.data);
      setSchedules(schedulesRes.data);
      setTrainers(trainersRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingClass) {
        await api.put(`/classes/${editingClass.id}`, formData);
      } else {
        await api.post('/classes', formData);
      }
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to save class');
    }
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/classes/schedules', scheduleData);
      setShowScheduleModal(false);
      setScheduleData({ classId: '', scheduledDate: '', startTime: '', endTime: '' });
      fetchData();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to create schedule');
    }
  };

  const handleEdit = (cls) => {
    setEditingClass(cls);
    setFormData({
      name: cls.name,
      description: cls.description || '',
      classType: cls.class_type,
      instructorId: cls.instructor_id || '',
      durationMinutes: cls.duration_minutes,
      maxParticipants: cls.max_participants,
      location: cls.location || '',
      isVirtual: cls.is_virtual,
      virtualLink: cls.virtual_link || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this class?')) {
      try {
        await api.delete(`/classes/${id}`);
        fetchData();
      } catch (error) {
        alert('Failed to delete class');
      }
    }
  };

  const resetForm = () => {
    setEditingClass(null);
    setFormData({
      name: '', description: '', classType: '', instructorId: '',
      durationMinutes: 60, maxParticipants: 20, location: '',
      isVirtual: false, virtualLink: ''
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h3>Fitness Classes</h3>
        <div className="header-actions">
          <button className="btn-secondary" onClick={() => setShowScheduleModal(true)}>
            Schedule Class
          </button>
          <button className="btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
            Add Class
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading classes...</div>
      ) : (
        <>
          <div className="card-grid">
            {classes.map((cls) => (
              <div key={cls.id} className="content-card">
                <div className="card-body">
                  <h4>{cls.name}</h4>
                  <p>{cls.description?.substring(0, 100)}...</p>
                  <div className="card-meta">
                    <span>{cls.class_type}</span>
                    <span>{cls.duration_minutes} min</span>
                    <span>Max {cls.max_participants}</span>
                  </div>
                  <p className="instructor">
                    Instructor: {cls.instructor_first_name} {cls.instructor_last_name}
                  </p>
                  <div className="card-actions">
                    <button onClick={() => handleEdit(cls)}>Edit</button>
                    <button className="danger" onClick={() => handleDelete(cls.id)}>Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <h3 style={{ marginTop: '2rem' }}>Upcoming Schedules</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Date</th>
                <th>Time</th>
                <th>Instructor</th>
                <th>Booked</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((schedule) => (
                <tr key={schedule.id}>
                  <td>{schedule.class_name}</td>
                  <td>{new Date(schedule.scheduled_date).toLocaleDateString()}</td>
                  <td>{schedule.start_time} - {schedule.end_time}</td>
                  <td>{schedule.instructor_first_name} {schedule.instructor_last_name}</td>
                  <td>{schedule.booked_count}</td>
                  <td><span className={`badge status-${schedule.status}`}>{schedule.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingClass ? 'Edit Class' : 'Add Class'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Class Type</label>
                  <select
                    value={formData.classType}
                    onChange={(e) => setFormData({ ...formData, classType: e.target.value })}
                    required
                  >
                    <option value="">Select type</option>
                    <option value="yoga">Yoga</option>
                    <option value="pilates">Pilates</option>
                    <option value="hiit">HIIT</option>
                    <option value="strength">Strength</option>
                    <option value="cardio">Cardio</option>
                    <option value="dance">Dance</option>
                    <option value="cycling">Cycling</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Instructor</label>
                  <select
                    value={formData.instructorId}
                    onChange={(e) => setFormData({ ...formData, instructorId: e.target.value })}
                  >
                    <option value="">Select instructor</option>
                    {trainers.map((trainer) => (
                      <option key={trainer.id} value={trainer.id}>
                        {trainer.first_name} {trainer.last_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Duration (minutes)</label>
                  <input
                    type="number"
                    value={formData.durationMinutes}
                    onChange={(e) => setFormData({ ...formData, durationMinutes: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Max Participants</label>
                  <input
                    type="number"
                    value={formData.maxParticipants}
                    onChange={(e) => setFormData({ ...formData, maxParticipants: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </div>
              <div className="form-group checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.isVirtual}
                    onChange={(e) => setFormData({ ...formData, isVirtual: e.target.checked })}
                  />
                  Virtual Class
                </label>
              </div>
              {formData.isVirtual && (
                <div className="form-group">
                  <label>Virtual Link</label>
                  <input
                    type="url"
                    value={formData.virtualLink}
                    onChange={(e) => setFormData({ ...formData, virtualLink: e.target.value })}
                  />
                </div>
              )}
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingClass ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showScheduleModal && (
        <div className="modal-overlay" onClick={() => setShowScheduleModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Schedule Class</h2>
            <form onSubmit={handleScheduleSubmit}>
              <div className="form-group">
                <label>Class</label>
                <select
                  value={scheduleData.classId}
                  onChange={(e) => setScheduleData({ ...scheduleData, classId: e.target.value })}
                  required
                >
                  <option value="">Select class</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Date</label>
                <input
                  type="date"
                  value={scheduleData.scheduledDate}
                  onChange={(e) => setScheduleData({ ...scheduleData, scheduledDate: e.target.value })}
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Start Time</label>
                  <input
                    type="time"
                    value={scheduleData.startTime}
                    onChange={(e) => setScheduleData({ ...scheduleData, startTime: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>End Time</label>
                  <input
                    type="time"
                    value={scheduleData.endTime}
                    onChange={(e) => setScheduleData({ ...scheduleData, endTime: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowScheduleModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Classes;
