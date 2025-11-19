import React, { useState, useEffect } from 'react';
import api from '../services/api';
import '../styles/Pages.css';

const Workouts = () => {
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState(null);
  const [formData, setFormData] = useState({
    title: '', description: '', difficulty: 'beginner', durationWeeks: 4,
    category: '', imageUrl: '', isPublished: false
  });

  useEffect(() => {
    fetchWorkouts();
  }, []);

  const fetchWorkouts = async () => {
    try {
      const response = await api.get('/workouts');
      setWorkouts(response.data);
    } catch (error) {
      console.error('Failed to fetch workouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingWorkout) {
        await api.put(`/workouts/${editingWorkout.id}`, formData);
      } else {
        await api.post('/workouts', formData);
      }
      setShowModal(false);
      resetForm();
      fetchWorkouts();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to save workout');
    }
  };

  const handleEdit = (workout) => {
    setEditingWorkout(workout);
    setFormData({
      title: workout.title,
      description: workout.description || '',
      difficulty: workout.difficulty,
      durationWeeks: workout.duration_weeks,
      category: workout.category || '',
      imageUrl: workout.image_url || '',
      isPublished: workout.is_published
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this workout?')) {
      try {
        await api.delete(`/workouts/${id}`);
        fetchWorkouts();
      } catch (error) {
        alert('Failed to delete workout');
      }
    }
  };

  const resetForm = () => {
    setEditingWorkout(null);
    setFormData({
      title: '', description: '', difficulty: 'beginner', durationWeeks: 4,
      category: '', imageUrl: '', isPublished: false
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h3>Workout Programs</h3>
        <button className="btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
          Add Workout
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading workouts...</div>
      ) : (
        <div className="card-grid">
          {workouts.map((workout) => (
            <div key={workout.id} className="content-card">
              {workout.image_url && <img src={workout.image_url} alt={workout.title} />}
              <div className="card-body">
                <h4>{workout.title}</h4>
                <p>{workout.description?.substring(0, 100)}...</p>
                <div className="card-meta">
                  <span className={`badge difficulty-${workout.difficulty}`}>{workout.difficulty}</span>
                  <span>{workout.duration_weeks} weeks</span>
                  <span>{workout.exercise_count || 0} exercises</span>
                </div>
                <div className="card-status">
                  <span className={`badge ${workout.is_published ? 'status-active' : 'status-inactive'}`}>
                    {workout.is_published ? 'Published' : 'Draft'}
                  </span>
                </div>
                <div className="card-actions">
                  <button onClick={() => handleEdit(workout)}>Edit</button>
                  <button className="danger" onClick={() => handleDelete(workout.id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingWorkout ? 'Edit Workout' : 'Add Workout'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Difficulty</label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Duration (weeks)</label>
                  <input
                    type="number"
                    value={formData.durationWeeks}
                    onChange={(e) => setFormData({ ...formData, durationWeeks: e.target.value })}
                    min={1}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Category</label>
                <input
                  type="text"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="e.g., Strength, Cardio, HIIT"
                />
              </div>
              <div className="form-group">
                <label>Image URL</label>
                <input
                  type="url"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                />
              </div>
              <div className="form-group checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.isPublished}
                    onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
                  />
                  Published
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingWorkout ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Workouts;
