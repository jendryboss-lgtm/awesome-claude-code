import React, { useState, useEffect } from 'react';
import api from '../services/api';
import '../styles/Pages.css';

const Memberships = () => {
  const [plans, setPlans] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [formData, setFormData] = useState({
    name: '', description: '', price: '', durationMonths: 1,
    features: '', isActive: true
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [plansRes, subsRes] = await Promise.all([
        api.get('/memberships/plans'),
        api.get('/memberships/subscriptions')
      ]);
      setPlans(plansRes.data);
      setSubscriptions(subsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        features: formData.features.split('\n').filter(f => f.trim())
      };
      if (editingPlan) {
        await api.put(`/memberships/plans/${editingPlan.id}`, data);
      } else {
        await api.post('/memberships/plans', data);
      }
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to save plan');
    }
  };

  const handleEdit = (plan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      description: plan.description || '',
      price: plan.price,
      durationMonths: plan.duration_months,
      features: plan.features?.join('\n') || '',
      isActive: plan.is_active
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this plan?')) {
      try {
        await api.delete(`/memberships/plans/${id}`);
        fetchData();
      } catch (error) {
        alert('Failed to delete plan');
      }
    }
  };

  const resetForm = () => {
    setEditingPlan(null);
    setFormData({
      name: '', description: '', price: '', durationMonths: 1,
      features: '', isActive: true
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h3>Membership Plans</h3>
        <button className="btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
          Add Plan
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading memberships...</div>
      ) : (
        <>
          <div className="plans-grid">
            {plans.map((plan) => (
              <div key={plan.id} className={`plan-card ${!plan.is_active ? 'inactive' : ''}`}>
                <h4>{plan.name}</h4>
                <div className="plan-price">
                  <span className="price">${plan.price}</span>
                  <span className="duration">/{plan.duration_months} month(s)</span>
                </div>
                <p>{plan.description}</p>
                <ul className="features-list">
                  {plan.features?.map((feature, i) => (
                    <li key={i}>{feature}</li>
                  ))}
                </ul>
                <div className="plan-actions">
                  <button onClick={() => handleEdit(plan)}>Edit</button>
                  <button className="danger" onClick={() => handleDelete(plan.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>

          <h3 style={{ marginTop: '2rem' }}>Active Subscriptions</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Plan</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Status</th>
                <th>Auto Renew</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((sub) => (
                <tr key={sub.id}>
                  <td>{sub.first_name} {sub.last_name}</td>
                  <td>{sub.plan_name}</td>
                  <td>{new Date(sub.start_date).toLocaleDateString()}</td>
                  <td>{sub.end_date ? new Date(sub.end_date).toLocaleDateString() : '-'}</td>
                  <td><span className={`badge status-${sub.status}`}>{sub.status}</span></td>
                  <td>{sub.auto_renew ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingPlan ? 'Edit Plan' : 'Add Plan'}</h2>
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
                  rows={2}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Duration (months)</label>
                  <input
                    type="number"
                    value={formData.durationMonths}
                    onChange={(e) => setFormData({ ...formData, durationMonths: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Features (one per line)</label>
                <textarea
                  value={formData.features}
                  onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                  rows={5}
                  placeholder="Unlimited access to gym&#10;Personal trainer sessions&#10;Nutrition planning"
                />
              </div>
              <div className="form-group checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  />
                  Active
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

export default Memberships;
