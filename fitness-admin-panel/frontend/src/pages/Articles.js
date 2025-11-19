import React, { useState, useEffect } from 'react';
import api from '../services/api';
import '../styles/Pages.css';

const Articles = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [formData, setFormData] = useState({
    title: '', content: '', excerpt: '', featuredImage: '',
    category: '', tags: '', isPublished: false
  });

  useEffect(() => {
    fetchArticles();
  }, []);

  const fetchArticles = async () => {
    try {
      const response = await api.get('/articles');
      setArticles(response.data);
    } catch (error) {
      console.error('Failed to fetch articles:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        tags: formData.tags.split(',').map(t => t.trim()).filter(t => t)
      };
      if (editingArticle) {
        await api.put(`/articles/${editingArticle.id}`, data);
      } else {
        await api.post('/articles', data);
      }
      setShowModal(false);
      resetForm();
      fetchArticles();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to save article');
    }
  };

  const handleEdit = (article) => {
    setEditingArticle(article);
    setFormData({
      title: article.title,
      content: article.content,
      excerpt: article.excerpt || '',
      featuredImage: article.featured_image || '',
      category: article.category || '',
      tags: article.tags?.join(', ') || '',
      isPublished: article.is_published
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this article?')) {
      try {
        await api.delete(`/articles/${id}`);
        fetchArticles();
      } catch (error) {
        alert('Failed to delete article');
      }
    }
  };

  const resetForm = () => {
    setEditingArticle(null);
    setFormData({
      title: '', content: '', excerpt: '', featuredImage: '',
      category: '', tags: '', isPublished: false
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h3>Articles & Blog Posts</h3>
        <button className="btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
          Add Article
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading articles...</div>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Author</th>
              <th>Status</th>
              <th>Views</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((article) => (
              <tr key={article.id}>
                <td>{article.title}</td>
                <td>{article.category || '-'}</td>
                <td>{article.author_first_name} {article.author_last_name}</td>
                <td>
                  <span className={`badge ${article.is_published ? 'status-active' : 'status-inactive'}`}>
                    {article.is_published ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td>{article.view_count}</td>
                <td>
                  <button className="btn-icon" onClick={() => handleEdit(article)}>Edit</button>
                  <button className="btn-icon danger" onClick={() => handleDelete(article.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal large" onClick={(e) => e.stopPropagation()}>
            <h2>{editingArticle ? 'Edit Article' : 'Add Article'}</h2>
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
                <label>Content</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={10}
                  required
                />
              </div>
              <div className="form-group">
                <label>Excerpt</label>
                <textarea
                  value={formData.excerpt}
                  onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                  rows={2}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Tags (comma separated)</label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Featured Image URL</label>
                <input
                  type="url"
                  value={formData.featuredImage}
                  onChange={(e) => setFormData({ ...formData, featuredImage: e.target.value })}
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
                  {editingArticle ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Articles;
