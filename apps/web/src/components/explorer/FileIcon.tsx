import React from 'react';
import * as Icons from 'lucide-react';
import { getFileIconInfo } from '../../lib/fileIcons';

interface FileIconProps {
  name: string;
  isDirectory?: boolean;
  isOpen?: boolean;
  size?: number;
  className?: string;
}

export const FileIcon: React.FC<FileIconProps> = ({
  name,
  isDirectory = false,
  isOpen = false,
  size = 15,
  className = '',
}) => {
  const iconMeta = getFileIconInfo(name, isDirectory, isOpen);
  const IconComponent =
    ((Icons as unknown as Record<
      string,
      React.ComponentType<{ size?: number; color?: string; className?: string }>
    >)[iconMeta.icon]) || Icons.File;

  return (
    <IconComponent
      size={size}
      color={iconMeta.color}
      className={`shrink-0 ${className}`}
    />
  );
};
