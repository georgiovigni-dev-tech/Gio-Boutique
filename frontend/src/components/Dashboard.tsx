import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar 
} from 'recharts';
import { 
  LayoutDashboard, ShoppingBag, Plus, Trash2, Edit2, Search, 
  Menu, X, TrendingUp, Users, DollarSign, Package, Loader2, RefreshCw
} from 'lucide-react';

// --- Types & Interfaces ---
interface Shop {
  id: number;
  name: string;
  category: string;
  revenue: number;
  status: 'Actif' | 'Inactif';
  orders: number;
}

interface AnalyticsData {
  name: string;
  sales: number;
  visitors: number;
}

// --- Données Statiques pour les graphiques (Mock) ---
// Note: Dans une app réelle, ces données viendraient aussi d'une table "transactions"
const ANALYTICS_DATA: AnalyticsData[] = [
  { name: 'Lun', sales: 4000, visitors: 2400 },
  { name: 'Mar', sales: 3000, visitors: 1398 },
  { name: 'Mer', sales: 2000, visitors: 9800 },
  { name: 'Jeu', sales: 2780, visitors: 3908 },
  { name: 'Ven', sales: 1890, visitors: 4800 },
  { name: 'Sam', sales: 2390, visitors: 3800 },
  { name: 'Dim', sales: 3490, visitors: 4300 },
];

const API_URL = 'http://localhost:3001/api/shops';

// --- Composants UI ---
const Card = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 ${className}`}>
    {children}
  </div>
);

const Badge = ({ status }: { status: string }) => {
  const styles = status === 'Actif' 
    ? "bg-green-100 text-green-700" 
    : "bg-red-100 text-red-700";
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${styles}`}>
      {status}
    </span>
  );
};

export default function Dashboard() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [view, setView] = useState<'dashboard' | 'shops'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // États CRUD
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentShop, setCurrentShop] = useState<Partial<Shop>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- API Calls ---

  const fetchShops = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error('Erreur réseau');
      const data = await response.json();
      setShops(data);
      setError(null);
    } catch (err) {
      setError("Impossible de charger les données. Vérifiez que le serveur backend tourne.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, []);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette boutique ?")) return;
    
    try {
      await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      // Mise à jour optimiste de l'UI ou rechargement
      setShops(prev => prev.filter(shop => shop.id !== id));
    } catch (err) {
      alert("Erreur lors de la suppression");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (isEditing && currentShop.id) {
        // UPDATE
        await fetch(`${API_URL}/${currentShop.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(currentShop)
        });
      } else {
        // CREATE
        await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(currentShop)
        });
      }
      // Recharger les données fraîches de la DB
      await fetchShops(); 
      closeModal();
    } catch (err) {
      alert("Erreur lors de l'enregistrement");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Calculs Stats ---
  const totalRevenue = shops.reduce((acc, shop) => acc + (shop.revenue || 0), 0);
  const totalOrders = shops.reduce((acc, shop) => acc + (shop.orders || 0), 0);
  const activeShops = shops.filter(s => s.status === 'Actif').length;

  // --- Modals ---
  const openAddModal = () => {
    setCurrentShop({ status: 'Actif', category: 'Général' });
    setIsEditing(false);
    setIsModalOpen(true);
  };

  const openEditModal = (shop: Shop) => {
    setCurrentShop(shop);
    setIsEditing(true);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setCurrentShop({});
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-800 font-sans overflow-hidden">
      
      {/* Sidebar Mobile Overlay */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/20 z-20 lg:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Sidebar Navigation */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="h-full flex flex-col">
          <div className="p-6 flex items-center justify-between">
            <h1 className="text-2xl font-bold text-indigo-600 flex items-center gap-2">
              <ShoppingBag className="w-8 h-8" />
              Nexus
            </h1>
            <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden">
              <X className="w-6 h-6" />
            </button>
          </div>

          <nav className="flex-1 px-4 space-y-2">
            <button 
              onClick={() => { setView('dashboard'); setIsSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${view === 'dashboard' ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-gray-100 text-gray-600'}`}
            >
              <LayoutDashboard className="w-5 h-5" />
              Vue d'ensemble
            </button>
            <button 
              onClick={() => { setView('shops'); setIsSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${view === 'shops' ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-gray-100 text-gray-600'}`}
            >
              <Package className="w-5 h-5" />
              Gestion Boutiques
            </button>
          </nav>

          <div className="p-4 border-t border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                AD
              </div>
              <div>
                <p className="text-sm font-medium">Georgio Vignizogbin</p>
                <div className="flex items-center text-xs text-green-500 gap-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    DB Connectée
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-8">
          <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-gray-600">
            <Menu className="w-6 h-6" />
          </button>
          
          <div className="hidden md:flex items-center bg-gray-100 px-3 py-2 rounded-lg w-96">
            <Search className="w-5 h-5 text-gray-400" />
            <input 
              type="text" 
              placeholder="Rechercher..." 
              className="bg-transparent border-none outline-none ml-2 w-full text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <button onClick={fetchShops} title="Rafraîchir les données" className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors">
            <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
          </button>
        </header>

        {/* Loading / Error States */}
        {error ? (
           <div className="flex-1 flex flex-col items-center justify-center text-red-500 gap-4">
             <p className="text-lg font-medium">{error}</p>
             <button onClick={fetchShops} className="px-4 py-2 bg-indigo-600 text-white rounded-lg">Réessayer</button>
           </div>
        ) : isLoading && shops.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-indigo-600">
            <Loader2 className="w-10 h-10 animate-spin" />
          </div>
        ) : (
          <div className="flex-1 overflow-auto p-4 lg:p-8">
            {view === 'dashboard' ? (
              <div className="space-y-6 animate-in fade-in duration-500">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <Card>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Revenu Total</p>
                        <h3 className="text-2xl font-bold">{totalRevenue.toLocaleString()} €</h3>
                      </div>
                      <div className="p-2 bg-green-50 rounded-lg text-green-600">
                        <DollarSign className="w-5 h-5" />
                      </div>
                    </div>
                  </Card>

                  <Card>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Commandes</p>
                        <h3 className="text-2xl font-bold">{totalOrders}</h3>
                      </div>
                      <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                    </div>
                  </Card>

                  <Card>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Boutiques Actives</p>
                        <h3 className="text-2xl font-bold">{activeShops} / {shops.length}</h3>
                      </div>
                      <div className="p-2 bg-purple-50 rounded-lg text-purple-600">
                        <Package className="w-5 h-5" />
                      </div>
                    </div>
                  </Card>

                  <Card>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Utilisateurs</p>
                        <h3 className="text-2xl font-bold">1,204</h3>
                      </div>
                      <div className="p-2 bg-orange-50 rounded-lg text-orange-600">
                        <Users className="w-5 h-5" />
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="h-96">
                    <h3 className="font-semibold mb-6">Évolution des Ventes (Global)</h3>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={ANALYTICS_DATA}>
                        <defs>
                          <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280'}} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280'}} />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Area type="monotone" dataKey="sales" stroke="#4f46e5" fillOpacity={1} fill="url(#colorSales)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </Card>
                  <Card className="h-96">
                    <h3 className="font-semibold mb-6">Visiteurs vs Commandes</h3>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ANALYTICS_DATA}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280'}} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280'}} />
                        <Tooltip cursor={{fill: '#f3f4f6'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Bar dataKey="visitors" fill="#e5e7eb" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="sales" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Card>
                </div>
              </div>
            ) : (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <h2 className="text-2xl font-bold">Gestion des Boutiques</h2>
                  <button 
                    onClick={openAddModal}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-lg shadow-indigo-200"
                  >
                    <Plus className="w-4 h-4" /> Nouvelle Boutique
                  </button>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                          <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Nom</th>
                          <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Catégorie</th>
                          <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Revenu</th>
                          <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                          <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {shops
                          .filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()))
                          .map((shop) => (
                          <tr key={shop.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 font-medium text-gray-900">{shop.name}</td>
                            <td className="px-6 py-4 text-gray-600">{shop.category}</td>
                            <td className="px-6 py-4 text-gray-600">{shop.revenue ? shop.revenue.toLocaleString() : 0} €</td>
                            <td className="px-6 py-4">
                              <Badge status={shop.status} />
                            </td>
                            <td className="px-6 py-4 text-right space-x-2">
                              <button 
                                onClick={() => openEditModal(shop)}
                                className="text-gray-400 hover:text-indigo-600 transition-colors p-1"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDelete(shop.id)}
                                className="text-gray-400 hover:text-red-600 transition-colors p-1"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {shops.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                              Aucune boutique trouvée.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modal CRUD */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">{isEditing ? 'Modifier' : 'Créer'} une boutique</h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom de la boutique</label>
                <input 
                  type="text" 
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                  value={currentShop.name || ''}
                  onChange={e => setCurrentShop({...currentShop, name: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
                <select 
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={currentShop.category || 'Général'}
                  onChange={e => setCurrentShop({...currentShop, category: e.target.value})}
                >
                  <option value="Électronique">Électronique</option>
                  <option value="Vêtements">Vêtements</option>
                  <option value="Maison">Maison</option>
                  <option value="Alimentation">Alimentation</option>
                  <option value="Général">Général</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <div className="flex gap-4 mt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="radio" 
                      name="status" 
                      checked={currentShop.status === 'Actif'}
                      onChange={() => setCurrentShop({...currentShop, status: 'Actif'})}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm">Actif</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="radio" 
                      name="status" 
                      checked={currentShop.status === 'Inactif'}
                      onChange={() => setCurrentShop({...currentShop, status: 'Inactif'})}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm">Inactif</span>
                  </label>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium"
                >
                  Annuler
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium shadow-lg shadow-indigo-200 disabled:bg-indigo-400 flex justify-center items-center"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}