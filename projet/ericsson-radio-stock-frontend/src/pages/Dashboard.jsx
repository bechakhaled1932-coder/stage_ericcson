import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { getCarteInstancesForStats } from '../services/statsService';

const COLORS = {
  EN_STOCK: '#22c55e',
  INSTALLEE: '#3b82f6',
  DEFECTUEUSE: '#ef4444',
  EN_REPARATION: '#f59e0b',
  RETIREE: '#6b7280',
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

  if (loading) return <p>Chargement...</p>;

  // Répartition par statut (pour le camembert)
  const statutCounts = carteInstances.reduce((acc, ci) => {
    acc[ci.statut] = (acc[ci.statut] || 0) + 1;
    return acc;
  }, {});
  const statutData = Object.entries(statutCounts).map(([statut, count]) => ({
    name: statut,
    value: count,
  }));

  // Répartition par dépôt (pour le bar chart)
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
      <h1>Dashboard</h1>
      <p>Connecté en tant que : <strong>{role}</strong></p>

      <div style={{ display: 'flex', gap: 20, marginTop: 30, flexWrap: 'wrap' }}>
        {/* Camembert par statut */}
        <div style={{ backgroundColor: 'white', padding: 20, borderRadius: 8, flex: 1, minWidth: 350 }}>
          <h3>Répartition par statut</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statutData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {statutData.map((entry, index) => (
                  <Cell key={index} fill={COLORS[entry.name] || '#94a3b8'} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Bar chart par dépôt */}
        <div style={{ backgroundColor: 'white', padding: 20, borderRadius: 8, flex: 1, minWidth: 350 }}>
          <h3>Quantité par dépôt</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={depotData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="depot" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="quantite" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;