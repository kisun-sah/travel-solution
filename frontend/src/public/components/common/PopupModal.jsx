import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getActivePopup, resolveMediaUrl } from '../../lib/api';
import { X } from 'lucide-react';
import {
  getSafePopupDestination,
  shouldShowPopup,
  markPopupShown,
} from './popupUtils';

export default function PopupModal() {
  const navigate = useNavigate();
  const [popup, setPopup] = useState(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleClose = useCallback(() => {
    if (popup) {
      markPopupShown(popup, {
        session: typeof sessionStorage !== 'undefined' ? sessionStorage : null,
        local: typeof localStorage !== 'undefined' ? localStorage : null,
      });
    }
    setIsOpen(false);
  }, [popup]);

  useEffect(() => {
    let isMounted = true;
    let timerId = null;

    async function loadPopup() {
      try {
        const data = await getActivePopup();
        if (!isMounted) return;

        const canShow = shouldShowPopup(data, {
          session: typeof sessionStorage !== 'undefined' ? sessionStorage : null,
          local: typeof localStorage !== 'undefined' ? localStorage : null,
        });
        if (!canShow) return;

        timerId = setTimeout(() => {
          if (!isMounted) return;
          setPopup(data);
          setIsOpen(true);
        }, 2000);
      } catch {
        // No active popup or network error; silently ignore
      }
    }

    loadPopup();

    return () => {
      isMounted = false;
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  if (!isOpen || !popup || !popup.mediaUrl) return null;

  const imageSrc = resolveMediaUrl(popup.mediaUrl);
  const destinationUrl = getSafePopupDestination(popup.ctaLink);
  const isInternalRoute = Boolean(destinationUrl && destinationUrl.startsWith('/') && !destinationUrl.startsWith('//'));

  const handleImageClick = (e) => {
    if (!destinationUrl) return;
    handleClose();
    if (isInternalRoute) {
      e.preventDefault();
      navigate(destinationUrl);
    }
  };

  const imageElement = (
    <img
      src={imageSrc}
      alt={popup.title || 'Announcement'}
      onError={handleClose}
      className="block w-auto h-auto max-w-full max-h-[82vh] object-contain rounded-xl select-none"
    />
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Popup announcement"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="relative flex items-center justify-center max-w-[92vw] sm:max-w-2xl lg:max-w-3xl max-h-[85vh]">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleClose();
          }}
          className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-white/80"
          aria-label="Close popup"
        >
          <X className="w-4 h-4" />
        </button>

        {destinationUrl ? (
          <a
            href={destinationUrl}
            onClick={handleImageClick}
            className="block max-w-full max-h-[82vh] rounded-xl focus:outline-none focus:ring-2 focus:ring-white/80 cursor-pointer"
          >
            {imageElement}
          </a>
        ) : (
          <div className="max-w-full max-h-[82vh] rounded-xl">
            {imageElement}
          </div>
        )}
      </div>
    </div>
  );
}
