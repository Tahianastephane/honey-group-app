import { useState } from 'react';
import { Sparkles, Loader2, Check, FileText } from 'lucide-react';
import api from '../../services/api';

function AiTarifImporter({ hotelId, existingRooms, onImported }) {
  const [open, setOpen] = useState(false);
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [previewItems, setPreviewItems] = useState([]);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!rawText.trim()) return;
    setError('');
    setLoading(true);
    setPreviewItems([]);
    try {
      const res = await api.post('/ai/parse-tarifs', { rawText });
      if (res.data.items.length === 0) {
        setError('Aucun tarif détecté dans ce texte. Essayez d\'être plus précis.');
      } else {
        setPreviewItems(res.data.items);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'analyse IA');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmImport = async () => {
    setImporting(true);
    setError('');
    try {
      for (const item of previewItems) {
        
        let matchedRoom = existingRooms.find(
          (r) => r.type_chambre.toLowerCase() === item.type_chambre.toLowerCase()
        );

        
        if (!matchedRoom) {
          const roomRes = await api.post('/rooms', {
            hotel_id: hotelId,
            type_chambre: item.type_chambre,
            capacite_adultes: 2,
            capacite_enfants: 0,
            nombre_unites: 1,
          });
          matchedRoom = roomRes.data;
        }

        
        await api.post('/rooms/tarifs', {
          chambre_id: matchedRoom.id,
          saison_id: '',
          formule: item.formule || 'BB',
          prix_achat_net: item.prix_achat_net,
          prix_public: item.prix_public || '',
          devise: item.devise || 'MGA',
          taxe_sejour: item.taxe_sejour || 0,
          vignette_touristique: item.vignette_touristique || 0,
        });
      }

      setPreviewItems([]);
      setRawText('');
      setOpen(false);
      onImported();
    } catch (err) {
      setError('Erreur lors de l\'importation des tarifs en base.');
    } finally {
      setImporting(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition"
      >
        <Sparkles size={15} />
        <span>Importer une grille tarifaire par IA </span>
      </button>
    );
  }

  return (
    <div className="bg-purple-50/60 border border-purple-200 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-purple-900 font-semibold text-sm">
          <FileText size={16} className="text-purple-600" />
          <span>Importation intelligente de contrat tarifaire </span>
        </div>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-gray-500 hover:text-gray-700">
          Fermer
        </button>
      </div>

      <textarea
        rows={3}
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        placeholder="Ex : Bungalow Vue Massif : 450000 Ar net TO / 620000 Ar public en BB, taxe séjour 5000 Ar, vignette 10000 Ar. Suite Junior : 700000 Ar net / 950000 Ar public en HB."
        className="w-full border border-purple-200 bg-white rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
      />

      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading || !rawText.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          <span>{loading ? 'Extraction IA...' : 'Extraire les tarifs'}</span>
        </button>
      </div>

      {previewItems.length > 0 && (
        <div className="bg-white rounded-lg border border-purple-200 p-3 space-y-3">
          <p className="text-xs font-semibold text-gray-700">
            {previewItems.length} tarif(s) détecté(s) :
          </p>
          <div className="divide-y text-xs">
            {previewItems.map((it, i) => (
              <div key={i} className="py-2 flex items-center justify-between">
                <span className="font-medium text-gray-900">
                  {it.type_chambre} ({it.formule})
                </span>
                <span className="text-emerald-700 font-semibold">
                  Net : {it.prix_achat_net} {it.devise} {it.prix_public ? `| Public : ${it.prix_public} ${it.devise}` : ''}
                </span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={handleConfirmImport}
            disabled={importing}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
          >
            <Check size={14} />
            <span>{importing ? 'Importation...' : 'Valider et enregistrer dans la grille'}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default AiTarifImporter;
