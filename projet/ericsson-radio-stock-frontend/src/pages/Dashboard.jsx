import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { getCarteInstancesForStats } from '../services/statsService';

const COLORS = {
  EN_STOCK: '#34d399',
  INSTALLEE: '#4c8dff',
  DEFECTUEUSE: '#f2545b',
  EN_REPARATION: '#ffb020',
  RETIREE: '#6b7684',
};

function Dashboard() {
  const { role } = useAuth();
  const [carteInstances, setCarteInstances] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const data = await getCarteInstancesForStats();
    setCarteInstances(data);
    setLoading(false);
  };

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Chargement...</p>;

  const statutCounts = carteInstances.reduce((acc, ci) => {
    acc[ci.statut] = (acc[ci.statut] || 0) + 1;
    return acc;
  }, {});
  const statutData = Object.entries(statutCounts).map(([statut, count]) => ({
    name: statut,
    value: count,
  }));

  const depotCounts = carteInstances.reduce((acc, ci) => {
    const nomDepot = ci.depotActuel?.nom || 'Non affecté';
    acc[nomDepot] = (acc[nomDepot] || 0) + 1;
    return acc;
  }, {});
  const depotData = Object.entries(depotCounts).map(([depot, count]) => ({
    depot,
    quantite: count,
  }));

  return (
    <div>
      <div className="page-header">
        {/*<p className="login-eyebrow">Vue d'ensemble</p>*/}
        <h1>Dashboard</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>
          Connecté en tant que <strong style={{ color: 'var(--text)' }}>{role}</strong>
        </p>
      </div>

      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: 1, minWidth: 350 }}>
          <h3>Répartition par statut</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={statutData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95} label>
                {statutData.map((entry, index) => (
                  <Cell key={index} fill={COLORS[entry.name] || '#8d98aa'} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--surface-raised)', border: '1px solid var(--border)', borderRadius: 6 }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card" style={{ flex: 1, minWidth: 350 }}>
          <h3>Quantité par dépôt</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={depotData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="depot" stroke="var(--text-muted)" fontSize={12} />
              <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={12} />
              <Tooltip contentStyle={{ background: 'var(--surface-raised)', border: '1px solid var(--border)', borderRadius: 6 }} />
              <Bar dataKey="quantite" fill="#ffb020" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;