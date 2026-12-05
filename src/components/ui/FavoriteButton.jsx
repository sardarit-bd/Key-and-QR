'use client';

import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import useFavorite from '@/hooks/use-favorite/useFavorite';

/**
 * Reusable Favorite Button
 * Animated heart with loading and error states.
 */
export default function FavoriteButton({
  id,
  type = 'quote',
  className = '',
  size = 'default',
  variant = null,
  showText = false,
  activeText = 'Saved',
  inactiveText = 'Save',
  onToggle,
  ...props
}) {
  const { isFavorite, isLoading, toggleFavorite } = useFavorite({
    id,
    type,
    onSuccess: onToggle,
    onError: (error) => {
      console.error('Favorite error:', error);
    },
  });

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleFavorite();
  };

  const heartVariants = {
    initial: { scale: 1 },
    animate: {
      scale: [1, 1.3, 1],
      transition: { duration: 0.3 }
    },
    exit: { scale: 0 },
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    default: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  const buttonContent = (
    <motion.div
      key={isFavorite ? 'filled' : 'outline'}
      initial="initial"
      animate="animate"
      exit="exit"
      variants={heartVariants}
      className="relative flex items-center justify-center"
    >
      <Heart
        className={cn(
          iconSizes[size] || 'w-4 h-4',
          isFavorite && 'fill-current text-rose-400'
        )}
        strokeWidth={isFavorite ? 2 : 1.5}
      />

      {showText && (
        <span className="ml-1.5 text-inherit text-[12px] sm:text-[13px] font-medium">
          {isFavorite ? activeText : inactiveText}
        </span>
      )}

      {/* Loading spinner overlay */}
      {isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <div className="w-4 h-4 border-2 border-rose-500/30 border-t-rose-500 rounded-full animate-spin" />
        </motion.div>
      )}
    </motion.div>
  );

  return (
    <>
      {variant ? (
        <Button
          variant={variant}
          size={size}
          onClick={handleClick}
          disabled={isLoading}
          className={cn(
            'relative cursor-pointer',
            isFavorite ? '!text-rose-400 hover:!text-rose-300' : '',
            !showText && (isFavorite ? 'hover:bg-rose-500/10' : 'text-muted-foreground hover:text-foreground'),
            className
          )}
          aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          {...props}
        >
          {buttonContent}
        </Button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          disabled={isLoading}
          className={cn(
            'relative cursor-pointer select-none transition-all duration-150',
            isFavorite ? '!text-rose-400 hover:!text-rose-300' : '',
            className
          )}
          aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          {...props}
        >
          {buttonContent}
        </button>
      )}
    </>
  );
}
