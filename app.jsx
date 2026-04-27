import React, { useState, useEffect } from 'react';
import { Home, DollarSign, MapPin, ExternalLink, Calendar, Info, CheckCircle2, Clock, XCircle, Search, Star, Plus, Trash2, X } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, addDoc, deleteDoc, doc } from 'firebase/firestore';

// --- CONFIGURATION FIREBASE ---
// Pour l'environnement de test actuel. 
// Lors du passage sur GitHub, vous remplacerez ceci par vos clés Firebase.
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBo8TMGQXxTaX7fkOqrCzkbNGvaprCvuN4",
  authDomain: "canada-39a27.firebaseapp.com",
  projectId: "canada-39a27",
  storageBucket: "canada-39a27.firebasestorage.app",
  messagingSenderId: "968276475544",
  appId: "1:968276475544:web:60a6c6e7020385b747daed",
  measurementId: "G-RWWJ0F7NJH"
};

export default function App() {
  const [user, setUser] = useState(null);
  const [apartments, setApartments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Form State
  const [formData, setFormData] = useState({
    adresse: "", url: "", quartier: "", loyer: "", type: "3 1/2", 
    meuble: "Oui", charges: "Non", distance: "", contact: "", 
    statut: "À contacter", note: 3, commentaires: ""
  });

  // 1. Initialisation de l'authentification (Obligatoire pour la BDD)
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Erreur d'authentification:", error);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // 2. Récupération des données en temps réel
  useEffect(() => {
    if (!user) return; // Sécurité: Attendre d'être authentifié

    // Chemin vers la base de données publique partagée
    const collectionRef = collection(db, 'artifacts', appId, 'public', 'data', 'apartments');
    
    const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
      const aptsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Tri par date d'ajout (les plus récents en premier)
      aptsData.sort((a, b) => b.createdAt - a.createdAt);
      setApartments(aptsData);
      setIsLoading(false);
    }, (error) => {
      console.error("Erreur lors de la récupération des données:", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // 3. Ajouter un appartement
  const handleAddApartment = async (e) => {
    e.preventDefault();
    if (!user) return;

    try {
      const collectionRef = collection(db, 'artifacts', appId, 'public', 'data', 'apartments');
      await addDoc(collectionRef, {
        ...formData,
        loyer: Number(formData.loyer), // S'assurer que le loyer est un nombre
        note: Number(formData.note),
        createdAt: Date.now(),
        addedBy: user.uid
      });
      setIsModalOpen(false);
      // Reset form
      setFormData({
        adresse: "", url: "", quartier: "", loyer: "", type: "3 1/2", 
        meuble: "Oui", charges: "Non", distance: "", contact: "", 
        statut: "À contacter", note: 3, commentaires: ""
      });
    } catch (error) {
      console.error("Erreur lors de l'ajout:", error);
    }
  };

  // 4. Supprimer un appartement
  const handleDelete = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'apartments', id));
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
    }
  };

  // Helpers pour l'UI
  const getStatusBadge = (status) => {
    switch (status) {
      case 'À contacter': return <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold flex items-center gap-1 w-max"><Clock size={12}/> À contacter</span>;
      case 'Contacté': return <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold flex items-center gap-1 w-max"><Info size={12}/> Contacté</span>;
      case 'Visite planifiée': return <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-semibold flex items-center gap-1 w-max"><Calendar size={12}/> Visite planifiée</span>;
      case 'Accepté': return <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold flex items-center gap-1 w-max"><CheckCircle2 size={12}/> Accepté</span>;
      case 'Refusé': return <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-semibold flex items-center gap-1 w-max"><XCircle size={12}/> Refusé</span>;
      default: return <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold w-max">{status}</span>;
    }
  };

  const getChargesBadge = (charges) => {
    if (charges.toLowerCase().includes('oui') || charges.toLowerCase().includes('inclus')) {
      return <span className="text-green-600 font-medium text-sm">✅ Inclus</span>;
    }
    return <span className="text-orange-500 font-medium text-sm">⚠️ {charges}</span>;
  };

  const renderStars = (rating) => {
    return (
      <div className="flex">
        {[...Array(5)].map((_, i) => (
          <Star key={i} size={14} className={i < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"} />
        ))}
      </div>
    );
  };

  const filteredApps = apartments.filter(app => 
    app.quartier.toLowerCase().includes(searchTerm.toLowerCase()) || 
    app.adresse.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const avgRent = apartments.length > 0 
    ? Math.round(apartments.reduce((acc, curr) => acc + (Number(curr.loyer) || 0), 0) / apartments.length)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans text-gray-800">
      
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
          🍁 Chasse à l'Appart' - Canada
        </h1>
        <p className="text-gray-500 font-medium flex items-center gap-2">
          Session Automne/Hiver : 28 Août - 28 Décembre 
          {user ? <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">En ligne (Sync)</span> : <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full">Connexion...</span>}
        </p>
      </div>

      {/* Dashboard Stats */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Home size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Apparts trouvés</p>
            <p className="text-2xl font-bold">{apartments.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-3 bg-green-50 text-green-600 rounded-xl">
            <DollarSign size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Loyer Moyen</p>
            <p className="text-2xl font-bold">{avgRent} $</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <Calendar size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Durée du séjour</p>
            <p className="text-xl font-bold">4 Mois</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        
        {/* Toolbar */}
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-gray-50/50">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Rechercher un quartier ou adresse..." 
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-full sm:w-auto bg-gray-900 hover:bg-gray-800 text-white px-5 py-2 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <Plus size={16} /> Nouvel Appartement
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b border-gray-200">
                <th className="p-4 font-semibold whitespace-nowrap">Adresse & Quartier</th>
                <th className="p-4 font-semibold">Détails</th>
                <th className="p-4 font-semibold whitespace-nowrap">Loyer ($)</th>
                <th className="p-4 font-semibold">Charges</th>
                <th className="p-4 font-semibold">Statut</th>
                <th className="p-4 font-semibold">Note</th>
                <th className="p-4 font-semibold">Notes / Contact</th>
                <th className="p-4 font-semibold"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-gray-400">Chargement de la base de données...</td>
                </tr>
              ) : filteredApps.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-12 text-center flex flex-col items-center justify-center text-gray-500">
                    <Home size={48} className="text-gray-300 mb-4" />
                    <p className="text-lg font-medium">Aucun appartement trouvé</p>
                    <p className="text-sm mt-1">Cliquez sur "Nouvel Appartement" pour ajouter votre première trouvaille.</p>
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50/80 transition-colors group">
                    <td className="p-4">
                      <div className="font-medium text-gray-900 mb-1 flex items-center gap-2">
                        {app.adresse || "Adresse non précisée"}
                        {app.url && (
                          <a href={app.url} target="_blank" rel="noreferrer" className="text-blue-500 hover:text-blue-700 transition-colors">
                            <ExternalLink size={14} />
                          </a>
                        )}
                      </div>
                      <div className="text-gray-500 text-xs flex items-center gap-1">
                        <MapPin size={12} /> {app.quartier} • {app.distance} du métro
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-gray-700">{app.type}</span>
                        {app.meuble === "Oui" ? (
                          <span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded w-max">Meublé</span>
                        ) : (
                          <span className="text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded w-max">Non meublé</span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-gray-900 text-base">{app.loyer} $</div>
                      <div className="text-xs text-gray-400">/ mois</div>
                    </td>
                    <td className="p-4">
                      {getChargesBadge(app.charges)}
                    </td>
                    <td className="p-4">
                      {getStatusBadge(app.statut)}
                    </td>
                    <td className="p-4">
                      {renderStars(app.note)}
                    </td>
                    <td className="p-4 max-w-xs">
                      <div className="text-sm text-gray-600 line-clamp-2" title={app.commentaires}>
                        {app.commentaires || "-"}
                      </div>
                      <div className="text-xs text-gray-400 mt-1 font-medium">
                        Contact: {app.contact || "-"}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <button 
                        onClick={() => handleDelete(app.id)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                        title="Supprimer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Formulaire Modal (Pop-up) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center p-5 border-b border-gray-100 bg-gray-50/50">
              <h2 className="text-xl font-bold text-gray-900">Ajouter un logement</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 bg-gray-100 hover:bg-gray-200 p-1.5 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form id="add-form" onSubmit={handleAddApartment} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Adresse complète</label>
                    <input required type="text" className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all" 
                      value={formData.adresse} onChange={e => setFormData({...formData, adresse: e.target.value})} placeholder="ex: 123 Rue Sainte-Catherine" />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Quartier</label>
                    <input required type="text" className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none" 
                      value={formData.quartier} onChange={e => setFormData({...formData, quartier: e.target.value})} placeholder="ex: Le Plateau" />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Loyer ($ CA)</label>
                    <input required type="number" className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none" 
                      value={formData.loyer} onChange={e => setFormData({...formData, loyer: e.target.value})} placeholder="ex: 1200" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Lien de l'annonce</label>
                    <input type="url" className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none" 
                      value={formData.url} onChange={e => setFormData({...formData, url: e.target.value})} placeholder="https://..." />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Type de bien</label>
                    <select className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none bg-white"
                      value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                      <option>Chambre (Coloc)</option>
                      <option>1 1/2 (Studio)</option>
                      <option>2 1/2</option>
                      <option>3 1/2 (1 chambre)</option>
                      <option>4 1/2 (2 chambres)</option>
                      <option>5 1/2 (3 chambres)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Meublé ?</label>
                    <select className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none bg-white"
                      value={formData.meuble} onChange={e => setFormData({...formData, meuble: e.target.value})}>
                      <option>Oui</option>
                      <option>Semi-meublé (Électros seuls)</option>
                      <option>Non</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Charges Incluses ? (Chauffage)</label>
                    <input type="text" className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none" 
                      value={formData.charges} onChange={e => setFormData({...formData, charges: e.target.value})} placeholder="ex: Oui, Tout inclus" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Distance Métro / Bus</label>
                    <input type="text" className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none" 
                      value={formData.distance} onChange={e => setFormData({...formData, distance: e.target.value})} placeholder="ex: 5 min à pied" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
                    <select className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none bg-white"
                      value={formData.statut} onChange={e => setFormData({...formData, statut: e.target.value})}>
                      <option>À contacter</option>
                      <option>Contacté</option>
                      <option>Visite planifiée</option>
                      <option>En attente de réponse</option>
                      <option>Accepté</option>
                      <option>Refusé</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom du Contact</label>
                    <input type="text" className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none" 
                      value={formData.contact} onChange={e => setFormData({...formData, contact: e.target.value})} placeholder="ex: Marie (Proprio)" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Note (sur 5)</label>
                    <input type="number" min="1" max="5" className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none" 
                      value={formData.note} onChange={e => setFormData({...formData, note: e.target.value})} />
                  </div>

                  <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Commentaires / Notes supplémentaires</label>
                    <textarea rows="3" className="w-full p-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none" 
                      value={formData.commentaires} onChange={e => setFormData({...formData, commentaires: e.target.value})} placeholder="Qu'est-ce qui est bien ou pas bien ?"></textarea>
                  </div>
                </div>
              </form>
            </div>
            
            <div className="p-5 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded-xl transition-colors">
                Annuler
              </button>
              <button type="submit" form="add-form" className="px-5 py-2.5 text-sm font-medium text-white bg-gray-900 hover:bg-gray-800 rounded-xl transition-colors flex items-center gap-2">
                <CheckCircle2 size={16} /> Enregistrer l'appartement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}