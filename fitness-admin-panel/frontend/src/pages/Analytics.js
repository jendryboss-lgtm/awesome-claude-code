import React, { useState, useEffect } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import api from '../services/api';
import '../styles/Pages.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const Analytics = () => {
  const [revenue, setRevenue] = useState([]);
  const [retention, setRetention] = useState([]);
  const [classAttendance, setClassAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const [revenueRes, retentionRes, attendanceRes] = await Promise.all([
        api.get('/analytics/revenue?period=month'),
        api.get('/analytics/retention'),
        api.get('/analytics/class-attendance')
      ]);
      setRevenue(revenueRes.data);
      setRetention(retentionRes.data);
      setClassAttendance(attendanceRes.data);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const revenueChartData = {
    labels: revenue.map(r => r.period),
    datasets: [{
      label: 'Revenue ($)',
      data: revenue.map(r => parseFloat(r.revenue || 0)),
      borderColor: '#e91e63',
      backgroundColor: 'rgba(233, 30, 99, 0.1)',
      fill: true,
      tension: 0.4,
    }],
  };

  const retentionChartData = {
    labels: retention.map(r => new Date(r.cohort_month).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })),
    datasets: [
      {
        label: 'Total Members',
        data: retention.map(r => parseInt(r.total_members)),
        backgroundColor: '#9c27b0',
      },
      {
        label: 'Retained',
        data: retention.map(r => parseInt(r.retained_members)),
        backgroundColor: '#e91e63',
      }
    ],
  };

  const attendanceChartData = {
    labels: classAttendance.map(c => c.name),
    datasets: [
      {
        label: 'Total Bookings',
        data: classAttendance.map(c => parseInt(c.total_bookings || 0)),
        backgroundColor: '#e91e63',
      },
      {
        label: 'Attended',
        data: classAttendance.map(c => parseInt(c.attended || 0)),
        backgroundColor: '#4caf50',
      },
      {
        label: 'No Shows',
        data: classAttendance.map(c => parseInt(c.no_shows || 0)),
        backgroundColor: '#f44336',
      }
    ],
  };

  if (loading) return <div className="loading">Loading analytics...</div>;

  return (
    <div className="page-container">
      <h3>Analytics & Reports</h3>

      <div className="analytics-grid">
        <div className="chart-card full-width">
          <h4>Revenue Trend</h4>
          <div className="chart-container">
            <Line
              data={revenueChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'top' }
                }
              }}
            />
          </div>
        </div>

        <div className="chart-card">
          <h4>Member Retention by Cohort</h4>
          <div className="chart-container">
            <Bar
              data={retentionChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'top' }
                }
              }}
            />
          </div>
        </div>

        <div className="chart-card">
          <h4>Class Attendance</h4>
          <div className="chart-container">
            <Bar
              data={attendanceChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'top' }
                },
                scales: {
                  x: { stacked: false },
                  y: { stacked: false }
                }
              }}
            />
          </div>
        </div>
      </div>

      <div className="stats-summary">
        <div className="summary-card">
          <h4>Revenue Summary</h4>
          <table className="summary-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Orders</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {revenue.slice(0, 6).map((r, i) => (
                <tr key={i}>
                  <td>{r.period}</td>
                  <td>{r.orders}</td>
                  <td>${parseFloat(r.revenue || 0).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="summary-card">
          <h4>Class Performance</h4>
          <table className="summary-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Type</th>
                <th>Attendance Rate</th>
              </tr>
            </thead>
            <tbody>
              {classAttendance.map((c, i) => (
                <tr key={i}>
                  <td>{c.name}</td>
                  <td>{c.class_type}</td>
                  <td>
                    {c.total_bookings > 0
                      ? `${((c.attended / c.total_bookings) * 100).toFixed(0)}%`
                      : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
