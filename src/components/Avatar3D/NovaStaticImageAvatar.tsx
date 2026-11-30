import React from 'react';
import { STATIC_NOVA_IMAGE_SRC } from '../../utils/avatarDisplayMode';

export interface NovaStaticImageAvatarProps {
  className?: string;
  alt?: string;
}

/**
 * Completely stationary, alpha-transparent PNG representation of Nova.
 * No breathing, blinking, fur physics, touch reactions, or WebGL initialization.
 */
export function NovaStaticImageAvatar({
  className = 'w-full h-full',
  alt = 'Nova',
}: NovaStaticImageAvatarProps) {
  return (
    <img
      src={STATIC_NOVA_IMAGE_SRC}
      alt={alt}
      draggable={false}
      decoding="async"
      data-nova-static-image="true"
      className={`${className} object-contain object-center select-none pointer-events-none block`}
    />
  );
}
