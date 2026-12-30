import React, { useState, useEffect } from 'react';

const MAX_WIDTH = 900;
const MAX_HEIGHT = 900;

function getScale(srcWidth, srcHeight) {
  const widthRatio = MAX_WIDTH / srcWidth;
  const heightRatio = MAX_HEIGHT / srcHeight;
  const scale = Math.min(1, Math.min(widthRatio, heightRatio));
  return scale;
}

export default function PreviewModal({ isOpen, onClose, src, alt }) {
  const [imgRef, setImgRef] = useState(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!isOpen) {
      setScale(1);
      return;
    }
    if (imgRef.current) {
      const img = imgRef.current;
      const naturalWidth = img.naturalWidth || img.width;
      const naturalHeight = img.naturalHeight || img.height;
      const newScale = getScale(naturalWidth, naturalHeight);
      setScale(newScale);
    }
  }, [isOpen, imgRef]);

  const handleClose = () => onClose();
  const handleButtonClick = (e) => {
    e.stopPropagation();
    onClose();
  };
  const handleMouseMove = (e) => {
    if (!imgRef.current) return;
    const img = imgRef.current;
    const rect = img.getBoundingClientRect();
    const x = e.clientX - rect.left - img.width / 2;
    const y = e.clientY - rect.top - img.height / 2;
    img.style.transformOrigin = `${x}px ${y}px`;
  };

  if (!isOpen) return null;

  return (
    <div
      className="preview-overlay"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
    >
      <div className="preview-container" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="preview-close-btn"
          onClick={handleButtonClick}
          aria-label="Close preview"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
        <img
          ref={setImgRef}
          src={src}
          alt={alt}
          className="preview-image"
          style={{ transform: `scale(${scale})` }}
          onMouseMove={handleMouseMove}
          role="img"
          aria-label={alt}
        />
      </div>
    </div>
  );
}