import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/admin/AdminPanel';
import { SellerPanel } from './components/seller/SellerPanel';
import { StorePanel } from './components/store/StorePanel';
import { Missing12Hub } from './components/shared/Missing12Hub';
import { AuthModal } from './components/ui/AuthModal';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';
import { saveActiveStoreId } from './lib/bittuAllInOneStore';
import { ORIGINAL_CATALOG_PRODUCTS } from './lib/originalAssets';
import type { PanelView, Product } from './lib/types';

function readInitialPanel(): PanelView {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'seller') return 'seller';
  if (hash === 'admin') return 'admin';
  return 'store';
}

function BVShopShell() {
  const [activePanel, setActivePanel] = useState<PanelView>(readInitialPanel);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTargetPanel, setAuthTargetPanel] = useState<PanelView>('store');
  const [showAllInOneHub, setShowAllInOneHub] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onHash = () => setActivePanel(readInitialPanel());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const switchPanel = useCallback((panel: PanelView) => {
    setActivePanel(panel);
    window.location.hash = panel;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openAuth = useCallback(
    (panel?: PanelView) => {
      setAuthTargetPanel(panel || activePanel);
      setAuthModalOpen(true);
    },
    [activePanel]
  );

  return (
    <>
      {activePanel === 'store' && (
        <StorePanel onSwitchPanel={switchPanel} onOpenAuth={openAuth} onToast={showToast} />
      )}
      {activePanel === 'seller' && (
        <SellerPanel onSwitchPanel={switchPanel} onOpenAuth={openAuth} onToast={showToast} />
      )}
      {activePanel === 'admin' && (
        <AdminPanel onSwitchPanel={switchPanel} onOpenAuth={openAuth} onToast={showToast} />
      )}

      <AuthModal
        open={authModalOpen}
        targetPanel={authTargetPanel}
        onClose={() => setAuthModalOpen(false)}
        onSwitchPanel={(p) => setAuthTargetPanel(p)}
        onOpenAllInOne={() => {
          setAuthModalOpen(false);
          saveActiveStoreId('bittu_all_in_one');
          showToast('Opened Store #2: BITTU YADAV ALL IN ONE (Same Domain)');
        }}
        onSuccess={() => {
          if (authTargetPanel !== activePanel) {
            switchPanel(authTargetPanel);
          }
        }}
      />

      <Missing12Hub
        open={showAllInOneHub}
        context={activePanel === 'store' ? 'customer' : activePanel}
        products={ORIGINAL_CATALOG_PRODUCTS.map((p) => ({
          ...p,
          createdAt: null,
          updatedAt: null,
        })) as Product[]}
        onClose={() => setShowAllInOneHub(false)}
        onOpenAllInOneStore={() => {
          saveActiveStoreId('bittu_all_in_one');
          showToast('Switched to Store #2: BITTU YADAV ALL IN ONE!');
        }}
        onToast={showToast}
      />

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 bg-[#2B2B2B] px-5 py-2.5 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BVShopShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
