import React, { useState, useEffect } from 'react';
import api from '../services/api';
import '../styles/Pages.css';

const Nutrition = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [formData, setFormData] = useState({
    title: '', description: '', caloriesTarget: '', proteinGrams: '',
    carbsGrams: '', fatGrams: '', mealCount: 3, dietType: '', isPublished: false
  });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await api.get('/nutrition');
      setPlans(response.data);
    } catch (error) {
      console.error('Failed to fetch nutrition plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingPlan) {
        await api.put(`/nutrition/${editingPlan.id}`, formData);
      } else {
        await api.post('/nutrition', formData);
      }
      setShowModal(false);
      resetForm();
      fetchPlans();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to save plan');
    }
  };

  const handleEdit = (plan) => {
    setEditingPlan(plan);
    setFormData({
      title: plan.title,
      description: plan.description || '',
      caloriesTarget: plan.calories_target || '',
      proteinGrams: plan.protein_grams || '',
      carbsGrams: plan.carbs_grams || '',
      fatGrams: plan.fat_grams || '',
      mealCount: plan.meal_count || 3,
      dietType: plan.diet_type || '',
      isPublished: plan.is_published
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this nutrition plan?')) {
      try {
        await api.delete(`/nutrition/${id}`);
        fetchPlans();
      } catch (error) {
        alert('Failed to delete plan');
      }
    }
  };

  const resetForm = () => {
    setEditingPlan(null);
    setFormData({
      title: '', description: '', caloriesTarget: '', proteinGrams: '',
      carbsGrams: '', fatGrams: '', mealCount: 3, dietType: '', isPublished: false
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h3>Nutrition Plans</h3>
        <button className="btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
          Add Plan
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading nutrition plans...</div>
      ) : (
        <div className="card-grid">
          {plans.map((plan) => (
            <div key={plan.id} className="content-card">
              <div className="card-body">
                <h4>{plan.title}</h4>
                <p>{plan.description?.substring(0, 100)}...</p>
                <div className="card-meta">
                  <span>{plan.calories_target} cal</span>
                  <span>{plan.meal_count} meals/day</span>
                  <span>{plan.diet_type || 'General'}</span>
                </div>
                <div className="macro-info">
                  <span>P: {plan.protein_grams}g</span>
                  <span>C: {plan.carbs_grams}g</span>
                  <span>F: {plan.fat_grams}g</span>
                </div>
                <div className="card-status">
                  <span className={`badge ${plan.is_published ? 'status-active' : 'status-inactive'}`}>
                    {plan.is_published ? 'Published' : 'Draft'}
                  </span>
                </div>
                <div className="card-actions">
                  <button onClick={() => handleEdit(plan)}>Edit</button>
                  <button className="danger" onClick={() => handleDelete(plan.id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingPlan ? 'Edit Nutrition Plan' : 'Add Nutrition Plan'}</h2>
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
                  rows={3}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Calories Target</label>
                  <input
                    type="number"
                    value={formData.caloriesTarget}
                    onChange={(e) => setFormData({ ...formData, caloriesTarget: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Meals per Day</label>
                  <input
                    type="number"
                    value={formData.mealCount}
                    onChange={(e) => setFormData({ ...formData, mealCount: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row triple">
                <div className="form-group">
                  <label>Protein (g)</label>
                  <input
                    type="number"
                    value={formData.proteinGrams}
                    onChange={(e) => setFormData({ ...formData, proteinGrams: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Carbs (g)</label>
                  <input
                    type="number"
                    value={formData.carbsGrams}
                    onChange={(e) => setFormData({ ...formData, carbsGrams: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Fat (g)</label>
                  <input
                    type="number"
                    value={formData.fatGrams}
                    onChange={(e) => setFormData({ ...formData, fatGrams: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Diet Type</label>
                <select
                  value={formData.dietType}
                  onChange={(e) => setFormData({ ...formData, dietType: e.target.value })}
                >
                  <option value="">Select diet type</option>
                  <option value="balanced">Balanced</option>
                  <option value="keto">Keto</option>
                  <option value="vegan">Vegan</option>
                  <option value="vegetarian">Vegetarian</option>
                  <option value="paleo">Paleo</option>
                  <option value="low-carb">Low Carb</option>
                </select>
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
                  {editingPlan ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Nutrition;
