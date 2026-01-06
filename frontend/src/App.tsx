import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, ShoppingBag, LogOut, Plus, Trash2, Printer, Edit, Package,
  TrendingUp, Calendar, DollarSign, User, Save, X, Search 
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';

const API_URL = 'http://localhost:3001/api';
const formatCFA = (n: number) => new Intl.NumberFormat('fr-FR').format(n) + ' FCFA';

// --- Types ---
interface Product { id: number; name: string; price: number; } // Pour le catalogue
interface CartItem { id?: number; tempId: number; name: string; price: number; quantity: number; }
interface Sale { id: number; total_amount: number; created_at: string; items: any[]; }

export default function App() {
  const [user, setUser] = useState<{token:string, name:string} | null>(null);
  const [view, setView] = useState<'pos' | 'products' | 'dashboard'>('pos');

  useEffect(() => {
    const t = localStorage.getItem('token');
    const n = localStorage.getItem('name');
    if (t && n) setUser({ token: t, name: n });
  }, []);

  if (!user) return <AuthScreen onLogin={setUser} />;

  return (
    <div className="flex h-screen bg-gray-100 font-sans text-gray-800">
      <aside className="w-64 bg-slate-900 text-white flex flex-col shadow-xl">
        <div className="p-6 border-b border-slate-800">
          <h1 className="text-xl font-bold flex items-center gap-2"><ShoppingBag className="text-orange-500"/> Nexus Boutique POS</h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <NavBtn icon={Printer} label="Caisse" active={view === 'pos'} onClick={() => setView('pos')} />
          <NavBtn icon={Package} label="Produits" active={view === 'products'} onClick={() => setView('products')} />
          <NavBtn icon={LayoutDashboard} label="Tableau de Bord" active={view === 'dashboard'} onClick={() => setView('dashboard')} />
        </nav>
        <div className="p-4 border-t border-slate-800">
          <p className="text-sm text-center mb-2 text-slate-400">Vendeur: {user.name}</p>
          <button onClick={() => { localStorage.clear(); setUser(null); }} className="w-full flex justify-center items-center gap-2 p-2 bg-red-600/20 text-red-400 rounded hover:bg-red-600 hover:text-white transition">
            <LogOut size={16} /> Déconnexion
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-hidden relative">
        {view === 'pos' && <POSInterface user={user} />}
        {view === 'products' && <ProductManager user={user} />}
        {view === 'dashboard' && <DashboardInterface user={user} />}
      </main>
    </div>
  );
}

const NavBtn = ({ icon: Icon, label, active, onClick }: any) => (
  <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${active ? 'bg-orange-600 text-white shadow-lg' : 'hover:bg-slate-800 text-slate-300'}`}>
    <Icon size={20} /> {label}
  </button>
);

// --- 1. CAISSE (POS) ---
function POSInterface({ user }: any) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [input, setInput] = useState({ name: '', price: '', quantity: '1' });
  const [products, setProducts] = useState<Product[]>([]);
  const [lastSaleId, setLastSaleId] = useState<number | null>(null);

  // Charger le catalogue pour l'autocomplétion ou sélection rapide
  useEffect(() => {
    fetch(`${API_URL}/products`, { headers: { 'Authorization': `Bearer ${user.token}` } })
      .then(res => res.json()).then(setProducts).catch(()=>console.log("Erreur chargement produits"));
  }, []);

  const addToCart = (e?: React.FormEvent) => {
    if(e) e.preventDefault();
    if (!input.name || !input.price) return;
    setCart([...cart, { tempId: Date.now(), name: input.name, price: parseFloat(input.price), quantity: parseInt(input.quantity) }]);
    setInput({ name: '', price: '', quantity: '1' });
    setLastSaleId(null); // Reset print button
  };

  const selectProduct = (p: Product) => {
    setInput({ name: p.name, price: p.price.toString(), quantity: '1' });
  };

  const saveSale = async () => {
    if (cart.length === 0) return;
    const total = cart.reduce((acc, i) => acc + (i.price * i.quantity), 0);
    
    try {
      const res = await fetch(`${API_URL}/sales`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.token}` },
        body: JSON.stringify({ items: cart, total })
      });
      const data = await res.json();
      if (data.success) {
        setLastSaleId(data.saleId);
        if(window.confirm("Vente enregistrée ! Voulez-vous imprimer le reçu ?")) {
          generateReceipt(cart, total, data.saleId, user.name);
        }
        setCart([]);
      }
    } catch (err) { alert("Erreur serveur"); }
  };

  const total = cart.reduce((acc, i) => acc + (i.price * i.quantity), 0);

  return (
    <div className="flex h-full flex-col md:flex-row">
      <div className="flex-1 p-6 overflow-y-auto">
        {/* Formulaire Saisie */}
        <div className="bg-white p-6 rounded-xl shadow-sm mb-6">
          <h2 className="text-lg font-bold mb-4">Ajouter un article</h2>
          <form onSubmit={addToCart} className="grid grid-cols-12 gap-3">
            <div className="col-span-12 mb-2">
              <label className="text-xs text-gray-500">Suggestions du catalogue :</label>
              <div className="flex gap-2 overflow-x-auto pb-2 mt-1">
                {products.map(p => (
                  <button key={p.id} type="button" onClick={()=>selectProduct(p)} className="px-3 py-1 bg-gray-100 rounded-full text-xs hover:bg-orange-100 hover:text-orange-600 whitespace-nowrap border border-gray-200">
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
            <input value={input.name} onChange={e=>setInput({...input, name: e.target.value})} className="col-span-5 p-2 border rounded" placeholder="Nom produit" autoFocus />
            <input value={input.price} onChange={e=>setInput({...input, price: e.target.value})} type="number" className="col-span-3 p-2 border rounded" placeholder="Prix" />
            <input value={input.quantity} onChange={e=>setInput({...input, quantity: e.target.value})} type="number" className="col-span-2 p-2 border rounded text-center" />
            <button type="submit" className="col-span-2 bg-orange-600 text-white rounded hover:bg-orange-700"><Plus className="mx-auto"/></button>
          </form>
        </div>

        {/* Panier */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr><th className="p-4">Produit</th><th className="p-4">Prix</th><th className="p-4">Qté</th><th className="p-4 text-right">Total</th><th className="p-4"></th></tr>
            </thead>
            <tbody className="divide-y">
              {cart.map(i => (
                <tr key={i.tempId}>
                  <td className="p-4 font-medium">{i.name}</td>
                  <td className="p-4">{formatCFA(i.price)}</td>
                  <td className="p-4">{i.quantity}</td>
                  <td className="p-4 text-right font-bold">{formatCFA(i.price * i.quantity)}</td>
                  <td className="p-4 text-right">
                    <button onClick={()=>setCart(cart.filter(x=>x.tempId!==i.tempId))} className="text-red-400 hover:text-red-600"><Trash2 size={16}/></button>
                  </td>
                </tr>
              ))}
              {cart.length===0 && <tr><td colSpan={5} className="p-8 text-center text-gray-400">Panier vide</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Résumé */}
      <div className="w-80 bg-white border-l shadow-xl flex flex-col p-6">
        <div className="flex-1 flex flex-col justify-center items-center">
          <p className="text-gray-500">Total à payer</p>
          <h2 className="text-4xl font-bold text-slate-800">{formatCFA(total).replace(' FCFA','')} <span className="text-sm text-orange-600">FCFA</span></h2>
        </div>
        <button onClick={saveSale} disabled={cart.length===0} className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 disabled:bg-gray-300 flex justify-center gap-2 mb-3">
          <Save size={20}/> Enregistrer Vente
        </button>
        {lastSaleId && (
          <div className="p-4 bg-green-50 text-green-700 rounded-xl text-center">
            <p className="text-sm mb-2">Vente #{lastSaleId} sauvegardée !</p>
            <button onClick={()=>alert("Réimpression non implémentée sans recréer le PDF (stocker le PDF ou regénérer avec données)")} className="text-xs underline font-bold">Réimprimer dernier reçu</button>
          </div>
        )}
      </div>
    </div>
  );
}

// --- 2. GESTION PRODUITS (CRUD) ---
function ProductManager({ user }: any) {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState({ id: 0, name: '', price: '' });
  const [isEditing, setIsEditing] = useState(false);

  const fetchProducts = () => {
    fetch(`${API_URL}/products`, { headers: { 'Authorization': `Bearer ${user.token}` } })
      .then(res => res.json()).then(setProducts);
  };

  useEffect(fetchProducts, []);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    const method = isEditing ? 'PUT' : 'POST';
    const url = isEditing ? `${API_URL}/products/${form.id}` : `${API_URL}/products`;
    
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.token}` },
      body: JSON.stringify({ name: form.name, price: parseFloat(form.price) })
    });
    setForm({ id: 0, name: '', price: '' });
    setIsEditing(false);
    fetchProducts();
  };

  const deleteProd = async (id: number) => {
    if(!confirm("Supprimer ce produit ?")) return;
    await fetch(`${API_URL}/products/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${user.token}` } });
    fetchProducts();
  };

  return (
    <div className="p-8 h-full overflow-y-auto">
      <div className="flex gap-6 items-start">
        <div className="w-1/3 bg-white p-6 rounded-xl shadow-sm">
          <h3 className="font-bold mb-4">{isEditing ? 'Modifier Produit' : 'Nouveau Produit'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input value={form.name} onChange={e=>setForm({...form, name: e.target.value})} className="w-full p-2 border rounded" placeholder="Nom" required />
            <input value={form.price} onChange={e=>setForm({...form, price: e.target.value})} type="number" className="w-full p-2 border rounded" placeholder="Prix" required />
            <div className="flex gap-2">
              <button className="flex-1 bg-orange-600 text-white py-2 rounded">{isEditing ? 'Mettre à jour' : 'Ajouter'}</button>
              {isEditing && <button type="button" onClick={()=>{setIsEditing(false); setForm({id:0,name:'',price:''})}} className="bg-gray-200 px-4 rounded">Annuler</button>}
            </div>
          </form>
        </div>
        <div className="flex-1 bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b">
              <tr><th className="p-4">Nom</th><th className="p-4">Prix</th><th className="p-4 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y">
              {products.map(p => (
                <tr key={p.id}>
                  <td className="p-4">{p.name}</td>
                  <td className="p-4">{formatCFA(p.price)}</td>
                  <td className="p-4 text-right space-x-2">
                    <button onClick={()=>{setForm({id:p.id, name:p.name, price:p.price.toString()}); setIsEditing(true)}} className="text-blue-500"><Edit size={16}/></button>
                    <button onClick={()=>deleteProd(p.id)} className="text-red-500"><Trash2 size={16}/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// --- 3. DASHBOARD (STATS + HISTORIQUE EDITABLE) ---
function DashboardInterface({ user }: any) {
  const [stats, setStats] = useState<any>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);

  const loadData = () => {
    fetch(`${API_URL}/stats`, { headers: { 'Authorization': `Bearer ${user.token}` } }).then(r=>r.json()).then(setStats);
    fetch(`${API_URL}/sales`, { headers: { 'Authorization': `Bearer ${user.token}` } }).then(r=>r.json()).then(setSales);
  };

  useEffect(loadData, []);

  const handleDeleteSale = async (id: number) => {
    if(!confirm("Supprimer cette vente et son historique ?")) return;
    await fetch(`${API_URL}/sales/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${user.token}` } });
    loadData();
  };

  if (!stats) return <div className="p-10">Chargement...</div>;

  return (
    <div className="p-6 h-full overflow-y-auto bg-gray-50">
      {/* KPI */}
      <div className="grid grid-cols-3 gap-6 mb-6">
        <KPICard title="Aujourd'hui" amount={stats.today} color="green" icon={DollarSign} />
        <KPICard title="Ce Mois" amount={stats.month} color="blue" icon={Calendar} />
        <KPICard title="Année" amount={stats.year} color="purple" icon={TrendingUp} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graphique avec Hauteur Fixe */}
        <div className="bg-white p-6 rounded-xl shadow-sm h-80 flex flex-col">
          <h3 className="font-bold mb-4">Évolution Ventes (7 jours)</h3>
          <div className="flex-1 w-full min-h-0"> 
             {/* IMPORTANT: ResponsiveContainer doit avoir un parent avec height définie */}
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.chart}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="amount" fill="#ea580c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Historique Editable */}
        <div className="bg-white p-6 rounded-xl shadow-sm h-80 overflow-y-auto">
          <h3 className="font-bold mb-4">Historique Récent</h3>
          <div className="space-y-4">
            {sales.map(sale => (
              <div key={sale.id} className="border-b pb-3 flex justify-between items-start">
                <div>
                  <div className="font-bold text-sm">Vente #{sale.id} <span className="text-gray-400 font-normal">- {new Date(sale.created_at).toLocaleDateString()}</span></div>
                  <div className="text-xs text-gray-500 mt-1">
                    {sale.items.map((i:any) => `${i.quantity}x ${i.product_name}`).join(', ')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-green-600">{formatCFA(sale.total_amount)}</div>
                  <div className="flex gap-2 justify-end mt-1">
                    <button onClick={()=>setEditingSale(sale)} className="p-1 bg-gray-100 rounded text-blue-600"><Edit size={14}/></button>
                    <button onClick={()=>handleDeleteSale(sale.id)} className="p-1 bg-gray-100 rounded text-red-600"><Trash2 size={14}/></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {editingSale && (
        <EditSaleModal 
          sale={editingSale} 
          onClose={()=>setEditingSale(null)} 
          onSave={()=>{setEditingSale(null); loadData();}} 
          user={user}
        />
      )}
    </div>
  );
}

// --- MODAL EDITION VENTE ---
function EditSaleModal({ sale, onClose, onSave, user }: any) {
  const [items, setItems] = useState<any[]>(sale.items.map((i:any) => ({...i, price: i.unit_price}))); // Mapping pour compatibilité
  
  const total = items.reduce((acc, i) => acc + (i.price * i.quantity), 0);

  const handleUpdate = async () => {
    await fetch(`${API_URL}/sales/${sale.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.token}` },
      body: JSON.stringify({ items, total })
    });
    onSave();
  };

  const updateQty = (idx: number, v: number) => {
    const newItems = [...items];
    newItems[idx].quantity = parseInt(v.toString());
    setItems(newItems);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-xl w-full max-w-lg">
        <h3 className="font-bold text-lg mb-4">Modifier Vente #{sale.id}</h3>
        <div className="max-h-60 overflow-y-auto mb-4 space-y-2">
          {items.map((item, idx) => (
            <div key={idx} className="flex gap-2 items-center">
              <span className="flex-1 text-sm font-medium">{item.product_name}</span>
              <input type="number" value={item.price} onChange={e=>{const n=[...items]; n[idx].price=parseFloat(e.target.value); setItems(n)}} className="w-20 p-1 border rounded text-xs" />
              <input type="number" value={item.quantity} onChange={e=>updateQty(idx, parseInt(e.target.value))} className="w-16 p-1 border rounded text-xs" />
              <button onClick={()=>setItems(items.filter((_,i)=>i!==idx))} className="text-red-500"><Trash2 size={14}/></button>
            </div>
          ))}
        </div>
        <div className="flex justify-between items-center border-t pt-4">
           <span className="font-bold text-xl">{formatCFA(total)}</span>
           <div className="gap-2 flex">
             <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded">Annuler</button>
             <button onClick={handleUpdate} className="px-4 py-2 bg-blue-600 text-white rounded">Sauvegarder</button>
           </div>
        </div>
      </div>
    </div>
  );
}

// --- Composants UI ---
const KPICard = ({ title, amount, color, icon: Icon }: any) => (
  <div className={`bg-white p-6 rounded-xl shadow-sm border-l-4 border-${color}-500`}>
    <div className="flex justify-between items-center mb-2">
      <span className="text-gray-500 text-sm font-medium uppercase">{title}</span>
      <Icon className={`text-${color}-500`} size={20} />
    </div>
    <div className="text-2xl font-bold">{formatCFA(amount)}</div>
  </div>
);

function AuthScreen({ onLogin }: any) {
  const [isLogin, setIsLogin] = useState(true);
  const [f, setF] = useState({email:'', pass:'', name:''});
  
  const sub = async (e:any) => {
    e.preventDefault();
    const url = `${API_URL}/${isLogin?'login':'register'}`;
    const res = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email:f.email, password:f.pass, name:f.name})});
    const d = await res.json();
    if(d.token) onLogin({token:d.token, name:d.name});
    else if(d.success) setIsLogin(true);
    else alert(d.error);
  };

  return (
    <div className="h-screen flex items-center justify-center bg-gray-200">
       <form onSubmit={sub} className="bg-white p-8 rounded shadow-xl w-96 space-y-4">
         <h1 className="text-2xl font-bold text-center">{isLogin?'Connexion':'Inscription'}</h1>
         {!isLogin && <input placeholder="Nom" className="w-full p-2 border" onChange={e=>setF({...f, name:e.target.value})} />}
         <input placeholder="Email" className="w-full p-2 border" onChange={e=>setF({...f, email:e.target.value})} />
         <input type="password" placeholder="Pass" className="w-full p-2 border" onChange={e=>setF({...f, pass:e.target.value})} />
         <button className="w-full bg-blue-600 text-white p-2 rounded">{isLogin?'Go':'Créer'}</button>
         <div onClick={()=>setIsLogin(!isLogin)} className="text-center text-blue-500 cursor-pointer text-sm">Changer mode</div>
       </form>
    </div>
  );
}

const generateReceipt = (items: CartItem[], total: number, id: number, seller: string) => {
  const doc = new jsPDF({ format: [80, 200] });
  doc.setFontSize(10); doc.text('BOUTIQUE V2', 40, 10, {align:'center'});
  doc.setFontSize(8); doc.text(`Reçu #${id} - ${new Date().toLocaleDateString()}`, 40, 15, {align:'center'});
  let y = 25;
  items.forEach(i => {
    doc.text(`${i.quantity}x ${i.name}`, 5, y);
    doc.text(`${i.price*i.quantity}`, 75, y, {align:'right'});
    y+=5;
  });
  doc.line(5, y, 75, y);
  doc.setFontSize(12); doc.text(`TOTAL: ${total} CFA`, 40, y+10, {align:'center'});
  window.open(doc.output('bloburl'), '_blank');
};