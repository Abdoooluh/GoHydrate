import React from 'react';

interface WearLayoutProps {
  children: React.ReactNode;
  className?: string;
}

const WearLayout: React.FC<WearLayoutProps> = ({ children, className = '' }) => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black font-sans">
      {/* 
        Wear OS simulation container 
        On a real watch browser, the screen is the viewport.
        This container ensures content is centered and safe-zoned for round screens.
      */}
      <div className={`relative w-full h-full max-w-[350px] max-h-[350px] rounded-full flex flex-col items-center justify-center overflow-hidden p-4 ${className}`}>
        {children}
      </div>
    </div>
  );
};

export default WearLayout;