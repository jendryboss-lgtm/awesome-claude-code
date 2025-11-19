import React, { useState, useEffect } from 'react';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import api from '../services/api';
import '../styles/Dashboard.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, revenueRes] = await Promise.all([
        api.get('/analytics/dashboard'),
        api.get('/analytics/revenue?period=month'),
      ]);
      setStats(statsRes.data);
      setRevenue(revenueRes.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;

  const revenueChartData = {
    labels: revenue.map(r => r.period),
    datasets: [{
      label: 'Revenue',
      data: revenue.map(r => parseFloat(r.revenue || 0)),
      borderColor: '#e91e63',
      backgroundColor: 'rgba(233, 30, 99, 0.1)',
      fill: true,
      tension: 0.4,
    }],
  };

  const userRoleData = {
    labels: stats?.usersByRole?.map(u => u.role) || [],
    datasets: [{
      data: stats?.usersByRole?.map(u => parseInt(u.count)) || [],
      backgroundColor: ['#e91e63', '#9c27b0', '#673ab7'],
    }],
  };

  return (
    <div className="dashboard">
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Active Members</h3>
          <p className="stat-value">{stats?.activeMembers || 0}</p>
        </div>
        <div className="stat-card">
          <h3>New This Month</h3>
          <p className="stat-value">{stats?.newMembersThisMonth || 0}</p>
        </div>
        <div className="stat-card">
          <h3>Revenue (Month)</h3>
          <p className="stat-value">${stats?.revenueThisMonth?.toFixed(2) || '0.00'}</p>
        </div>
        <div className="stat-card">
          <h3>Total Orders</h3>
          <p className="stat-value">{stats?.totalOrders || 0}</p>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Revenue Trend</h3>
          <Line data={revenueChartData} options={{ responsive: true, maintainAspectRatio: false }} />
        </div>
        <div className="chart-card small">
          <h3>Users by Role</h3>
          <Doughnut data={userRoleData} options={{ responsive: true, maintainAspectRatio: false }} />
        </div>
      </div>

      <div className="dashboard-tables">
        <div className="table-card">
          <h3>Popular Workouts</h3>
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Views</th>
              </tr>
            </thead>
            <tbody>
              {stats?.popularWorkouts?.map((workout, i) => (
                <tr key={i}>
                  <td>{workout.title}</td>
                  <td>{workout.category}</td>
                  <td>{workout.views}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-card">
          <h3>Upcoming Classes</h3>
          <table>
            <thead>
              <tr>
                <th>Class</th>
                <th>Date</th>
                <th>Bookings</th>
              </tr>
            </thead>
            <tbody>
              {stats?.upcomingClasses?.map((cls, i) => (
                <tr key={i}>
                  <td>{cls.name}</td>
                  <td>{new Date(cls.scheduled_date).toLocaleDateString()}</td>
                  <td>{cls.bookings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
