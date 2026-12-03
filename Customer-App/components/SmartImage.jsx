import React, { useState } from 'react';
import fallbackFood from '@assets/food-fallback.svg';

export default function SmartImage({ src, alt = '', className = '', ...rest }) {
  const [imgSrc, setImgSrc] = useState(src || fallbackFood);
  const [loaded, setLoaded] = useState(false);

  return (
    <img
      src={imgSrc || fallbackFood}
      alt={alt}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (imgSrc !== fallbackFood) setImgSrc(fallbackFood);
        setLoaded(true);
      }}
      className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-80'}`}
      {...rest}
    />
  );
}

